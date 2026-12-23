import { PermissionType, RuleEnum } from "@service/enum"
import { ServiceCode } from "@whzhuke/interface"
import { exceptionCommon } from "@whzhuke/common"
import envUtil from "./env.util"
import ruleConfigService from "../../services/ruleConfig.service"

declare global {
  namespace EnvData {
    interface Data {
      ADMIN_ACCESS_POLICY: string
    }
  }
}

export async function canAccessAdmin(rule?: string) {
  if (rule === RuleEnum.超级管理员) return true
  if (envUtil.get("ADMIN_ACCESS_POLICY", "RBAC") === "SUPER_ONLY") return false
  if (rule === RuleEnum.管理员) return true
  if (rule !== RuleEnum.访客) return false
  // 访客默认无后台入口，显式分配菜单后仍需逐接口授权。
  return !!(await ruleConfigService.model.findFirst({
    where: { rule, type: PermissionType.菜单 }
  }))
}

export async function assertAdminPolicy(rule?: string) {
  if (!(await canAccessAdmin(rule))) {
    exceptionCommon.throwBiz(ServiceCode.用户未授权, "当前账号没有后台权限")
  }
}
