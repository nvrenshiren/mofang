// 全局类型声明文件
// 引入 TMap 类型包
import MapTypes from "tmap-gl-types"

declare global {
  interface Window {
    TMap: typeof MapTypes | {}
    initGLMap: () => void
  }
}

// 导出相关工具函数和 hooks
export { MapContext, useEventListener } from "./utils"
// 暴露组件
export { default as BaseMap } from "./TMap"
export { default as Arc } from "./Arc"
export { default as Area } from "./Area"
export { default as Grid } from "./Grid"
export { default as Heat } from "./Heat"
export { default as InfoWindow } from "./InfoWindow"
export { default as MultiLabel } from "./MultiLabel"
export { default as MultiMarker } from "./MultiMarker"
export { default as MultiPolygon } from "./MultiPolygon"
export { default as MultiPolyline } from "./MultiPolyline"
export { default as MultiCircle } from "./MultiCircle"
export * from "./interfaces"
export * from "./constants"
