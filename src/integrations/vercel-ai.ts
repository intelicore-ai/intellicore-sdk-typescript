import type { Intellicore } from "../client"

export function withIntellicore(
  handler: (req: Request) => Promise<Response>,
  ic: Intellicore,
  options: { suite?: string } = {},
): (req: Request) => Promise<Response> {
  return async (req: Request) => {
    return ic.trace(() => handler(req), options)
  }
}
