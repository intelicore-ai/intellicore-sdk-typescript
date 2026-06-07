/**
 * Trace wrapping for AI agent function calls.
 *
 * The key design constraints:
 * - The wrapped function's return type is fully preserved (generic `R`).
 * - The TraceContext is injected as the first argument of the wrapped fn.
 * - No `any`. All call-sites are strictly typed.
 */

import type { SpanLogEntry, TraceContext, TraceOptions, TraceSpan } from './types.js';
import type { AICVersion } from './aic.js';

// ---------------------------------------------------------------------------
// Internal span implementation
// ---------------------------------------------------------------------------

function generateId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;
}

class TraceContextImpl implements TraceContext {
  public readonly traceId: string;
  public readonly suite: string;
  public readonly aicVersionId: string | null;

  private readonly _metadata: Record<string, unknown> = {};
  private readonly _logs: SpanLogEntry[] = [];

  constructor(traceId: string, suite: string, aicVersionId: string | null) {
    this.traceId = traceId;
    this.suite = suite;
    this.aicVersionId = aicVersionId;
  }

  setMetadata(key: string, value: unknown): void {
    this._metadata[key] = value;
  }

  log(message: string, data?: Record<string, unknown>): void {
    this._logs.push({
      timestamp: new Date().toISOString(),
      message,
      data,
    });
  }

  getMetadata(): Readonly<Record<string, unknown>> {
    return { ...this._metadata };
  }

  getLogs(): readonly SpanLogEntry[] {
    return [...this._logs];
  }
}

// ---------------------------------------------------------------------------
// Span emitter interface (provided by the client)
// ---------------------------------------------------------------------------

export interface SpanEmitter {
  emit(span: TraceSpan): Promise<void>;
}

// ---------------------------------------------------------------------------
// Core trace wrapper factory
// ---------------------------------------------------------------------------

/**
 * Wraps an async function in an Intellicore trace span.
 *
 * The wrapped function receives a `TraceContext` as its first argument.
 * All additional arguments are passed through unchanged.
 *
 * The return type `R` is fully preserved — callers see the same type as
 * the original function.
 *
 * @example
 * ```typescript
 * const traced = createTraceWrapper(
 *   emitter,
 *   currentAICVersion,
 *   async (ctx: TraceContext, query: string): Promise<string> => {
 *     ctx.log('Starting query', { query });
 *     return await callLLM(query);
 *   },
 *   { suite: 'regression' },
 * );
 *
 * // Call signature: (query: string) => Promise<string>
 * const result = await traced('What is 2+2?');
 * ```
 *
 * @typeParam Args - The remaining arguments after the TraceContext.
 * @typeParam R - The return type of the wrapped function.
 */
export function createTraceWrapper<Args extends unknown[], R>(
  emitter: SpanEmitter,
  aicVersion: AICVersion | null,
  fn: (ctx: TraceContext, ...args: Args) => Promise<R>,
  options: TraceOptions,
): (...args: Args) => Promise<R> {
  return async (...args: Args): Promise<R> => {
    const traceId = generateId('tr');
    const startedAt = new Date();
    const ctx = new TraceContextImpl(traceId, options.suite, aicVersion?.id ?? null);

    let result: R;
    let success = true;
    let errorMessage: string | undefined;

    try {
      result = await fn(ctx, ...args);
    } catch (err) {
      success = false;
      errorMessage = err instanceof Error ? err.message : String(err);
      throw err;
    } finally {
      const endedAt = new Date();
      const span: TraceSpan = {
        traceId,
        spanId: generateId('sp'),
        suite: options.suite,
        aicVersionId: aicVersion?.id ?? null,
        startedAt: startedAt.toISOString(),
        endedAt: endedAt.toISOString(),
        durationMs: endedAt.getTime() - startedAt.getTime(),
        success,
        errorMessage,
        metadata: {
          ...ctx.getMetadata(),
          ...(options.metadata ?? {}),
        },
        logs: [...ctx.getLogs()],
        tags: options.tags ?? [],
      };

      // Fire-and-forget — we never want the span emit to block the caller.
      emitter.emit(span).catch(() => {
        // Intentionally swallowed — span emission failures must not
        // affect the instrumented function's behaviour.
      });
    }

    // TypeScript requires the assignment before the finally block's throw,
    // but `result` is always assigned when we reach this point (success path).
    // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
    return result!;
  };
}
