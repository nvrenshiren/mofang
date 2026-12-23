import React, { useState } from "react"
import { FormGuiRender } from "@whzhuke/antd"
import { Space, Button, Grid } from "antd"
import { FilterOutlined } from "@ant-design/icons"
import { Field_Search, Field_Reset } from "./utils/field.list"

const labels: Record<string, string> = {
  username: "用户名",
  realName: "真实姓名",
  title: "标题",
  type: "菜单类型",
  platform: "平台",
  range: "时间"
}

/** 搜索配置保持原契约；统一标签、控件宽度和操作组的基线。 */
export function FilterBar({
  fieldList,
  rowProps,
  ...props
}: React.ComponentProps<typeof FormGuiRender>) {
  const screens = Grid.useBreakpoint()
  const [manualExpanded, setExpanded] = useState<boolean | null>(null)
  const expanded = manualExpanded ?? screens.md !== false
  const fields = fieldList.filter(
    item => item && item !== Field_Search && item !== Field_Reset
  )
  const actions = fieldList.filter(
    item => item === Field_Search || item === Field_Reset
  )
  return (
    <section
      className="admin-filterbar"
      aria-label="筛选条件"
      data-expanded={expanded}
    >
      <div className="admin-filterbar-caption">
        <Button
          type="text"
          size="small"
          icon={<FilterOutlined />}
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
        >
          筛选条件 · {expanded ? "收起" : "展开"}
        </Button>
      </div>
      <div
        hidden={!expanded}
        style={{ display: expanded ? undefined : "none" }}
      >
        <FormGuiRender
          {...props}
          layout="vertical"
          colon={false}
          rowProps={{ ...rowProps, gutter: [16, 16], align: "bottom" }}
          fieldList={[
            ...fields.map(item => ({
              ...item!,
              colProps: { xs: 24, sm: 12, lg: 8, xxl: 6 },
              formItemConfig: {
                ...item!.formItemConfig,
                noStyle: false,
                label:
                  item!.formItemConfig?.label ||
                  labels[String(item!.formItemConfig?.name)] ||
                  String(item!.formItemConfig?.name || "条件"),
                style: { marginBottom: 0 }
              },
              ...("config" in item!
                ? {
                    config: {
                      ...item!.config,
                      style: { ...item!.config?.style, width: "100%" }
                    }
                  }
                : {})
            })),
            ...(actions.length
              ? [
                  {
                    fieldType: "diy" as const,
                    formItemConfig: { noStyle: true },
                    colProps: { xs: 24, sm: 12, lg: 8, xxl: 6 },
                    component: (
                      <Space className="admin-filter-actions">
                        {actions.map((action, index) => (
                          <React.Fragment key={index}>
                            {action?.fieldType === "diy"
                              ? action.component
                              : null}
                          </React.Fragment>
                        ))}
                      </Space>
                    )
                  }
                ]
              : [])
          ]}
        />
      </div>
    </section>
  )
}
