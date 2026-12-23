import * as AntdIcons from "@ant-design/icons"
import { QuestionCircleOutlined } from "@ant-design/icons"
import { Button, Card, Popover } from "antd"
import React, { useCallback } from "react"
import config from "./iconfont.json"

type IconComponent = typeof QuestionCircleOutlined

const iconByName = new Map<string, IconComponent>()
for (const [name, component] of Object.entries(AntdIcons)) {
  const match = name.match(/^(.*?)(Outlined|Filled|TwoTone)$/)
  if (!match) continue
  const base = match[1].toLowerCase().replace(/[^a-z0-9]/g, "")
  iconByName.set(`${base}:${match[2].toLowerCase()}`, component as IconComponent)
}

const normalizeIconName = (value: string) =>
  value.toLowerCase().replace(/[^a-z0-9]/g, "")

const resolveIcon = (type?: string): IconComponent => {
  const name = type?.trim() ?? ""
  const filled = /(?:-fill|fill|-f)$/i.test(name)
  const base = name.replace(/(?:-fill|fill|-f)$/i, "")
  const normalized = normalizeIconName(base)
  return (
    iconByName.get(`${normalized}:${filled ? "filled" : "outlined"}`) ??
    iconByName.get(`${normalized}:outlined`) ??
    iconByName.get(`${normalized}:filled`) ??
    iconByName.get(`${normalized}:twotone`) ??
    QuestionCircleOutlined
  )
}

export const AntIcon: React.FC<
  Omit<React.ComponentProps<IconComponent>, "type"> & { type?: string }
> = ({ type, ...props }) => {
  const Icon = resolveIcon(type)
  return <Icon {...props} />
}

export interface FromIconProps {
  value?: string
  onChange?: (val?: string) => void
}
const itemStyle: React.CSSProperties = {
  width: "20%",
  textAlign: "center",
  padding: "5px 0",
  fontSize: 24,
  cursor: "pointer"
}
export const FormIcon: React.FC<FromIconProps> = props => {
  const { value, onChange } = props
  const onClick = useCallback(
    (val: string) => () => {
      onChange?.(val)
    },
    []
  )

  return (
    <Popover
      placement="right"
      content={
        <Card
          style={{
            width: 400,
            height: 400,
            overflowY: "auto",
            paddingRight: 1
          }}
        >
          {config.glyphs.map(item => {
            return (
              <Card.Grid
                onClick={onClick(item.font_class)}
                key={item.icon_id}
                title={item.name}
                style={{
                  ...itemStyle,
                  backgroundColor:
                    item.font_class === value ? "#8ecafe" : "transparent",
                  color: item.font_class === value ? "#fff" : "inherit"
                }}
                children={<AntIcon type={item.font_class} />}
              />
            )
          })}
        </Card>
      }
      title="选择图标"
      trigger="click"
    >
      <Button icon={value ? <AntIcon type={value} /> : <></>}>选择图标</Button>
    </Popover>
  )
}
