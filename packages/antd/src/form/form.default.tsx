import {
  Cascader,
  Checkbox,
  ColorPicker,
  DatePicker,
  Form,
  FormProps,
  Input,
  InputNumber,
  Mentions,
  Radio,
  Rate,
  Segmented,
  SegmentedProps,
  Select,
  Slider,
  Spin,
  Switch,
  TimePicker,
  TreeSelect
} from "antd"
import React, {
  PropsWithChildren,
  ReactNode,
  Suspense,
  useEffect,
  useMemo
} from "react"
import { FieldItem } from "./field.utils"
import { FromTree } from "./form.tree"
import { useFetch } from "@whzhuke/usehook"

interface ItemProp extends PropsWithChildren {
  field: FieldItem
}
export const asyncData = async (apiService, params?: any) => {
  let optionList = await apiService(params)
  const data = optionList.data.list || optionList.data
  return data
}
export const FormItemRender: React.FC<ItemProp> = props => {
  const {
    formItemConfig = {},
    config,
    fieldType,
    asyncConfig = {}
  } = props.field
  Object.keys(asyncConfig).forEach(key => {
    const [data] = useFetch(asyncConfig[key], [])
    config[key] = data
  })

  switch (fieldType) {
    case "time":
      return (
        <Form.Item {...formItemConfig}>
          <TimePicker {...config} />
        </Form.Item>
      )
    case "rate":
      return (
        <Form.Item {...formItemConfig}>
          <Rate {...config} />
        </Form.Item>
      )
    case "color":
      return (
        <Form.Item {...formItemConfig}>
          <ColorPicker {...config} />
        </Form.Item>
      )
    case "checkboxGroup":
      return (
        <Form.Item {...formItemConfig}>
          <Checkbox.Group {...config} />
        </Form.Item>
      )
    case "checkbox":
      return (
        <Form.Item {...formItemConfig}>
          <Checkbox {...config} />
        </Form.Item>
      )
    case "input":
      return (
        <Form.Item {...formItemConfig}>
          <Input {...config} />
        </Form.Item>
      )
    case "textArea":
      return (
        <Form.Item {...formItemConfig}>
          <Input.TextArea {...config} />
        </Form.Item>
      )
    case "radio":
      return (
        <Form.Item {...formItemConfig}>
          <Radio {...config} />
        </Form.Item>
      )
    case "select":
      return (
        <Form.Item {...formItemConfig}>
          <Select {...config} popupMatchSelectWidth={false} />
        </Form.Item>
      )
    case "slider":
      return (
        <Form.Item {...formItemConfig}>
          <Slider {...config} />
        </Form.Item>
      )
    case "switch":
      return (
        <Form.Item {...formItemConfig}>
          <Switch {...config} />
        </Form.Item>
      )
    case "number":
      return (
        <Form.Item {...formItemConfig}>
          <InputNumber {...config} />
        </Form.Item>
      )
    case "treeSelect":
      return (
        <Form.Item {...formItemConfig}>
          <TreeSelect {...config} />
        </Form.Item>
      )
    case "tree":
      return (
        <Form.Item {...formItemConfig}>
          <FromTree {...config} />
        </Form.Item>
      )
    case "radioGroup":
      return (
        <Form.Item {...formItemConfig}>
          <Radio.Group {...config} />
        </Form.Item>
      )
    case "date":
      return (
        <Form.Item {...formItemConfig}>
          <DatePicker {...config} />
        </Form.Item>
      )
    case "rangeDate":
      return (
        <Form.Item {...formItemConfig}>
          <DatePicker.RangePicker {...config} />
        </Form.Item>
      )
    case "cascader":
      return (
        <Form.Item {...formItemConfig}>
          <Cascader {...config} />
        </Form.Item>
      )
    case "inputSearch":
      return (
        <Form.Item {...formItemConfig}>
          <Input.Search {...config} />
        </Form.Item>
      )
    case "inputPassword":
      return (
        <Form.Item {...formItemConfig}>
          <Input.Password {...config} />
        </Form.Item>
      )
    case "mentions":
      return (
        <Form.Item {...formItemConfig}>
          <Mentions {...config} />
        </Form.Item>
      )
    case "segmented":
      return (
        <Form.Item {...formItemConfig}>
          <Segmented {...(config as SegmentedProps)} />
        </Form.Item>
      )
    case "diy":
      return <Form.Item {...formItemConfig}>{props.field.component}</Form.Item>
    case "ui":
      return (
        <Form.Item {...formItemConfig}>
          {props.field.children.map((item, index) => {
            return (
              <FormItemRender
                key={`${item.fieldType}-${item.formItemConfig?.name}-${index}`}
                field={item}
              />
            )
          })}
        </Form.Item>
      )
    default:
      return (
        <Form.Item {...formItemConfig}>
          <Input {...(config as any)} />
        </Form.Item>
      )
  }
}
export type FieldListType = Array<FieldItem | undefined>
interface Prop extends FormProps {
  fieldList: FieldListType
  children?: ReactNode | undefined
  /** 兼容旧调用；异步字段缓存始终随组件卸载清理。 */
  noModal?: boolean
}
export const FormRender = <T extends Object = {}>(props: Prop) => {
  const { noModal: _noModal, children, fieldList = [], ...formProps } = props
  const realList = useMemo(
    () => fieldList.filter(m => !!m) as Array<FieldItem>,
    [fieldList]
  )
  useEffect(() => {
    return () => {
      realList
        .filter(m => !!m.asyncConfig)
        .forEach(item => {
          Object.values(item.asyncConfig!).forEach(func => {
            if (func) useFetch.clear(func, [])
          })
        })
    }
  }, [])
  return (
    <Form<T> {...formProps}>
      <Suspense fallback={<Spin />}>
        {realList.map((item, index) => {
          return (
            <FormItemRender
              key={`${item.fieldType}-${item.formItemConfig?.name}-${index}`}
              field={item}
            />
          )
        })}
        {children}
      </Suspense>
    </Form>
  )
}
