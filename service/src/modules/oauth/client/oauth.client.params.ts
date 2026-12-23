import { z } from "zod/v4"
import { ServiceReturn } from "../../../interfaces/router.interface"
import { getParamsType } from "../../../schema"
import oauthClientController from "./oauth.client.controller"

export const oauthClientLoginParams = z.object({ site: z.enum(["admin", "web"]) })

// 远程回调(A 302 回跳携带 code+state)
export const oauthClientCallbackParams = z.object({
  code: z.string().min(1),
  state: z.string().min(1)
})

declare global {
  namespace ServiceApi {
    namespace OAuth {
      namespace Client {
        namespace LOGIN {
          type Params = getParamsType<typeof oauthClientLoginParams>
          type Res = ServiceReturn<typeof oauthClientController.login>
        }
        namespace CALLBACK {
          type Params = getParamsType<typeof oauthClientCallbackParams>
          type Res = ServiceReturn<typeof oauthClientController.callback>
        }
      }
    }
  }
}
