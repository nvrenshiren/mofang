import oauthClientRouter from "../modules/oauth/client/oauth.client.router"

const prefix = "/oauth"
const tag = "认证"
export default [
  ...oauthClientRouter
].map(m => ({
  ...m,
  path: `${prefix}${m.path}`,
  tag: `${tag}/${m.tag}`
}))
