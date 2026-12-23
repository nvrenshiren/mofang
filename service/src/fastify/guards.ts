import { assertAdminPolicy } from "../common/utils/accountPolicy.util"
// 显式携带 Fastify 模块增强(userId/rule/locked/user/config.rawPath):
// admin 的 TS 程序经 params→controller 链引入本文件,不带上会丢失 request 扩展字段类型
import "../interfaces/fastify.interface"
import { FastifyRequest } from "fastify"
import { ServiceCode } from "@whzhuke/interface"
import { PermissionType, RuleEnum } from "@service/enum"
import { exceptionCommon } from "@whzhuke/common"
import ruleConfigService from "../services/ruleConfig.service"
import userService from "../services/user.service"

/**
 * 路由级 onRequest 守卫,registerRouters 按 RouterItem 的 isAuth/isPermission 挂载。
 * 身份字段由全局 identity hook 先行解析;失败 throwBiz 冒泡到 setErrorHandler。
 */

/** 登录门禁(isAuth):须已登录且未锁定;loadInfo(isAuth: "info")时查库把完整用户挂到 request.user */
export function authGuard(loadInfo = false) {
  return async (request: FastifyRequest) => {
    const { userId, locked } = request
    if (!userId) {
      exceptionCommon.throwBiz(
        ServiceCode.未登录,
        "未登录或登录超时，请重新登录"
      )
    }
    if (locked) {
      exceptionCommon.throwBiz(ServiceCode.用户锁定, "当前用户被锁定")
    }
    if (request.routeOptions.config.rawPath?.startsWith("/admin/"))
      await assertAdminPolicy(request.rule)
    if (loadInfo) {
      const user = await userService.itemNoPass({ id: userId })
      if (!user) {
        exceptionCommon.throwBiz(ServiceCode.不存在, "用户不存在")
      }
      request.user = user
    }
  }
}

/** 权限集缓存:rule → 操作权限 path 集合;TTL 内免查库(pm2 多实例间靠 TTL 收敛) */
const PERMISSION_TTL = 30_000
const permissionCache = new Map<string, { paths: Set<string>; at: number }>()

/** ruleConfig 变更后调用:本实例缓存立即失效 */
export function clearPermissionCache() {
  permissionCache.clear()
}

/** 操作权限 RBAC(isPermission):超管直过,否则按路由 config.rawPath 匹配 ruleConfig */
export async function permissionGuard(request: FastifyRequest) {
  if (request.rule === RuleEnum.超级管理员) return
  const { rawPath } = request.routeOptions.config
  const cacheKey = request.rule ?? ""
  let entry = permissionCache.get(cacheKey)
  if (!entry || Date.now() - entry.at >= PERMISSION_TTL) {
    const items = await ruleConfigService.model.findMany({
      where: { rule: request.rule, type: PermissionType.操作 }
    })
    entry = { paths: new Set(items.map(i => i.data)), at: Date.now() }
    permissionCache.set(cacheKey, entry)
  }
  if (!rawPath || !entry.paths.has(rawPath)) {
    exceptionCommon.throwBiz(ServiceCode.用户未授权, "接口权限不足")
  }
}
