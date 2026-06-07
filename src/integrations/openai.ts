import type { Intellicore } from "../client"

export async function wrapOpenAI<T extends object>(client: T, ic: Intellicore, suite?: string): Promise<T> {
  const proxy = new Proxy(client, {
    get(target, prop) {
      if (prop === "chat") {
        return new Proxy((target as any).chat, {
          get(chatTarget, chatProp) {
            if (chatProp === "completions") {
              return new Proxy(chatTarget.completions, {
                get(completionsTarget, completionsProp) {
                  if (completionsProp === "create") {
                    return async (...args: unknown[]) => {
                      return ic.trace(() => completionsTarget.create(...(args as [any])), { suite })
                    }
                  }
                  return completionsTarget[completionsProp as keyof typeof completionsTarget]
                },
              })
            }
            return chatTarget[chatProp as keyof typeof chatTarget]
          },
        })
      }
      return target[prop as keyof T]
    },
  })
  return proxy
}
