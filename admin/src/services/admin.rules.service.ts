import { functionCommon, requestCommon } from "@whzhuke/common"

export default {
  itemConfigSet(params: ServiceApi.Admin.Rules.ItemConfigSet.Params) {
    return requestCommon.postJson<ServiceApi.Admin.Rules.ItemConfigSet.Res>({
      url: `${functionCommon.requestHost("api")}/${API_VERSION}/admin/rules/itemConfigSet`,
      params
    })
  },
  itemConfigList(params: ServiceApi.Admin.Rules.ItemConfigList.Params) {
    return requestCommon.postJson<ServiceApi.Admin.Rules.ItemConfigList.Res>({
      url: `${functionCommon.requestHost("api")}/${API_VERSION}/admin/rules/itemConfigList`,
      params
    })
  },
  actionList() {
    return requestCommon.postJson<ServiceApi.Admin.Rules.ActionList.Res>({
      url: `${functionCommon.requestHost("api")}/${API_VERSION}/admin/rules/actionList`
    })
  }
}
