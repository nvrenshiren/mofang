import { ServiceReturn } from "../../../interfaces/router.interface"
import adminUserController from "./admin.user.controller"
import { RuleEnum } from "@service/enum"
import { z } from "zod/v4"
import { getParamsType, pageParams, uuidParams } from "../../../schema"

export const adminUserListParams = z.object({
  ...pageParams.shape,
  nickname: z.string().trim().max(100).optional()
})
export const adminUserEditParams = z.object({
  ...uuidParams.shape,
  rule: z.literal([RuleEnum.管理员, RuleEnum.访客])
}).strict()

declare global {
  namespace ServiceApi {
    namespace Admin {
      namespace User {
        namespace LIST {
          type Params = getParamsType<typeof adminUserListParams>
          type Res = ServiceReturn<typeof adminUserController.list>
        }
        namespace EDIT {
          type Params = getParamsType<typeof adminUserEditParams>
          type Res = ServiceReturn<typeof adminUserController.edit>
        }
      }
    }
  }
}
