import { ColumnGroupType, ColumnType } from "antd/es/table"
export type configItem<T extends object = {}, K extends keyof T = keyof T> =
  | [Required<K>]
  | [Required<K>, React.ReactNode]
  | [Required<K>, React.ReactNode, Required<ColumnType<T>>["render"]]
  | [Required<K>, React.ReactNode, Omit<ColumnType<T>, "dataIndex" | "title">]
  | [
      Required<K>,
      React.ReactNode,
      Required<ColumnType<T>>["render"],
      Omit<ColumnType<T>, "dataIndex" | "title" | "render">
    ]

export type buildColumnParams<
  T extends object = {},
  K extends keyof T = keyof T
> = Array<configItem<T, K> | undefined>
export function buildColumn<T extends object = {}>(
  config: buildColumnParams<T>
): (ColumnGroupType<T> | ColumnType<T>)[] {
  return config
    .filter(m => !!m)
    .map(item => {
      const [dataIndex, title, render, options] = item!
      const key = dataIndex.toString()
      const cloumn: ColumnGroupType<T> | ColumnType<T> = {
        dataIndex: key,
        title: title || key,
        key,
        align: "left",
        ellipsis: !0
      }
      return Object.assign(
        cloumn,
        typeof render === "function"
          ? { render, ...(options || {}) }
          : { ...(render || {}) }
      )
    })
}
