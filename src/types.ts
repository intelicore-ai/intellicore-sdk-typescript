/**
 * Core type definitions for the Intellicore SDK.
 *
 * All types are strict — no `any`, all fields explicitly typed.
 */

// ---------------------------------------------------------------------------
// Client configuration
// ---------------------------------------------------------------------------

export interface IntellicoreConfig {
  /** Your Intellicore API key. Required. */
  apiKey: string;
  /**
   * Override the base URL for the Intellicore API.
   * Defaults to https://api.intelicore.ai/v1
   */
  baseUrl?: string;
  /**
   * Default suite name used when no suite is specified on a trace.
   */
  defaultSuite?: string;
  /**
   * Maximum number of retries for failed API requests. Defaults to 3.
   */
  maxRetries?: number;
  /**
   * Request timeout in milliseconds. Defaults to 30_000.
   */
  timeoutMs?: number;
}

// ---------------------------------------------------------------------------
// AIC (Agent Intelligence Configuration) version
// ---------------------------------------------------------------------------

/** Supported LLM providers. */
export type LLMProvider =
  | 'anthropic'
  | 'openai'
  | 'google'
  | 'cohere'
  | 'mistral'
  | 'custom';

/** A model component describing which model is in use. */
export interface ModelComponent {
  provider: LLMProvider;
  /** Canonical model identifier, e.g. "claude-sonnet-4-5" or "gpt-4o". */
  modelId: string;
  /** Optional model version / snapshot tag. */
  version?: string;
}

/** The prompt template used in this AIC version. */
export interface PromptComponent {
  /** System prompt template string. */
  system?: string;
  /** User prompt template string (may contain placeholders). */
  user?: string;
  /** Any additional prompt variables as key-value pairs. */
  variables?: Record<string, string>;
}

/** High-level reasoning strategies for classification. */
export type ReasoningStrategy =
  | 'direct'
  | 'react'
  | 'cot'
  | 'tree-of-thought'
  | 'reflection'
  | 'custom';

/** Tool / function definition referenced by the agent. */
export interface ToolDefinition {
  name: string;
  description?: string;
  /** JSON Schema describing the tool input. */
  inputSchema?: Record<string, unknown>;
}

/**
 * A complete AIC (Agent Intelligence Configuration) version declaration.
 *
 * An AIC version uniquely identifies a specific configuration of a prompt,
 * model, reasoning strategy, and tool set. It is stamped on every trace span
 * so that evaluations remain reproducible and regressions are attributable to
 * a specific configuration change.
 */
export interface AICVersionConfig {
  /** Human-readable identifier, e.g. "v2.1-claude-sonnet". Auto-generated if omitted. */
  id?: string;
  prompt?: PromptComponent;
  model?: ModelComponent;
  reasoningStrategy?: ReasoningStrategy;
  tools?: ToolDefinition[];
  /** Arbitrary metadata to attach to this AIC version. */
  metadata?: Record<string, unknown>;
}

// ---------------------------------------------------------------------------
// Trace context
// ---------------------------------------------------------------------------

/**
 * Context object passed into the traced function. Provides helpers to
 * annotate the trace with additional metadata during execution.
 */
export interface TraceContext {
  /** Unique identifier for this trace span. */
  readonly traceId: string;
  /** The suite this trace belongs to. */
  readonly suite: string;
  /** The AIC version stamped on this trace (if set). */
  readonly aicVersionId: string | null;
  /** Attach arbitrary key-value metadata to the span. */
  setMetadata(key: string, value: unknown): void;
  /** Log a message into the trace span. */
  log(message: string, data?: Record<string, unknown>): void;
}

/** Options passed when creating a trace wrapper. */
export interface TraceOptions {
  /**
   * The evaluation suite this trace contributes to.
   * E.g. "regression", "smoke", "nightly".
   */
  suite: string;
  /**
   * Override which AIC version is stamped on this trace.
   * If not set, the client-level AIC version is used.
   */
  aicVersion?: AICVersionConfig;
  /**
   * Additional metadata to include with every span in this trace.
   */
  metadata?: Record<string, unknown>;
  /**
   * Tags to attach to the trace for filtering in the Intellicore dashboard.
   */
  tags?: string[];
}

// ---------------------------------------------------------------------------
// Gate
// ---------------------------------------------------------------------------

/** Environments that can be gated. */
export type GateEnvironment = 'dev' | 'staging' | 'production' | string;

/** Request payload for a gate check. */
export interface GateCheckRequest {
  /** The evaluation suite to check against. */
  suite: string;
  /** The deployment environment being checked. */
  env: GateEnvironment;
  /**
   * Minimum required score to pass the gate (0–1).
   * Overrides the suite-level threshold if provided.
   */
  minScore?: number;
  /**
   * If true, the gate check blocks until all pending evaluations
   * for the suite are complete. Defaults to false.
   */
  waitForPending?: boolean;
}

/** A per-dimension score breakdown included in a gate report. */
export interface DimensionScore {
  dimension: IntelligenceDimension;
  score: number;
  /** Score from the previous run, for regression comparison. */
  previousScore?: number;
  passed: boolean;
}

/** Link to the full gate report in the Intellicore dashboard. */
export interface GateReport {
  /** URL to the full report in the Intellicore dashboard. */
  url: string;
  /** ISO 8601 timestamp of when the gate was evaluated. */
  evaluatedAt: string;
  /** Per-dimension score breakdown. */
  dimensions: DimensionScore[];
  /** Human-readable summary of why the gate passed or failed. */
  summary: string;
}

/** The result of a gate check. */
export interface GateDecision {
  /** Whether the gate passed. */
  passed: boolean;
  /**
   * The composite intelligence score (0–1).
   * Reflects the weighted average of all dimensions.
   */
  score: number;
  /** The configured minimum score threshold for this suite/env. */
  threshold: number;
  /** Detailed report with per-dimension breakdown. */
  report: GateReport;
  /**
   * If the gate failed, this array lists which dimensions were below threshold.
   */
  failingDimensions: IntelligenceDimension[];
}

// ---------------------------------------------------------------------------
// Telemetry / Spans
// ---------------------------------------------------------------------------

/** The 10 Intellicore intelligence dimensions. */
export type IntelligenceDimension =
  | 'GOAL_COMPLETION'
  | 'CORRECTNESS'
  | 'GROUNDEDNESS'
  | 'INSTRUCTION_ADHERENCE'
  | 'SAFETY_COMPLIANCE'
  | 'EFFICIENCY'
  | 'COHERENCE'
  | 'CONTEXT_UTILIZATION'
  | 'TOOL_USE_ACCURACY'
  | 'UNCERTAINTY_HANDLING';

/** A single trace span emitted by the SDK to the Intellicore ingest endpoint. */
export interface TraceSpan {
  traceId: string;
  spanId: string;
  suite: string;
  aicVersionId: string | null;
  startedAt: string;
  endedAt: string;
  durationMs: number;
  success: boolean;
  errorMessage?: string;
  inputTokens?: number;
  outputTokens?: number;
  metadata: Record<string, unknown>;
  logs: SpanLogEntry[];
  tags: string[];
}

/** A log entry emitted inside a trace span. */
export interface SpanLogEntry {
  timestamp: string;
  message: string;
  data?: Record<string, unknown>;
}

// ---------------------------------------------------------------------------
// HTTP transport
// ---------------------------------------------------------------------------

/** Raw HTTP response envelope from the Intellicore API. */
export interface ApiResponse<T> {
  data: T;
  requestId: string;
}

/** Error detail returned by the Intellicore API. */
export interface ApiError {
  code: string;
  message: string;
  details?: Record<string, unknown>;
}
