# @intellicore-ai/sdk

TypeScript/JavaScript SDK for instrumenting AI agents with Intellicore.

[![npm version](https://badge.fury.io/js/%40intellicore-ai%2Fsdk.svg)](https://www.npmjs.com/package/@intellicore-ai/sdk)
[![CI](https://github.com/intelicore-ai/intellicore-sdk-typescript/actions/workflows/ci.yml/badge.svg)](https://github.com/intelicore-ai/intellicore-sdk-typescript/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

## Install

```bash
npm install @intellicore-ai/sdk
```

## Quick start

```typescript
import { Intellicore } from '@intellicore-ai/sdk'

const ic = new Intellicore({ apiKey: process.env.INTELLICORE_API_KEY })

// Wrap any async function
const traced = ic.trace(async (ctx) => {
  return await openai.chat.completions.create({ ... })
}, { suite: 'regression' })

// Gate check
const decision = await ic.gate.check({ suite: 'regression', env: 'staging' })
if (!decision.passed) process.exit(1)
```

## License

MIT
