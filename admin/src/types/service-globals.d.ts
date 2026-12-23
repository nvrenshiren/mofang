// admin 的 tsconfig 通过 include `../service/src/modules/**/*.params.ts` 获取 ServiceApi 全局类型。
// 其中 admin.rules.controller 又 import 了完整的 `routes` 注册表（构建权限树用），连带把整个
// service 路由图（所有中间件 / 入口）拖进 admin 的类型检查。这些 service 文件依赖 service 侧的
// 全局类型增强（如 EnvData.Data.MAX_FILE_SIZE），admin 未 include 故缺失——此处补声明（纯类型，
// 不影响运行时）。
//
// admin devDeps 已含 @types/node,service 源码中的 Node stream 类型可正常解析,
// admin tsc --noEmit 现为 0 error(曾因缺 Node 类型对 system.service 的 pipeline 误报)。

declare global {
  namespace EnvData {
    interface Data {
      MAX_FILE_SIZE: number
    }
  }
}

export {}
