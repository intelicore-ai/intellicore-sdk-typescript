/**
 * AIC (Agent Intelligence Configuration) version helpers.
 *
 * An AIC version is a named, immutable snapshot of the configuration that
 * drives an AI agent — the prompt, model, reasoning strategy, and tool set.
 * Stamping every trace with an AIC version makes evaluation results
 * attributable to specific configuration changes.
 */

import type { AICVersionConfig, ModelComponent, PromptComponent, ReasoningStrategy, ToolDefinition } from './types.js';

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

function generateVersionId(): string {
  const timestamp = Date.now().toString(36);
  const random = Math.random().toString(36).slice(2, 8);
  return `aic_${timestamp}_${random}`;
}

// ---------------------------------------------------------------------------
// AICVersion class
// ---------------------------------------------------------------------------

/**
 * Represents an immutable AIC (Agent Intelligence Configuration) version.
 *
 * @example
 * ```typescript
 * const aic = new AICVersion({
 *   prompt: { system: 'You are a helpful assistant.', user: '{{query}}' },
 *   model: { provider: 'anthropic', modelId: 'claude-sonnet-4-5' },
 *   reasoningStrategy: 'react',
 * });
 *
 * const ic = new Intellicore({ apiKey: process.env.INTELLICORE_API_KEY });
 * ic.setAICVersion(aic);
 * ```
 */
export class AICVersion {
  /** Unique identifier for this AIC version. */
  public readonly id: string;
  /** The prompt template for this version. */
  public readonly prompt: PromptComponent | undefined;
  /** The model used by this version. */
  public readonly model: ModelComponent | undefined;
  /** The reasoning strategy used. */
  public readonly reasoningStrategy: ReasoningStrategy | undefined;
  /** Tools available to the agent. */
  public readonly tools: readonly ToolDefinition[];
  /** Arbitrary metadata attached to this version. */
  public readonly metadata: Readonly<Record<string, unknown>>;

  constructor(config: AICVersionConfig) {
    this.id = config.id ?? generateVersionId();
    this.prompt = config.prompt;
    this.model = config.model;
    this.reasoningStrategy = config.reasoningStrategy;
    this.tools = Object.freeze(config.tools ?? []);
    this.metadata = Object.freeze(config.metadata ?? {});
  }

  /**
   * Returns a plain object representation suitable for JSON serialization
   * and inclusion in a trace span.
   */
  toJSON(): AICVersionConfig & { id: string } {
    return {
      id: this.id,
      prompt: this.prompt,
      model: this.model,
      reasoningStrategy: this.reasoningStrategy,
      tools: [...this.tools],
      metadata: { ...this.metadata },
    };
  }

  /**
   * Returns a new AICVersion that is a copy of this one with the given
   * fields overridden. Useful for minor variant experiments.
   *
   * @example
   * ```typescript
   * const v2 = aicV1.derive({ model: { provider: 'openai', modelId: 'gpt-4o' } });
   * ```
   */
  derive(overrides: Partial<AICVersionConfig>): AICVersion {
    return new AICVersion({
      prompt: overrides.prompt ?? this.prompt,
      model: overrides.model ?? this.model,
      reasoningStrategy: overrides.reasoningStrategy ?? this.reasoningStrategy,
      tools: overrides.tools ?? [...this.tools],
      metadata: { ...this.metadata, ...overrides.metadata },
    });
  }
}

// ---------------------------------------------------------------------------
// Module-level convenience builders
// ---------------------------------------------------------------------------

/**
 * Create an AICVersion from a plain config object.
 *
 * @example
 * ```typescript
 * import { createAICVersion } from '@intelicore-ai/sdk';
 *
 * const aic = createAICVersion({
 *   model: { provider: 'openai', modelId: 'gpt-4o' },
 *   reasoningStrategy: 'direct',
 * });
 * ```
 */
export function createAICVersion(config: AICVersionConfig): AICVersion {
  return new AICVersion(config);
}

/**
 * Create an AICVersion pre-configured for Anthropic Claude models.
 */
export function claudeAICVersion(
  modelId: string,
  overrides?: Omit<AICVersionConfig, 'model'>,
): AICVersion {
  return new AICVersion({
    ...overrides,
    model: { provider: 'anthropic', modelId },
  });
}

/**
 * Create an AICVersion pre-configured for OpenAI models.
 */
export function openAIAICVersion(
  modelId: string,
  overrides?: Omit<AICVersionConfig, 'model'>,
): AICVersion {
  return new AICVersion({
    ...overrides,
    model: { provider: 'openai', modelId },
  });
}
