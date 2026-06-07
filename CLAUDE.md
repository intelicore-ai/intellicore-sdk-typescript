# intellicore-sdk-typescript — Claude Code Instructions

## Public open-source SDK — all code suitable for public viewing

## Critical rules

- TypeScript strict mode — no `any` without justification
- Zero required config — `new Intellicore({ apiKey })` must be all that's needed
- All network calls are async/await
- Integrations must use lazy dynamic imports — never `import` at top level
- The `ic.trace()` wrapper must not change the return type of the wrapped function

## Architecture

```
src/
  index.ts      — public API surface
  client.ts     — HTTP client
  trace.ts      — trace emission + AIC stamping
  aic.ts        — AIC version helpers
  gate.ts       — gate checking
  integrations/ — optional framework integrations (dynamic imports)
  types.ts      — all type definitions
```

## Key commands

```bash
npm run build      # tsc → dist/
npm run test       # vitest
npm run lint       # eslint + tsc
npm publish        # publish to npm (triggers publish workflow)
```
