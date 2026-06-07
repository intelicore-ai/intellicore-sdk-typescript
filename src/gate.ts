/**
 * Programmatic gate checking.
 *
 * Gate checks allow CI/CD pipelines to enforce intelligence quality thresholds
 * before a deployment proceeds. The typical usage is:
 *
 * ```typescript
 * const decision = await ic.gate.check({ suite: 'regression', env: 'staging' });
 * if (!decision.passed) {
 *   console.error('Gate failed:', decision.report.url);
 *   process.exit(1);
 * }
 * ```
 */

import type {
  GateCheckRequest,
  GateDecision,
  GateDimensionScore,
  GateReport,
  IntelligenceDimension,
  ApiResponse,
} from './types.js';

// ---------------------------------------------------------------------------
// HTTP client interface (provided by the Intellicore client)
// ---------------------------------------------------------------------------

export interface GateHttpClient {
  post<T>(path: string, body: unknown): Promise<ApiResponse<T>>;
}

// ---------------------------------------------------------------------------
// Raw API response shapes
// ---------------------------------------------------------------------------

interface GateCheckApiResponseData {
  passed: boolean;
  score: number;
  threshold: number;
  failingDimensions: IntelligenceDimension[];
  report: {
    url: string;
    evaluatedAt: string;
    summary: string;
    dimensions: Array<{
      dimension: IntelligenceDimension;
      score: number;
      previousScore?: number;
      passed: boolean;
    }>;
  };
}

// ---------------------------------------------------------------------------
// Gate client
// ---------------------------------------------------------------------------

/**
 * Gate client — attached to every `Intellicore` instance as `ic.gate`.
 *
 * All methods are async and safe to call from CI scripts.
 */
export class GateClient {
  private readonly _http: GateHttpClient;

  constructor(http: GateHttpClient) {
    this._http = http;
  }

  /**
   * Check whether a suite passes the gate thresholds for a given environment.
   *
   * @example
   * ```typescript
   * const decision = await ic.gate.check({ suite: 'regression', env: 'staging' });
   * if (!decision.passed) process.exit(1);
   * ```
   */
  async check(request: GateCheckRequest): Promise<GateDecision> {
    const response = await this._http.post<GateCheckApiResponseData>('/gate/check', {
      suite: request.suite,
      env: request.env,
      minScore: request.minScore,
      waitForPending: request.waitForPending ?? false,
    });

    const raw = response.data;

    const dimensions: GateDimensionScore[] = raw.report.dimensions.map((d) => ({
      dimension: d.dimension,
      score: d.score,
      previousScore: d.previousScore,
      passed: d.passed,
    }));

    const report: GateReport = {
      url: raw.report.url,
      evaluatedAt: raw.report.evaluatedAt,
      dimensions,
      summary: raw.report.summary,
    };

    return {
      passed: raw.passed,
      score: raw.score,
      threshold: raw.threshold,
      report,
      failingDimensions: raw.failingDimensions,
    };
  }

  /**
   * Convenience wrapper that checks the gate and exits with code 1 if it fails.
   *
   * Designed for direct use in CI scripts:
   *
   * ```typescript
   * await ic.gate.checkOrExit({ suite: 'regression', env: 'production' });
   * // execution continues only if gate passed
   * ```
   */
  async checkOrExit(request: GateCheckRequest): Promise<GateDecision> {
    const decision = await this.check(request);

    if (!decision.passed) {
      process.stderr.write(
        `[intellicore] Gate failed for suite="${request.suite}" env="${request.env}"\n` +
          `  Score: ${(decision.score * 100).toFixed(1)}% (threshold: ${(decision.threshold * 100).toFixed(1)}%)\n` +
          `  Failing dimensions: ${decision.failingDimensions.join(', ')}\n` +
          `  Report: ${decision.report.url}\n`,
      );
      process.exit(1);
    }

    return decision;
  }
}
