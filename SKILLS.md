# intellicore-sdk-typescript — Skills

## AIC version auto-detection

The TypeScript SDK auto-detects AIC version by:
1. Checking `INTELLICORE_AIC_VERSION` env var (explicit, highest priority)
2. Reading `evals/aic.yaml` from `process.cwd()` if it exists
3. Hashing all `evals/suites/*.yaml` files + `git rev-parse HEAD`
4. Falls back to `undefined` with a console warning

## Trace emission

Traces are batched and flushed:
- Flush every 5 seconds OR when batch reaches 100 traces
- On process exit: flush remaining traces synchronously
- On error: trace is still emitted (best-effort)

## Gate integration

```typescript
const decision = await ic.gate.check({ suite: 'regression', env: 'staging' })
// decision.passed: boolean
// decision.verdict: 'PASS' | 'FAIL' | 'NO_BASELINE' | 'ERROR'
// decision.reportUrl: string | undefined
```

For CI scripts:
```typescript
if (!decision.passed) process.exit(1)
```

## Zero-dependency core

Core package.json dependencies:
- None (uses fetch built-in for HTTP in Node 18+)

Optional peer dependencies (integrations):
- `openai` for OpenAI integration
- `ai` for Vercel AI SDK integration
