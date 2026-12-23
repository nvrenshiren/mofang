import { PageParams } from "@whzhuke/interface"
import { makeAutoObservable, rootStore } from "@whzhuke/mobx"
import { AnyObject, ListData, listApi } from "./interface"

declare global {
  namespace globalContext {
    interface data {
      ListStore: ListStore
    }
  }
}
const ListInit: ListData = {
  loading: false,
  params: {},
  page: { take: 20, skip: 0 },
  uptime: 0,
  data: { rows: [], count: 0, total: 0 }
}
export class ListStore {
  constructor() {
    makeAutoObservable(this)
    // makeLoggable(this)
  }
  open = false
  setOpen(open: boolean) {
    this.open = open
  }
  ready = false
  setReady(ready: boolean) {
    this.ready = ready
  }
  show = false
  setShow(show: boolean) {
    this.show = show
  }

  allCheck: any[] = []
  setAllCheck(data: ListStore["allCheck"]) {
    this.allCheck = data
  }
  activeCheck: any[] = []
  setActiveCheck(data: ListStore["activeCheck"]) {
    this.activeCheck = data
  }
  clearCheck() {
    this.allCheck = []
    this.activeCheck = []
  }
  get hasCheckAll() {
    return (
      this.allCheck.length === this.activeCheck.length &&
      this.allCheck.length > 0
    )
  }
  get indeterminate() {
    return (
      this.activeCheck.length > 0 &&
      this.activeCheck.length < this.allCheck.length
    )
  }
  toggleCheckAll(checked: boolean) {
    this.setActiveCheck(checked ? [...this.allCheck] : [])
  }
  manyDel = {
    show: false,
    checkAll: 0,
    del: false
  }
  setManyDel(data: Partial<ListStore["manyDel"]>) {
    this.manyDel = Object.assign(this.manyDel, { ...data })
  }
  list = new Map<listApi<any, any>, ListData<any, any>>()
  setList<P extends AnyObject = {}, T extends AnyObject = {}>(
    service: listApi<P, T>,
    data: Partial<Pick<ListData<P, T>, "data" | "loading">>
  ) {
    const item = this.static.getList(service)
    Object.keys(data).forEach(k => {
      item[k] = data[k]
    })
  }
  setParams<P extends AnyObject = {}, T extends AnyObject = {}>(
    service: listApi<P, T>,
    data: Partial<P>
  ) {
    const item = this.static.getList(service)

    if (Object.keys(data).length) {
      Object.assign(item.params, data)
    } else {
      item.params = {} as Partial<P>
    }
    if (Object.values(data).filter(n => typeof n !== "undefined").length) {
      item.page.skip = 0
    }
    this.updateList(service)
  }
  setPage<P extends AnyObject = {}, T extends AnyObject = {}>(
    service: listApi<P, T>,
    data: Partial<PageParams>
  ) {
    const item = this.static.getList(service)
    Object.assign(item.page, data)
    this.updateList(service)
  }
  updateList<P extends AnyObject = {}, T extends AnyObject = {}>(
    service: listApi<P, T>
  ) {
    const item = this.static.getList(service)
    item.uptime = performance.now()
  }
  get static() {
    return {
      getList: <P extends AnyObject = {}, T extends AnyObject = {}>(
        api: listApi<P, T>
      ): ListData<P, T> => {
        return (
          this.list.get(api) ||
          this.list.set(api, JSON.parse(JSON.stringify(ListInit))).get(api)!
        )
      }
    }
  }
}
export function initListStore() {
  rootStore.ListStore = new ListStore()
}
