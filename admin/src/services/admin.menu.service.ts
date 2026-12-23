import { functionCommon, requestCommon } from "@whzhuke/common"

export default {
  list: (params: ServiceApi.Admin.Menu.LIST.Params) => {
    return requestCommon.postJson<ServiceApi.Admin.Menu.LIST.Res>({
      url: `${functionCommon.requestHost("api")}/${API_VERSION}/admin/menu/list`,
      params
    })
  },
  item: (params: ServiceApi.Admin.Menu.ITEM.Params) => {
    return requestCommon.postJson<ServiceApi.Admin.Menu.ITEM.Res>({
      url: `${functionCommon.requestHost("api")}/${API_VERSION}/admin/menu/item`,
      params
    })
  },
  add: (params: ServiceApi.Admin.Menu.ADD.Params) => {
    return requestCommon.postJson<ServiceApi.Admin.Menu.ADD.Res>({
      url: `${functionCommon.requestHost("api")}/${API_VERSION}/admin/menu/add`,
      params
    })
  },
  del: (params: ServiceApi.Admin.Menu.Delete.Params) => {
    return requestCommon.postJson<ServiceApi.Admin.Menu.Delete.Res>({
      url: `${functionCommon.requestHost("api")}/${API_VERSION}/admin/menu/del`,
      params
    })
  },
  edit: (params: ServiceApi.Admin.Menu.EDIT.Params) => {
    return requestCommon.postJson<ServiceApi.Admin.Menu.EDIT.Res>({
      url: `${functionCommon.requestHost("api")}/${API_VERSION}/admin/menu/edit`,
      params
    })
  }
}
