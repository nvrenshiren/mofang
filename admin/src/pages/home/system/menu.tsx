import { FilterBar } from "@/components/filter-bar"
import { EditMenu } from "@/components/form/menu/edit.menu"
import { FormModal } from "@/components/modal/form.modal"
import {
  Field_Reset,
  Field_Search,
  Field_Title
} from "@/components/utils/field.list"
import { AntIcon } from "@/components/utils/iconfont.utils"
import adminMenuService from "@/services/admin.menu.service"
import { StoreContext } from "@/store"

import { ExclamationCircleFilled } from "@ant-design/icons"
import { AsyncModal, EnumRender, ListTable, OperateRender } from "@whzhuke/antd"
import { arrayCommon } from "@whzhuke/common"
import { MenuType } from "@service/enum"
import { useMobx } from "@whzhuke/mobx"
import { Button, Col, Modal, Row, Space, message } from "antd"
import { useForm } from "antd/es/form/Form"
import React, { useCallback, useContext } from "react"

const { confirm } = Modal
const Page = useMobx(() => {
  const [form] = useForm()
  const { ListStore } = useContext(StoreContext)
  const titleRender = useCallback(() => {
    return (
      <Row justify="space-between" align="middle">
        <Col>管理菜单列表</Col>
        <Col>
          <Space size="middle">
            <Button type="primary" onClick={EditModal()}>
              添加菜单
            </Button>
          </Space>
        </Col>
      </Row>
    )
  }, [])
  const onReset = useCallback(
    () => ListStore.setParams(adminMenuService.list, {}),
    []
  )
  const onFinish = useCallback(
    data => ListStore.setParams(adminMenuService.list, data),
    []
  )
  const EditModal = useCallback(
    (val?, item?) => async () => {
      const done = await AsyncModal({
        content: FormModal,
        params: {
          formEle: EditMenu,
          formProps: {
            values: item
          },
          title: item ? "编辑菜单" : "新增菜单"
        }
      })
      if (done) {
        ListStore.updateList(adminMenuService.list)
      }
    },
    []
  )
  const DeleteItem = useCallback(
    val => () => {
      confirm({
        title: "确定删除?",
        content: "删除后将同时移除关联的菜单权限",
        okButtonProps: { danger: true },
        icon: <ExclamationCircleFilled />,
        async onOk() {
          try {
            await adminMenuService.del({ ids: [val] })
            ListStore.updateList(adminMenuService.list)
          } catch {
            message.error("删除失败")
          }
        }
      })
    },
    []
  )

  const transformData = useCallback(data => {
    return arrayCommon.doTree(data, "id", "parentId")
  }, [])

  return (
    <Row>
      <Col span={24}>
        <FilterBar
          form={form}
          onReset={onReset}
          onFinish={onFinish}
          rowProps={{
            gutter: [10, 10],
            justify: "start"
          }}
          fieldList={[
            Field_Title,
            {
              fieldType: "select",
              formItemConfig: { name: "type", noStyle: true },
              config: {
                allowClear: !0,
                className: "w-full",
                placeholder: "类型",
                options: [
                  { label: "全部", value: "" },
                  { label: MenuType[MenuType.外链], value: MenuType.外链 },
                  { label: MenuType[MenuType.路由], value: MenuType.路由 }
                ]
              },
              colProps: { xs: 24, sm: 12, lg: 2 }
            },
            Field_Search,
            Field_Reset
          ]}
        />
      </Col>
      <Col span={24}>
        <ListTable
          minHeight={600}
          expandable={{
            defaultExpandedRowKeys: new Array(999)
              .fill("")
              .map((m, index) => index)
          }}
          pagination={false}
          title={titleRender}
          apiColumns={[
            ["sort", "排序", { width: 50 }],
            [
              "icon",
              "图标",
              value => (value ? <AntIcon type={value} /> : ""),
              { width: 80 }
            ],
            ["title", "名称", { width: 200 }],
            ["type", "类型", EnumRender(MenuType), { width: 80 }],
            ["link", "链接"],
            [
              "id",
              "操作",
              OperateRender([
                ["编辑", EditModal],
                ["删除", DeleteItem]
              ]),
              { width: 80, fixed: "right" }
            ]
          ]}
          transformData={transformData}
          apiService={adminMenuService.list}
          pageSize={9999}
        />
      </Col>
    </Row>
  )
})

export default Page
