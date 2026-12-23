import { ServiceReturn } from "../../../interfaces/router.interface"
import appUserController from "./base.user.controller"

declare global {
  namespace ServiceApi {
    namespace Base {
      namespace User {
        namespace INFO {
          type Res = ServiceReturn<typeof appUserController.info>
        }
        namespace MENU {
          type Res = ServiceReturn<typeof appUserController.menu>
        }
        namespace ACTION {
          type Res = ServiceReturn<typeof appUserController.action>
        }
      }
    }
  }
}
