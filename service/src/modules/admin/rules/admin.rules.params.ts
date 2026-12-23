import { PermissionType, RuleEnum } from "@service/enum"
import { z } from "zod/v4"
import { ServiceReturn } from "../../../interfaces/router.interface"
import { getParamsType } from "../../../schema"
import adminRulesController from "./admin.rules.controller"

export const adminItemConfigList = z.object({
  rule: z.literal([
    RuleEnum.管理员,
    RuleEnum.访客
  ]),
  type: z.literal([PermissionType.菜单, PermissionType.操作])
})
export const adminItemConfigSet = z.object({
  ...adminItemConfigList.shape,
  data: z.array(z.string())
})

declare global {
  namespace ServiceApi {
    namespace Admin {
      namespace Rules {
        namespace ItemConfigList {
          type Params = getParamsType<typeof adminItemConfigList>
          type Res = ServiceReturn<typeof adminRulesController.itemConfigList>
        }
        namespace ItemConfigSet {
          type Params = getParamsType<typeof adminItemConfigSet>
          type Res = ServiceReturn<typeof adminRulesController.itemConfigSet>
        }
        namespace ActionList {
          type Res = ServiceReturn<typeof adminRulesController.actionList>
        }
      }
    }
  }
}
