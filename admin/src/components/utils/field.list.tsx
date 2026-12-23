import { FieldItem } from "@whzhuke/antd"

import { Button, ColProps } from "antd"
import React from "react"

export const Field_ID: FieldItem = {
  fieldType: "input",
  formItemConfig: {
    label: "id",
    name: "id",
    hidden: true
  }
}

export const Field_Title: FieldItem & { colProps?: ColProps } = {
  fieldType: "input",
  formItemConfig: {
    name: "title",
    noStyle: true
  },
  config: {
    placeholder: "请输入标题"
  },
  colProps: { xs: 24, sm: 12, lg: 4 }
}
export const Field_Search: FieldItem = {
  fieldType: "diy",
  formItemConfig: { noStyle: true },
  component: (
    <Button htmlType="submit" type="primary">
      搜索
    </Button>
  )
}
export const Field_FormSave: FieldItem = {
  fieldType: "diy",
  formItemConfig: { noStyle: true },
  component: (
    <Button htmlType="submit" type="primary">
      保存
    </Button>
  )
}

export const Field_Reset: FieldItem = {
  fieldType: "diy",
  formItemConfig: { noStyle: true },
  component: <Button htmlType="reset">重置</Button>
}
