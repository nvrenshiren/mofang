import { Dropdown, DropdownProps, MenuProps } from "antd"
import React from "react"

import dayjs from "dayjs"
const language = localStorage.getItem("umi_locale") || "zh-CN"
const languageText = {
  IndexText: {
    "zh-CN": "序号",
    "en-US": "Sort"
  },
  OperateText: {
    "zh-CN": "操作",
    "en-US": "Operate"
  }
}

export const IDRender = (key: string = "id", width = 60) =>
  [
    key,
    "序号",
    {
      width,
      fixed: "left",
      align: "center",
      ellipsis: true
    }
  ] as [any, any, any]

export const StatusRender = (val: any) => {
  switch (val) {
    case 0:
      return "未处理"
    case 1:
      return "处理中"
    case 2:
      return "已完成"
  }
}
export const NameOrId = (val: any, item: any) => {
  return (
    <div>
      <p style={{ userSelect: "all" }}>{val}</p>
      <p style={{ userSelect: "all" }}>{item.tempId || item.id}</p>
    </div>
  )
}

export const EnumRender = (list: any) => (val: any) => {
  return list[val]
}
export const DateRender =
  (format: string = "YYYY-MM-DD HH:mm") =>
  (val: any) => {
    return val ? dayjs(new Date(val)).format(format) : ""
  }

export const BooleanRender =
  (txt = ["是", "否"]) =>
  (val: any) => {
    const [one, two] = txt
    return val ? one : two
  }

/**
 * 操作列渲染函数（高阶函数）
 * @param itemsConfig 操作项配置数组
 *   - [label, onClick]：基础配置，label 为显示文本，onClick 为点击回调，签名为 (val?, data?, index?) => () => void，参数按需使用
 *   - [label, onClick, condition]：带条件配置，condition 为 boolean 或函数，用于控制该操作项是否显示
 * @param props Dropdown 组件 props（除 menu 外），可自定义触发器、下拉内容等
 * @returns 表格列渲染函数，签名为 (val, data, index) => JSX.Element
 *
 * @example
 * // 基础用法：显示"编辑"和"删除"两个操作
 * OperateRender([
 *   ['编辑', handleEdit],
 *   ['删除', handleDelete]
 * ])
 *
 * @example
 * // 条件显示：根据数据状态显示不同操作
 * OperateRender([
 *   ['通过',handleApprove, (val, data) => data.status === 0],
 *   ['拒绝',handleReject, (val, data) => data.status === 0],
 *   ['查看',handleView] // 无 condition，始终显示
 * ])
 */
export const OperateRender =
  (
    itemsConfig: Array<
      | [
          string | ((val: any, data: any, index: number) => React.ReactNode),
          Function
        ]
      | [
          string | ((val: any, data: any, index: number) => React.ReactNode),
          Function,
          boolean | ((val: any, data: any, index: number) => boolean)
        ]
    >,
    props: Omit<DropdownProps, "menu"> = {}
  ) =>
  (val: any, data: any, index: number) => {
    const items: MenuProps["items"] = itemsConfig
      .filter(([, , needShow = true]) => {
        if (typeof needShow === "function") {
          return needShow(val, data, index)
        }
        return !!needShow
      })
      .map(([label, onClick], i) => ({
        label: typeof label === "function" ? label(val, data, index) : label,
        onClick: onClick(val, data, index),
        key: val + i
      }))
    const {
      children = React.createElement(
        "a",
        { className: "ant-dropdown-link" },
        languageText.OperateText[language]
      ),
      trigger = ["click"],
      ...other
    } = props
    return React.createElement(
      Dropdown,
      {
        ...other,
        trigger,
        menu: { items }
      },
      children
    )
  }
