import assert from "node:assert/strict"
import { randomUUID } from "node:crypto"
import { test } from "node:test"
import { chromium } from "playwright"

// 仅供隔离环境使用。浏览器不会访问指定测试站点之外的地址。
const env = process.env
const version = env.API_VERSION || "v1"
const api = env.API_BASE_URL
const admin = env.ADMIN_BASE_URL
const web = env.WEB_BASE_URL
const issuer = env.OIDC_CLIENT_ISSUER
const loginSite = env.E2E_LOGIN_ORIGIN
const sites = [admin, web, api, issuer, loginSite]
const info = "/base/user/info"
const apiUrl = path => `${api}/${version}${path}`
const button = (page, name) => page.getByRole("button", { name })

async function get(context, path) {
  const response = await context.request.get(apiUrl(path))
  assert.match(response.headers()["x-request-id"], /^[0-9a-f-]{36}$/)
  return response.json()
}
async function post(context, path, data, origin = admin) {
  const response = await context.request.post(apiUrl(path), { headers: { Origin: origin }, data })
  return response.json()
}
async function login(browser, site, role) {
  const context = await browser.newContext({ serviceWorkers: "block" })
  await context.route("**/*", route => sites.includes(new URL(route.request().url()).origin)
    ? route.continue() : route.abort())
  const page = await context.newPage()
  page.setDefaultTimeout(15000)
  await page.goto(site)
  if (site === web) await page.locator('[data-role=settings]').click()
  await button(page, "使用逐科账号登录").click()
  await page.waitForURL(url => url.origin === loginSite && url.pathname.includes("login"))
  await page.getByPlaceholder("请输入用户名").fill(env[`E2E_${role}_USER`])
  await page.locator("input[type=password]").fill(env[`E2E_${role}_PASSWORD`])
  let callback
  page.on("response", response => {
    if (response.url().split("?")[0] === apiUrl("/oauth/client/callback")) callback = response
  })
  await page.locator("button[type=submit]").click()
  const consent = button(page, "同意授权")
  const back = page.waitForURL(url => url.origin === site)
  if (await Promise.race([consent.waitFor().then(() => true), back.then(() => false)]))
    await consent.click()
  await back
  if (site === web) await page.locator("[data-role=settings]").click()
  assert.equal(callback?.status(), 302)
  await button(page, "退出登录").waitFor()
  // 同一浏览器重放已消费的回调不得再获得跳转。
  const replay = await context.request.get(callback.url(), { maxRedirects: 0 })
  assert.notEqual((await replay.json()).code, 200)
  assert.equal(replay.headers().location, undefined)
  return { context, page }
}
async function logout({ context, page }, other) {
  await button(page, "退出登录").click()
  await button(page, "使用逐科账号登录").waitFor()
  assert.equal((await get(context, info)).code, 401)
  if (other) {
    await other.reload()
    await button(other, "使用逐科账号登录").waitFor()
  }
  await context.close()
}

