import { functionCommon, requestCommon } from "@whzhuke/common"
import type { BaseRes } from "@whzhuke/interface"

const api = () => nodeDev ? "" : functionCommon.requestHost("api")
export default {
  login: () => requestCommon.get<ServiceApi.OAuth.Client.LOGIN.Res>({
    url: `${api()}/${API_VERSION}/oauth/client/login`,
    params: { site: "web" }
  }),
  info: () => requestCommon.get<ServiceApi.Base.User.INFO.Res>({
    url: `${api()}/${API_VERSION}/base/user/info`
  }),
  logout: () => requestCommon.postJson<BaseRes<boolean>>({
    url: `${api()}/${API_VERSION}/oauth/client/logout`
  })
}
