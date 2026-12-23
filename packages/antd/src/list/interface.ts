import { PageData, PageParams, BaseRes } from "@whzhuke/interface"

export interface ListData<
  Params extends AnyObject = {},
  Item extends AnyObject = {}
> {
  loading: boolean
  uptime: number
  data: PageData<Item>
  params: Partial<Params>
  page: PageParams
}
export type AnyObject = Record<PropertyKey, any>
export type listApi<P extends AnyObject = {}, T extends AnyObject = {}> = (
  params: P
) => Promise<BaseRes<PageData<T>>>
