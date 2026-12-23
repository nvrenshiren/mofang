import { functionCommon, requestCommon } from "@whzhuke/common"

export default {
  login: () => requestCommon.get<ServiceApi.OAuth.Client.LOGIN.Res>({
    url: `${functionCommon.requestHost("api")}/${API_VERSION}/oauth/client/login`,
    params: { site: "admin" }
  }),
  logout: () => requestCommon.postJson({
    url: `${functionCommon.requestHost("api")}/${API_VERSION}/oauth/client/logout`
  })
}
