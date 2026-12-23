import {
  Cascader,
  Checkbox,
  Col,
  ColProps,
  ColorPicker,
  DatePicker,
  Form,
  FormProps,
  Input,
  InputNumber,
  Mentions,
  Radio,
  Rate,
  Row,
  RowProps,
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
import { FormItemRender } from "./form.default"

interface ItemProp extends PropsWithChildren {
  field: FieldItem & { colProps?: ColProps }
}

export const FormItemGuiRender: React.FC<ItemProp> = props => {
  const {
    formItemConfig = {},
    config,
    fieldType,
    colProps = {},
    asyncConfig = {}
  } = props.field
  Object.keys(asyncConfig).forEach(key => {
    const [data] = useFetch(asyncConfig[key], [])
    config[key] = data
  })

  switch (fieldType) {
    case "time":
      return (
        <Col {...colProps}>
          <Form.Item {...formItemConfig}>
            <TimePicker {...config} />
          </Form.Item>
        </Col>
      )
    case "rate":
      return (
        <Col {...colProps}>
          <Form.Item {...formItemConfig}>
            <Rate {...config} />
          </Form.Item>
        </Col>
      )
    case "color":
      return (
        <Col {...colProps}>
          <Form.Item {...formItemConfig}>
            <ColorPicker {...config} />
          </Form.Item>
        </Col>
      )
    case "checkboxGroup":
      return (
        <Col {...colProps}>
          <Form.Item {...formItemConfig}>
            <Checkbox.Group {...config} />
          </Form.Item>
        </Col>
      )
    case "checkbox":
      return (
        <Col {...colProps}>
          <Form.Item {...formItemConfig}>
            <Checkbox {...config} />
          </Form.Item>
        </Col>
      )
    case "input":
      return (
        <Col {...colProps}>
          <Form.Item {...formItemConfig}>
            <Input {...config} />
          </Form.Item>
        </Col>
      )
    case "textArea":
      return (
        <Col {...colProps}>
          <Form.Item {...formItemConfig}>
            <Input.TextArea {...config} />
          </Form.Item>
        </Col>
      )
    case "radio":
      return (
        <Col {...colProps}>
          <Form.Item {...formItemConfig}>
            <Radio {...config} />
          </Form.Item>
        </Col>
      )
    case "select":
      return (
        <Col {...colProps}>
          <Form.Item {...formItemConfig}>
            <Select {...config} popupMatchSelectWidth={false} />
          </Form.Item>
        </Col>
      )
    case "slider":
      return (
        <Col {...colProps}>
          <Form.Item {...formItemConfig}>
            <Slider {...config} />
          </Form.Item>
        </Col>
      )
    case "switch":
      return (
        <Col {...colProps}>
          <Form.Item {...formItemConfig}>
            <Switch {...config} />
          </Form.Item>
        </Col>
      )
    case "number":
      return (
        <Col {...colProps}>
          <Form.Item {...formItemConfig}>
            <InputNumber {...config} />
          </Form.Item>
        </Col>
      )
    case "treeSelect":
      return (
        <Col {...colProps}>
          <Form.Item {...formItemConfig}>
            <TreeSelect {...config} />
          </Form.Item>
        </Col>
      )
    case "tree":
      return (
        <Col {...colProps}>
          <Form.Item {...formItemConfig}>
            <FromTree {...config} />
          </Form.Item>
        </Col>
      )
    case "radioGroup":
      return (
        <Col {...colProps}>
          <Form.Item {...formItemConfig}>
            <Radio.Group {...config} />
          </Form.Item>
        </Col>
      )
    case "date":
      return (
        <Col {...colProps}>
          <Form.Item {...formItemConfig}>
            <DatePicker {...config} />
          </Form.Item>
        </Col>
      )
    case "rangeDate":
      return (
        <Col {...colProps}>
          <Form.Item {...formItemConfig}>
            <DatePicker.RangePicker {...config} />
          </Form.Item>
        </Col>
      )
    case "cascader":
      return (
        <Col {...colProps}>
          <Form.Item {...formItemConfig}>
            <Cascader {...config} />
          </Form.Item>
        </Col>
      )
    case "inputSearch":
      return (
        <Col {...colProps}>
          <Form.Item {...formItemConfig}>
            <Input.Search {...config} />
          </Form.Item>
        </Col>
      )
    case "inputPassword":
      return (
        <Col {...colProps}>
          <Form.Item {...formItemConfig}>
            <Input.Password {...config} />
          </Form.Item>
        </Col>
      )
    case "mentions":
      return (
        <Col {...colProps}>
          <Form.Item {...formItemConfig}>
            <Mentions {...config} />
          </Form.Item>
        </Col>
      )
    case "segmented":
      return (
        <Col {...colProps}>
          <Form.Item {...formItemConfig}>
            <Segmented {...(config as SegmentedProps)} />
          </Form.Item>
        </Col>
      )
    case "diy":
      return (
        <Col {...colProps}>
          <Form.Item {...formItemConfig}>{props.field.component}</Form.Item>
        </Col>
      )
    case "ui":
      return (
        <Col {...colProps}>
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
        </Col>
      )
    default:
      return (
        <Col {...colProps}>
          <Form.Item {...formItemConfig}>
            <Input {...(config as any)} />
          </Form.Item>
        </Col>
      )
  }
}
type FieldListType = Array<(FieldItem & { colProps?: ColProps }) | undefined>
interface Prop extends FormProps {
  fieldList: FieldListType
  children?: ReactNode | undefined
  /** 兼容旧调用；异步字段缓存始终随组件卸载清理。 */
  noModal?: boolean
  rowProps?: RowProps
}
export const FormGuiRender = <T extends Object = {}>(props: Prop) => {
  const {
    noModal: _noModal,
    children,
    fieldList = [],
    rowProps = {},
    ...formProps
  } = props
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
        <Row {...rowProps}>
          {realList.map((item, index) => {
            return (
              <FormItemGuiRender
                field={item}
                key={`${item.fieldType}-${item.formItemConfig?.name}-${index}`}
              />
            )
          })}
        </Row>
        {children}
      </Suspense>
    </Form>
  )
}
