import { set } from "lodash-es"
import React, {
  ComponentType,
  Suspense,
  lazy,
  useContext,
  useMemo
} from "react"
import {
  RouteObject,
  UNSAFE_RouteContext,
  useMatches,
  useRoutes
} from "react-router"

type ImporterComponent = () => Promise<{ default: ComponentType }>
interface RouteList {
  [key: string]: ImporterComponent | RouteList
}

function generatePathConfig(props: Props) {
  const { pages, pageRoot = "./pages/" } = props

  const pathConfig: RouteList = {}
  Object.keys(pages).forEach(filePath => {
    const routePath = filePath
      .replace(pageRoot, "")
      .replace(/\.tsx?/, "")
      // 转换动态路由 $[foo].tsx => :foo
      .replace(/\[([\w-]+)]/, ":$1")

      .replace(/([\w-]+)/, "$1")
      .split("/")

    set(pathConfig, routePath, pages[filePath])
  })
  return pathConfig
}
function wrapSuspense(
  importer: ImporterComponent | undefined = undefined,
  props: Props
) {
  if (!importer) {
    return undefined
  }

  // 使用 React.lazy 包裹 () => import() 语法
  const Component = lazy(importer)

  const { loading: Loading } = props
  // 结合 Suspense ，这里可以自定义 loading 组件
  return (
    <Suspense fallback={Loading ? <Loading /> : null}>
      <Component />
    </Suspense>
  )
}
function mapPathConfigToRoute(cfg: RouteList, props: Props): RouteObject[] {
  const { indexName = "index" } = props

  // route 的子节点为数组
  return Object.entries(cfg).map(([routePath, child]) => {
    // () => import() 语法判断
    if (typeof child === "function") {
      // 等于 index 则映射为当前根路由
      const isIndex = routePath === indexName
      return {
        index: isIndex,
        path: isIndex ? undefined : routePath,
        // 转换为组件
        element: wrapSuspense(child, props),
        errorElement: PageError
      }
    }
    // 否则为目录，则查找下一层级
    const { _layout, ...rest } = child
    return {
      path: routePath,
      // layout 处理
      element: wrapSuspense(_layout as ImporterComponent, props),
      // 递归 children
      children: mapPathConfigToRoute(rest, props),
      errorElement: PageError
    }
  })
}
let PageError: React.ReactNode
export function generateRouteConfig(props: Props) {
  const { _layout, _404, ...pathConfig } = generatePathConfig(props)
  PageError = wrapSuspense(_404 as ImporterComponent, props)
  const children = mapPathConfigToRoute(pathConfig, props)
  if (PageError) children.push({ path: "*", element: PageError })
  // 提取跟路由的 layout
  const list: RouteObject[] = [
    {
      path: props.root || "/",
      element: wrapSuspense(_layout as ImporterComponent, props),
      children,
      errorElement: PageError
    }
  ]

  return list
}
interface Props {
  root?: string
  pages: { [key: string]: () => Promise<any> }
  pageRoot?: string
  indexName?: string
  loading?: ComponentType
}

export const PagesRoutes: React.FC<Props> = props => {
  const routeConfig = useMemo(() => {
    return generateRouteConfig(props)
  }, [props])
  return useRoutes(routeConfig)
}

export const useRoutesContext = () => {
  return useContext(UNSAFE_RouteContext)
}
export const useRouteId = () => {
  const matches = useMatches()
  return matches[matches.length - 1]?.id
}
