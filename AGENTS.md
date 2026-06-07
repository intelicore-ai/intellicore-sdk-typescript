# intellicore-sdk-typescript — Agent Instructions

## Public API surface (`src/index.ts`)

```typescript
export { Intellicore } from "./client"
export { AICVersion, PromptComponent, ModelComponent } from "./aic"
export type { GateDecision, TraceContext, IntellicorelConfig } from "./types"
```

## Adding a new integration

1. Create `src/integrations/<framework>.ts`
2. Use dynamic import: `const { OpenAI } = await import("openai")`
3. Export a wrapper function
4. Add to `package.json` peerDependencies (optional)
5. Document in README.md

## Adding a new method to the client

All public methods go on the `Intellicore` class in `src/client.ts`. The class has:
- `ic.trace(fn, options)` — wrap an async function
- `ic.gate.check(options)` — gate check
- `ic.setAIC(aic)` — set AIC version

Keep the API surface minimal — add to it only when there's clear user need.
