import type { IntellicorelConfig, GateDecision } from "./types"
import { GateService } from "./gate"
import { TraceService } from "./trace"
import { AICVersion } from "./aic"

const DEFAULT_BASE_URL = "https://api.intellicore.ai"

export class Intellicore {
  readonly gate: GateService
  private readonly traceService: TraceService
  private readonly config: Required<IntellicorelConfig>

  constructor(config: IntellicorelConfig) {
    if (!config.apiKey) throw new Error("apiKey is required")
    this.config = {
      apiKey: config.apiKey,
      baseUrl: config.baseUrl ?? DEFAULT_BASE_URL,
      aicVersion: config.aicVersion ?? "auto",
    }
    this.traceService = new TraceService(this.config)
    this.gate = new GateService(this.config)
  }

  async trace<T>(
    fn: () => Promise<T>,
    options: { suite?: string } = {},
  ): Promise<T> {
    const ctx = this.traceService.newContext(options.suite)
    const start = Date.now()
    try {
      const result = await fn()
      ctx.addSpan("agent_call", "", String(result), Date.now() - start)
      await this.traceService.emit(ctx)
      return result
    } catch (err) {
      await this.traceService.emit(ctx)
      throw err
    }
  }

  setAIC(aic: AICVersion): void {
    this.traceService.setAICVersion(aic.hash())
  }

  async fetch(path: string, init?: RequestInit): Promise<Response> {
    return fetch(`${this.config.baseUrl}${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${this.config.apiKey}`,
        ...(init?.headers as Record<string, string>),
      },
    })
  }
}
