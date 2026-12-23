import {
  Col,
  ColProps,
  Empty,
  Flex,
  FlexProps,
  Pagination,
  PaginationProps,
  Row,
  RowProps,
  Spin
} from "antd"

import { useMobx } from "@whzhuke/mobx"
import React, { useCallback, useContext, useEffect, useMemo } from "react"
import { StoreContext } from "./context"
import { AnyObject, listApi } from "./interface"

export type RefGuiProps = <
  P extends AnyObject = AnyObject,
  T extends AnyObject = AnyObject
>(
  props: Omit<FlexProps, "children"> & {
    renderGui: React.ComponentType<{
      item: T
      index?: number
      [key: string]: any
    }>
    pageSize?: number
    apiService: listApi<P, T>
    transformData?: (data?: T[]) => any[]
    exportData?: (data?: T[]) => void
    exportIndex?: (index?: number) => void
    testData?: T[]
    rowProps?: RowProps
    height?: number
    colProps?: ColProps
    pageFlexProps?: Omit<FlexProps, "children">
    pageProps?: Omit<
      PaginationProps,
      "onChange" | "pageSize" | "defaultCurrent" | "current" | "total"
    >
    rowKey?: string
    saveParams?: boolean
    defaultParams?: Partial<P>
  }
) => React.ReactElement

export const ListGui = useMobx<RefGuiProps>(props => {
  const {
    rowKey,
    renderGui: RenderGui,
    apiService,
    transformData,
    exportData,
    exportIndex,
    testData,
    pageProps,
    pageFlexProps,
    rowProps,
    colProps,
    height = window.innerHeight - 200,
    pageSize = 20,
    saveParams = false,
    defaultParams = {},
    ...warpProps
  } = props
  const ListStore = useContext(StoreContext)
  const listItem = useMemo(() => {
    const item = ListStore.static.getList(apiService)
    ListStore.setPage(apiService, { take: pageSize })
    return item
  }, [apiService, pageSize])
  const pageChange = useCallback((pageNum: number, pageSize: number) => {
    if (!apiService) return
    ListStore.setPage(apiService, {
      skip: (pageNum - 1) * pageSize,
      take: pageSize
    })
    exportIndex && exportIndex(pageNum)
  }, [])

  useEffect(() => {
    if (!listItem || !apiService) return
    if (listItem.loading) return
    ListStore.setList(apiService, {
      loading: true
    })
    const params = { ...defaultParams, ...listItem.params, ...listItem.page }
    const realParams: AnyObject = {}
    Object.keys(params)
      .filter(key => ![null, undefined, "", NaN].includes(params[key]))
      .forEach(k => {
        realParams[k] = params[k]
      })
    apiService(realParams)
      .then(res => {
        ListStore.setList(apiService, {
          data: {
            ...res.data,
            rows: transformData ? transformData(res.data.rows) : res.data.rows
          }
        })
        exportData && exportData(res.data.rows)
      })
      .finally(() => {
        ListStore.setList(apiService, {
          loading: false
        })
      })
  }, [listItem?.uptime])
  const showTotal = useCallback((total: number, range: [number, number]) => {
    return <>共{total}条数据</>
  }, [])

  useEffect(() => {
    return () => {
      if (!saveParams && apiService) {
        ListStore.setParams(apiService, {})
      }
    }
  }, [])
  return (
    <Spin spinning={listItem.loading}>
      <Flex style={{ height }} gap={15} vertical {...(warpProps || {})}>
        <Flex
          flex={1}
          vertical
          style={{
            overflowY: "auto",
            padding: "10px",
            margin: "-10px",
            height: "100%"
          }}
        >
          <Row gutter={[20, 20]} {...(rowProps || {})}>
            {listItem.data.rows.length ? (
              listItem.data.rows.map((item, index) => {
                return (
                  <Col key={rowKey ? item[rowKey] : index} {...colProps}>
                    <RenderGui
                      item={item}
                      index={index}
                      key={rowKey ? item[rowKey] : index}
                    />
                  </Col>
                )
              })
            ) : (
              <Col
                span={24}
                style={{
                  display: "flex",
                  justifyContent: "center",
                  padding: 50
                }}
              >
                <Empty />
              </Col>
            )}
          </Row>
        </Flex>
        <Flex
          justify="center"
          {...(pageFlexProps || {})}
          style={{ paddingTop: 15, paddingBottom: 10 }}
        >
          <Pagination
            hideOnSinglePage
            onChange={pageChange}
            onShowSizeChange={pageChange}
            pageSize={listItem.page?.take || 20}
            defaultCurrent={listItem.page?.skip || 1}
            current={listItem.page?.skip || 1}
            total={listItem.data?.count || 0}
            showTotal={showTotal}
            {...(pageProps || {})}
          />
        </Flex>
      </Flex>
    </Spin>
  )
})
