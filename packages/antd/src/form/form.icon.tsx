import { Button, Card, Popover, Tabs, theme } from "antd"

import * as AntdIcon from "@ant-design/icons"
import React, { useCallback, useMemo } from "react"
export interface FromIconProps {
  value?: string
  onChange?: (val?: string) => void
}
const itemStyle: React.CSSProperties = {
  width: "20%",
  textAlign: "center",
  padding: "5px 0",
  fontSize: 20,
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

  const IconList = useMemo(() => {
    const keys = Object.keys(AntdIcon)
    return ["Outlined", "Filled", "TwoTone"].map(type => {
      return {
        key: type,
        label: type,
        children: (
          <Card
            style={{
              width: 300,
              height: 300,
              overflowY: "auto",
              paddingRight: 1
            }}
          >
            {keys
              .filter(
                k => k.includes(type) && typeof AntdIcon[k] !== "function"
              )
              .map(key => {
                return (
                  <Card.Grid
                    onClick={onClick(key)}
                    key={key}
                    style={{
                      ...itemStyle,
                      backgroundColor:
                        key === value ? "#8ecafe" : "transparent",
                      color: key === value ? "#fff" : "inherit"
                    }}
                    children={React.createElement(AntdIcon[key])}
                  />
                )
              })}
          </Card>
        )
      }
    })
  }, [value])
  return (
    <Popover
      placement="right"
      content={
        <Tabs size="small" defaultActiveKey="Outlined" items={IconList} />
      }
      title="选择图标"
      trigger="click"
    >
      <Button icon={value ? React.createElement(AntdIcon[value]) : <></>}>
        选择图标
      </Button>
    </Popover>
  )
}
