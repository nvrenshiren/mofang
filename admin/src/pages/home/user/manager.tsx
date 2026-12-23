import React, { useContext } from "react"
import { ListTable } from "@whzhuke/antd"
import { useMobx } from "@whzhuke/mobx"
import { RuleEnum } from "@service/enum"
import { App, Select, Typography } from "antd"
import { StoreContext } from "@/store"
import adminUserService from "@/services/admin.user.service"

const Page = useMobx(() => {
  const { UserStore, ListStore } = useContext(StoreContext)
  const { message } = App.useApp()
  return (
    <>
      <Typography.Title level={4}>角色管理</Typography.Title>
      <Typography.Paragraph type="secondary">
        用户首次授权登录后出现在这里。产品超级管理员由用户中心指定，优先于本地角色。
      </Typography.Paragraph>
      <ListTable
        apiService={adminUserService.list}
        apiColumns={[
          ["nickname", "昵称", value => value || "未设置"],
          ["id", "用户 ID"],
          ["rule", "本地角色", (value, row) =>
            UserStore.user?.rule === RuleEnum.超级管理员 ? (
              <Select
                aria-label={`${row.nickname || row.id}的本地角色`}
                style={{ width: 120 }} value={value}
                options={[RuleEnum.管理员, RuleEnum.访客].map(role => ({
                  value: role, label: RuleEnum[role]
                }))}
                onChange={async rule => {
                  await adminUserService.edit({ id: row.id, rule })
                  ListStore.updateList(adminUserService.list)
                  message.success("角色已更新")
                }}
              />
            ) : RuleEnum[value]
          ]
        ]}
      />
    </>
  )
})
export default Page
