import { FromTree } from "@whzhuke/antd"
import { arrayCommon } from "@whzhuke/common"
import { PermissionType, RuleEnum } from "@service/enum"
import { useMobx } from "@whzhuke/mobx"
import { useFetch } from "@whzhuke/usehook"
import { App, Button, Flex, Grid, Menu, MenuProps, Spin } from "antd"
import { DataNode } from "antd/es/tree"
import React, { Suspense, useCallback, useMemo, useRef, useState } from "react"
import adminMenuService from "../../../services/admin.menu.service"
import adminRulesService from "../../../services/admin.rules.service"

const Page = useMobx(() => {
  const screens = Grid.useBreakpoint()
  const [rule, setRule] = useState<RuleEnum.访客 | RuleEnum.管理员>(
    RuleEnum.管理员
  )
  const [permission, setPermission] = useState<
    PermissionType.菜单 | PermissionType.操作
  >(PermissionType.菜单)
  const setType = useCallback(
    (action: Function): MenuProps["onClick"] =>
      info => {
        action(info.key)
      },
    []
  )

  return (
    <Flex className="permission-workspace" wrap gap={20}>
      <Menu
        className="permission-roles" style={{ minWidth: 140 }}
        onClick={setType(setRule)}
        selectedKeys={[rule]}
        mode={screens.md === false ? "horizontal" : "vertical"}
        items={[RuleEnum.管理员, RuleEnum.访客].map(rule => ({
          key: rule,
          label: RuleEnum[rule]
        }))}
      />
      <Flex vertical flex={1} className="permission-content">
        <Menu
          selectedKeys={[permission]}
          onClick={setType(setPermission)}
          mode="horizontal"
          items={[PermissionType.菜单, PermissionType.操作].map(permission => ({
            key: permission,
            label: PermissionType[permission]
          }))}
        />
        <Flex className="permission-tree" style={{ marginTop: 16 }}>
          <Suspense fallback={<Spin />}>
            <PermissionTree key={rule + permission} rule={rule} permission={permission} />
          </Suspense>
        </Flex>
      </Flex>
    </Flex>
  )
})

const PermissionTree = (props: {
  rule: RuleEnum.访客 | RuleEnum.管理员
  permission: PermissionType.菜单 | PermissionType.操作
}) => {
  const { message } = App.useApp()
  const { rule, permission } = props
  const [{ data: itemConfigList }] = useFetch(
    adminRulesService.itemConfigList,
    [{ rule, type: permission }]
  )
  const [{ data: menuList }] = useFetch(adminMenuService.list, [
    { take: 9999, skip: 0 }
  ])
  const [{ data: actionList }] = useFetch(adminRulesService.actionList, [])
  const actionTreeData = useMemo(() => {
    return actionList.reduce((prev, current) => {
      const { tag, name, path } = current
      const [entryName, moduleName] = tag.split("/").filter(n => !!n)
      const [entryKey, moduleKey] = path.split("/").filter(n => !!n)
      let entry = prev.find(m => m.key === entryKey)
      if (!entry) {
        entry = { key: entryKey, title: entryName, children: [] }
        prev.push(entry)
      }
      let module = entry.children?.find(m => m.key === entryKey + moduleKey)
      if (!module) {
        module = { key: entryKey + moduleKey, title: moduleName, children: [] }
        entry.children?.push(module)
      }
      module.children?.push({ key: path, title: name })
      return prev
    }, [] as DataNode[])
  }, [actionList])

  const saveAction = useCallback(() => {
    adminRulesService
      .itemConfigSet({
        rule,
        type: permission,
        data: valueRef.current.map(n => n.toString())
      })
      .then(() => {
        message.success("保存成功")
      })
      .finally(() => {
        useFetch.clear(adminRulesService.itemConfigList, [
          { rule, type: permission }
        ])
      })
  }, [rule, permission])
  const valueRef = useRef<React.Key[]>([])
  const onChange = useCallback(
    (e?: React.Key[]) => {
      valueRef.current =
        e?.filter(n =>
          permission === PermissionType.菜单 ? !0 : n.toString().includes("/")
        ) || []
    },
    [permission]
  )

  return (
    <Flex vertical gap={20} className="w-full">
      <Flex>
        <Button block={false} type="primary" onClick={saveAction}>
          保存
        </Button>
      </Flex>

      {permission === PermissionType.菜单 && (
        <FromTree
          onChange={onChange}
          checkable
          height={500}
          value={itemConfigList.rows.map(m => m.data)}
          selectable={false}
          treeData={arrayCommon.doTree(
            menuList.rows.map(m => ({ ...m, key: m.id })),
            "id",
            "parentId"
          )}
        />
      )}
      {permission === PermissionType.操作 && (
        <FromTree
          onChange={onChange}
          value={itemConfigList.rows.map(m => m.data)}
          rootStyle={{ width: "100%" }}
          height={500}
          checkable
          selectable={false}
          treeData={actionTreeData}
        />
      )}
    </Flex>
  )
}

export default Page
