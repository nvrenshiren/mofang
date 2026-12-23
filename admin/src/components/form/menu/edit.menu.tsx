import React, { useCallback } from "react"

import { Field_FormSave, Field_ID } from "@/components/utils/field.list"

import { FormProps } from "@/components/modal/form.modal"
import adminMenuService from "@/services/admin.menu.service"
import { FormRender } from "@whzhuke/antd"
import { arrayCommon } from "@whzhuke/common"

import { TreeSelectProps } from "antd"
import { useForm } from "antd/es/form/Form"
import { MenuType } from "@service/enum"
import { FormIcon } from "@/components/utils/iconfont.utils"

interface Props {
  values?: ServiceApi.Admin.Menu.ITEM.Res["data"]
}
export const EditMenu: React.FC<Props & FormProps> = props => {
  const { values, onDone } = props

  const [form] = useForm<ServiceApi.Admin.Menu.ITEM.Res["data"]>()
  const onFinish = useCallback(data => {
    adminMenuService[values ? "edit" : "add"]({ ...data }).then(res => {
      onDone?.()
    })
  }, [])
  const treeData = useCallback(async (): Promise<
    TreeSelectProps["treeData"]
  > => {
    const [list] = await Promise.all([
      adminMenuService.list({ take: 9999, skip: 0 })
    ])
    return [
      {
        title: "管理后台",
        key: "",
        value: "",
        disabled: false,
        children: arrayCommon.doTree(
          list.data.rows.map(m => ({
            key: m.id,
            value: m.id,
            title: m.title,
            parentId: m.parentId,
            disabled: m.id === values?.id || m.type !== MenuType.路由 || !!m.link
          })),
          "key",
          "parentId"
        )
      }
    ]
  }, [])

  return (
    <FormRender
      form={form}
      initialValues={props.values || { sort: 0, type: MenuType.路由, icon: "" }}
      layout="horizontal"
      preserve={false}
      noModal={false}
      onFinish={onFinish}
      labelCol={{ xs: { span: 24 }, sm: { span: 8 } }}
      wrapperCol={{ xs: { span: 24 }, sm: { span: 16 } }}
      className="w150 max-w-full"
      fieldList={[
        props.values ? Field_ID : undefined,
        {
          fieldType: "input",
          formItemConfig: { required: !0, name: "title", label: "标题" },
          config: { placeholder: "输入标题" }
        },
        {
          fieldType: "treeSelect",
          formItemConfig: { required: !0, name: "parentId", label: "隶属菜单" },
          config: {
            placeholder: "请选择隶属菜单"
          },
          asyncConfig: {
            treeData
          }
        },
        {
          fieldType: "radioGroup",
          formItemConfig: { required: !0, name: "type", label: "类型" },
          config: {
            optionType: "button",
            options: [
              {
                label: "路由",
                value: MenuType.路由
              },
              {
                label: "外链",
                value: MenuType.外链
              }
            ]
          }
        },
        {
          fieldType: "input",
          formItemConfig: { name: "link", label: "链接" },
          config: { placeholder: "输入链接" }
        },
        {
          fieldType: "diy",
          formItemConfig: { name: "icon", label: "图标" },
          component: <FormIcon />
        },
        {
          fieldType: "number",
          formItemConfig: { name: "sort", label: "排序" },
          config: { placeholder: "输入排序值" }
        },
        {
          ...Field_FormSave,
          formItemConfig: {
            wrapperCol: {
              xs: { offset: 0, span: 24 },
              sm: { offset: 8, span: 16 }
            }
          }
        }
      ]}
      autoComplete="off"
    />
  )
}
