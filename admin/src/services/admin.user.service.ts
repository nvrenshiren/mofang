import { functionCommon, requestCommon } from "@whzhuke/common"

export default {
  list: (params: ServiceApi.Admin.User.LIST.Params) => {
    return requestCommon.postJson<ServiceApi.Admin.User.LIST.Res>({
      url: `${functionCommon.requestHost("api")}/${API_VERSION}/admin/manager/list`,
      params
    })
  },
  edit: (params: ServiceApi.Admin.User.EDIT.Params) => {
    return requestCommon.postJson<ServiceApi.Admin.User.EDIT.Res>({
      url: `${functionCommon.requestHost("api")}/${API_VERSION}/admin/manager/edit`,
      params
    })
  }
}
