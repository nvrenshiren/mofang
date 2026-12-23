import { Table, TableProps, Empty, Spin, Pagination } from "antd"

import { useMobx } from "@whzhuke/mobx"
import React, { useCallback, useContext, useEffect, useMemo } from "react"
import { buildColumn, buildColumnParams } from "./column.utils"
import { StoreContext } from "./context"
import { AnyObject, listApi } from "./interface"

export type RefTable = <
  P extends AnyObject = AnyObject,
  T extends AnyObject = AnyObject
>(
  props: React.PropsWithChildren<Omit<TableProps<T>, "columns">> & {
    apiColumns: buildColumnParams<T>
    pageSize?: number
    apiService?: listApi<P, T>
    transformData?: (data: T[]) => any[]
    exportData?: (data?: T[]) => void
    exportIndex?: (index?: number) => void
    testData?: T[]
    minHeight?: string | number
    saveParams?: boolean
    defaultParams?: Partial<P>
    renderRecords?: (rows: T[]) => React.ReactNode
  }
) => React.ReactElement

export const ListTable = useMobx<RefTable>(props => {
  const {
    apiColumns,
    pageSize = 20,
    apiService,
    transformData,
    exportData,
    exportIndex,
    testData,
    minHeight,
    pagination,
    saveParams = false,
    defaultParams = {},
    renderRecords,
    ...tableProps
  } = props

  const ListStore = useContext(StoreContext)
  const listItem = useMemo(() => {
    if (!apiService) return null
    const item = ListStore.static.getList(apiService)
    ListStore.setPage(apiService, { take: pageSize })
    return item
  }, [pageSize, apiService])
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
  const columns = useMemo(() => buildColumn(apiColumns), [apiColumns])

  useEffect(() => {
    return () => {
      if (!saveParams && apiService) {
        ListStore.setParams(apiService, {})
      }
    }
  }, [])

  const records = (testData ||
    listItem?.data.rows ||
    tableProps.dataSource ||
    []) as AnyObject[]
  if (renderRecords)
    return (
      <div className="records-collection">
        {tableProps.title && (
          <div className="records-collection-title">
            {tableProps.title(records)}
          </div>
        )}
        <Spin spinning={!!listItem?.loading}>
          {records.length ? (
            renderRecords(records)
          ) : (
            <Empty
              image={Empty.PRESENTED_IMAGE_SIMPLE}
              description="暂无符合条件的记录"
            />
          )}
        </Spin>
        {apiService && pagination !== false && (
          <div className="records-pagination">
            <Pagination
              size="small"
              onChange={pageChange}
              total={listItem?.data.total || 0}
              pageSize={listItem?.page.take || 20}
              current={
                Math.floor(
                  (listItem?.page.skip || 0) / (listItem?.page.take || 20)
                ) + 1
              }
              showSizeChanger={false}
              hideOnSinglePage
              showTotal={showTotal}
              {...(typeof pagination === "object" ? pagination : {})}
            />
          </div>
        )}
      </div>
    )
  return (
    <Table
      sticky
      rowKey="id"
      loading={apiService ? listItem?.loading : false}
      size="middle"
      columns={columns}
      dataSource={
        (testData ||
          listItem?.data.rows ||
          tableProps.dataSource ||
          []) as AnyObject[]
      }
      scroll={{
        //待定勿删
        x: "max-content",
        y: minHeight || 450
      }}
      pagination={
        apiService
          ? typeof pagination === "boolean"
            ? pagination
            : {
                size: "middle",
                placement: ["bottomCenter"],
                onChange: pageChange,
                showTotal,

                total: listItem?.data.total || 0,
                pageSize: listItem?.page.take || 20,
                current: listItem?.page.skip
                  ? listItem?.page.skip / (listItem?.page.take || 20) + 1
                  : 1,
                showSizeChanger: false,
                hideOnSinglePage: !0,
                ...pagination
              }
          : false
      }
      {...tableProps}
    />
  )
})
