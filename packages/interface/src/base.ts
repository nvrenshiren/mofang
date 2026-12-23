// 接口返回需要的基础字段
export interface BaseRes<D = {}> {
  code: number
  message?: string
  data: D //返回的数据字段
}

export interface PageData<D = {}> {
  count: number
  total: number
  rows: D[]
}
export interface UploadRes {
  url: string
  size: number
  type: string
}
export interface PageParams {
  take: number
  skip: number
}
