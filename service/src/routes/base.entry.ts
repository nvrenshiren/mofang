import baseUserRouter from "../modules/base/user/base.user.router"

const prefix = "/base"
const tag = "基础"
export default [
  ...baseUserRouter
].map(m => ({
  ...m,
  path: `${prefix}${m.path}`,
  tag: `${tag}/${m.tag}`
}))
