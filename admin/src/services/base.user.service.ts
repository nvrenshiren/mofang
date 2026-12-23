import { functionCommon, requestCommon } from "@whzhuke/common"

export default {
  info: () => {
    return requestCommon.get<ServiceApi.Base.User.INFO.Res>({
      url: `${functionCommon.requestHost("api")}/${API_VERSION}/base/user/info`
    })
  },
  menu: () => {
    return requestCommon.get<ServiceApi.Base.User.MENU.Res>({
      url: `${functionCommon.requestHost("api")}/${API_VERSION}/base/user/menu`
    })
  },
  action: () => {
    return requestCommon.get<ServiceApi.Base.User.ACTION.Res>({
      url: `${functionCommon.requestHost("api")}/${API_VERSION}/base/user/action`
    })
  }
}
