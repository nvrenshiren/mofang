import { Tree, TreeProps } from "antd"

import React, { Key, useCallback, useEffect, useState } from "react"

export interface FromTreeProps extends TreeProps {
  value?: Key[]
  rowKey?: string
  onChange?: (val?: Key[]) => void
}

export const FromTree: React.FC<FromTreeProps> = props => {
  const { value, rowKey = "id", onChange, children, ...treeProps } = props
  const [checkedKeys, setCheckedKeys] = useState<{ checked: Key[]; halfChecked: Key[] } | Key[]>(value || [])
  const [selectedKeys, setSelectedKeys] = useState<Key[]>([])
  const onSelect = useCallback<Required<TreeProps>["onSelect"]>(selectedKeys => {
    setSelectedKeys(selectedKeys)
  }, [])
  const onCheck = useCallback<Required<TreeProps>["onCheck"]>(checked => setCheckedKeys(checked), [])
  useEffect(() => {
    if (!!props.checkStrictly) {
      setCheckedKeys({ checked: value || [], halfChecked: [] })
    } else {
      setCheckedKeys(value || [])
    }
  }, [value])
  useEffect(() => {
    !!onChange && onChange("checked" in checkedKeys ? checkedKeys.checked : checkedKeys)
  }, [checkedKeys])

  return <Tree {...treeProps} defaultSelectedKeys={selectedKeys} checkedKeys={checkedKeys} onCheck={onCheck} onSelect={onSelect} selectedKeys={selectedKeys} />
}