test("独立服务与预览的授权回归", { timeout: 150000 }, async t => {
  assert.ok(env.E2E_ISOLATED === "1" && env.APP_ENV === "local", "只允许使用专用本机测试库和账号")
  assert.match(version, /^v[1-9]\d*$/)
  for (const site of sites) {
    assert.ok(site && URL.canParse(site), "请检查测试站点配置")
    const url = new URL(site)
    assert.ok(site === url.origin && ["localhost", "127.0.0.1"].includes(url.hostname))
  }
  assert.equal(new Set(sites).size, 5, "用户中心和产品各端须使用独立测试地址")
  for (const role of ["ADMIN", "GUEST"]) {
    assert.ok(env[`E2E_${role}_USER`] && env[`E2E_${role}_PASSWORD`], "缺少测试账号")
  }
  const browser = await chromium.launch()
  try {
    await t.test("独立 API 就绪，前端预览不代理接口", async () => {
      assert.equal((await fetch(api + "/readyz")).status, 200)
      for (const site of [admin, web]) {
        for (const prefix of ["/api", ""]) {
          const res = await fetch(`${site}${prefix}/${version}${info}`, { redirect: "manual" })
          assert.doesNotMatch(res.headers.get("content-type") || "", /application\/json/)
          assert.ok(!res.headers.has("x-request-id"))
        }
      }
    })
    await t.test("授权模式、未登录拦截和无效登录目标", async () => {
      const context = await browser.newContext()
      try {
        const config = await get(context, "/oauth/client/config")
        assert.deepEqual(config.data, { enabled: true, selfProvider: false })
        assert.equal((await get(context, info)).code, 401)
        assert.equal((await get(context, "/base/user/menu")).code, 401)
        assert.equal((await get(context, "/base/user/action")).code, 401)
        assert.notEqual((await get(context, "/oauth/client/login?site=invalid")).code, 200)
      } finally {
        await context.close()
      }
    })
    await t.test("Web 登录、跨端共享会话、退出与回调防重放", async () => {
      const user = await login(browser, web, "ADMIN")
      assert.equal((await get(user.context, info)).data.rule, "SUPER")
      const other = await user.context.newPage()
      await other.goto(admin)
      await button(other, "退出登录").waitFor()
      await logout(user, other)
    })
    const root = await login(browser, admin, "ADMIN")
    const { context, page } = root
    assert.equal((await get(context, info)).data.rule, "SUPER")
    const menus = (await get(context, "/base/user/menu")).data
    const system = menus.find(item => !item.parentId && item.title === "系统")
    assert.ok(system)
    await t.test("超级管理员操作列表沿用无版本前缀的接口路径", async () => {
      const actions = (await get(context, "/base/user/action")).data
      const available = (await post(context, "/admin/rules/actionList", {})).data
      for (const path of ["/admin/menu/list", "/admin/manager/edit", "/admin/rules/itemConfigSet"]) {
        assert.ok(available.some(item => item.path === path))
        assert.ok(actions.some(item => item.path === path))
      }
    })
    await t.test("菜单新增、详情、编辑、查询、删除与父级校验", async () => {
      await page.getByRole("link", { name: "菜单管理" }).first().click()
      await button(page, "添加菜单").click()
      await page.getByPlaceholder("输入链接").waitFor()
      const title = `测试菜单${randomUUID()}`
      const query = { title, take: 10, skip: 0 }
      const field = page.locator("form").filter({ has: page.locator("#parentId") }).getByPlaceholder("输入标题")
      try {
        await field.fill(title)
        await page.locator("#parentId").click()
        await page.locator(".ant-select-tree-switcher_close").first().click()
        await page.locator(".ant-select-tree-node-content-wrapper").filter({ hasText: "系统" }).last().click()
        await page.getByPlaceholder("输入链接").fill("/home/dash")
        await button(page, /保\s*存/).last().click()
        await field.waitFor({ state: "hidden" })
        const item = (await post(context, "/admin/menu/list", query)).data.rows[0]
        const { id } = item
        assert.equal((await post(context, "/admin/menu/item", { id })).data.title, title)
        assert.notEqual((await post(context, "/admin/menu/edit", { ...item, parentId: id })).code, 200)
        assert.equal((await post(context, "/admin/menu/edit", { ...item, title: title + "改" })).code, 200)
        assert.equal((await post(context, "/admin/menu/item", { id })).data.title, title + "改")
        assert.equal((await post(context, "/admin/menu/del", { ids: [id] })).code, 200)
        assert.equal((await post(context, "/admin/menu/item", { id })).data, null)
      } finally {
        const left = (await post(context, "/admin/menu/list", query)).data.rows
        if (left.length) assert.equal((await post(context, "/admin/menu/del", { ids: left.map(m => m.id) })).code, 200)
      }
    })
    await t.test("访客禁止进入，角色变更、接口授予和撤销，禁止自提权", async () => {
      const guest = await login(browser, admin, "GUEST")
      const g = guest.context
      const me = (await get(g, info)).data
      assert.equal(me.rule, "VISITOUR")
      const users = (await post(context, "/admin/manager/list", { skip: 0, take: 10 })).data
      assert.ok(users.rows.some(user => user.id === me.id && user.rule === me.rule))
      const list = () => post(g, "/admin/menu/list", { skip: 0, take: 10 })
      assert.equal((await list()).code, 1006)
      const role = "MANAGER"
      const read = async type => (await post(context, "/admin/rules/itemConfigList", { rule: role, type })).data.rows.map(r => r.data)
      const set = async (type, data) => assert.equal((await post(context, "/admin/rules/itemConfigSet", { rule: role, type, data })).code, 200)
      const change = rule => post(context, "/admin/manager/edit", { id: me.id, rule })
      const oldMenu = await read("MENU")
      const oldActions = await read("ACTION")
      assert.equal(oldActions.length, 0, "需要使用刚初始化的独立测试库")
      assert.notEqual((await change("SUPER")).code, 200)
      try {
        await page.getByRole("link", { name: "角色管理" }).first().click()
        const row = page.locator("tr").filter({ hasText: me.id })
        await row.locator(".ant-select").click()
        const edited = page.waitForResponse(r => r.url() === apiUrl("/admin/manager/edit"))
        await page.locator(".ant-select-item-option").filter({ hasText: "管理员" }).last().click()
        assert.equal((await (await edited).json()).code, 200)
        assert.equal((await get(g, info)).data.rule, role)
        const menu = menus.find(m => m.link === "/home/system/menu")
        await set("MENU", [system.id, menu.id])
        assert.equal((await list()).code, 1006)
        await page.getByRole("link", { name: "权限管理" }).first().click()
        await page.getByText("操作", { exact: true }).first().click()
        const tree = page.locator(".ant-tree")
        await tree.locator(".ant-tree-switcher_close").first().click()
        await tree.locator(".ant-tree-treenode").filter({ hasText: "菜单" }).locator(".ant-tree-switcher_close").first().click()
        await tree.locator(".ant-tree-treenode").filter({ hasText: "列表" }).locator(".ant-tree-checkbox").first().click()
        const saved = page.waitForResponse(r => r.url() === apiUrl("/admin/rules/itemConfigSet"))
        await button(page, /保\s*存/).click()
        assert.equal((await (await saved).json()).code, 200)
        assert.equal((await list()).code, 200)
        assert.deepEqual((await get(g, "/base/user/action")).data.map(item => item.path), ["/admin/menu/list"])
        await guest.page.reload()
        await guest.page.getByRole("link", { name: "菜单管理" }).first().click()
        await button(guest.page, "添加菜单").waitFor()
        assert.equal(await guest.page.getByRole("link", { name: "权限管理" }).count(), 0)
        await set("ACTION", ["/admin/manager/edit", "/admin/rules/itemConfigSet"])
        assert.equal((await list()).code, 1006)
        assert.ok(!(await get(g, "/base/user/action")).data.some(item => item.path === "/admin/menu/list"))
        assert.equal((await post(g, "/admin/manager/edit", { id: me.id, rule: "VISITOUR" })).code, 1006)
        assert.equal((await post(g, "/admin/rules/itemConfigSet", { type: "ACTION", rule: role, data: [] })).code, 1006)
        assert.equal((await post(context, "/admin/menu/list", {}, issuer)).code, 403)
      } finally {
        assert.equal((await change("VISITOUR")).code, 200)
        await set("ACTION", oldActions)
        await set("MENU", oldMenu)
      }
      assert.deepEqual((await read("MENU")).sort(), oldMenu.sort())
      assert.deepEqual(await read("ACTION"), oldActions)
      assert.equal((await get(g, info)).data.rule, "VISITOUR")
      assert.equal((await list()).code, 1006)
      await logout(guest)
    })
    await logout(root)
  } finally {
    await browser.close()
  }
})
