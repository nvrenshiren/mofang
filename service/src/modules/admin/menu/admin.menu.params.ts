import { MenuType } from "@service/enum"
import { z } from "zod/v4"
import { ServiceReturn } from "../../../interfaces/router.interface"
import {
  uuidDelParams,
  getParamsType,
  uuidParams,
  pageParams
} from "../../../schema"
import adminMenuController from "./admin.menu.controller"

export const adminMenuAddParams = z.object({
  title: z.string().trim().min(1).max(100),
  type: z.literal([MenuType.外链, MenuType.路由]),
  parentId: z.string(),
  icon: z.string().trim().max(255).nullish(),
  link: z.string().trim().max(255).nullish(),
  sort: z.int().optional()
})
export const adminMenuEditParams = z.object({
  ...uuidParams.shape,
  ...adminMenuAddParams.shape
})
export const adminMenuListParams = z.object({
  title: z.string().trim().max(100).optional(),
  type: z.preprocess(value => value === "" ? undefined : value, adminMenuAddParams.shape.type.optional()),
  ...pageParams.shape
})

declare global {
  namespace ServiceApi {
    namespace Admin {
      namespace Menu {
        namespace ADD {
          type Params = getParamsType<typeof adminMenuAddParams>
          type Res = ServiceReturn<typeof adminMenuController.add>
        }
        namespace EDIT {
          type Params = getParamsType<typeof adminMenuEditParams>
          type Res = ServiceReturn<typeof adminMenuController.edit>
        }

        namespace LIST {
          type Params = getParamsType<typeof adminMenuListParams>
          type Res = ServiceReturn<typeof adminMenuController.list>
        }
        namespace ITEM {
          type Params = getParamsType<typeof uuidParams>
          type Res = ServiceReturn<typeof adminMenuController.item>
        }
        namespace Delete {
          type Params = getParamsType<typeof uuidDelParams>
          type Res = ServiceReturn<typeof adminMenuController.del>
        }
      }
    }
  }
}
