import Fastify from "fastify"
import { randomUUID } from "node:crypto"
import { expect, it, vi } from "vitest"
import { registerAccessLog } from "../src/fastify/access-log"
import { registerErrorHandler, registerNotFoundHandler } from "../src/fastify/error-handler"
import { exceptionCommon } from "@whzhuke/common"
import { ServiceCode } from "@whzhuke/interface"

const log = vi.hoisted(() => vi.fn())
vi.mock("../src/common/utils/logger.util", () => ({ default: { info: log, warn: log, error: log } }))

it("请求编号关联业务错误，查询串、Cookie 和内部异常内容不入访问日志", async () => {
  const app = Fastify({ requestIdHeader: false, genReqId: () => randomUUID() })
  registerAccessLog(app)
  registerErrorHandler(app)
  registerNotFoundHandler(app)
  app.get("/restricted", async () => exceptionCommon.throwBiz(ServiceCode.用户未授权, "拒绝"))
  app.get("/broken", async () => { throw new Error("do-not-record") })
  try {
    for (const [path, code, category] of [
      ["/restricted", 1006, "authorization"],
      ["/broken", 500, "internal"],
      ["/missing", 1003, "not_found"]
    ] as const) {
      const response = await app.inject({
        url: path + "?code=do-not-record",
        headers: { "request-id": "do-not-record", cookie: "session=do-not-record" }
      })
      expect(response.statusCode).toBe(200)
      expect(response.json().code).toBe(code)
      expect(response.headers["x-request-id"]).toMatch(/^[0-9a-f-]{36}$/)
      const entry = JSON.parse(log.mock.lastCall![0])
      expect(entry).toMatchObject({
        requestId: response.headers["x-request-id"], httpStatus: 200, businessCode: code, category
      })
    }
    expect(JSON.stringify(log.mock.calls)).not.toContain("do-not-record")
  } finally {
    await app.close()
  }
})
