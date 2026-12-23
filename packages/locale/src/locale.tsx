import React, { useEffect, useMemo, useState } from "react"
import { RawIntlProvider, createIntl, createIntlCache } from "react-intl"
import { EventCommon } from "@whzhuke/common"
import {
  addLocale,
  getAllLocales,
  getIntl,
  getMessages
} from "./localeExports"

const intlCache = createIntlCache()

/** IntlProvider 容器:监听 lang_change 事件后重建 intl 实例 */
export const LocaleContainer: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [locale, setLocaleState] = useState(getIntl().locale)

  useEffect(() => {
    const onChange = (lang: string) => {
      setLocaleState(lang)
    }
    EventCommon.EventBus.on("lang_change", onChange)
    return () => {
      EventCommon.EventBus.off("lang_change", onChange)
    }
  }, [])

  const intl = useMemo(
    () =>
      createIntl(
        { locale, messages: getMessages(locale) },
        intlCache
      ),
    [locale]
  )

  return <RawIntlProvider value={intl}>{children}</RawIntlProvider>
}

/** 语言包懒加载:data 为 `{ 'zh-CN.ts': () => import(...) }` 形式,并行加载后 addLocale */
export const LocalProvider: React.FC<{
  data: Record<string, () => Promise<{ default: Record<string, string> }>>
  children: React.ReactNode
}> = ({ data, children }) => {
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const entries = Object.entries(data)
    Promise.all(
      entries.map(async ([name, loader]) => {
        const mod = await loader()
        addLocale(name.replace(/\.ts$/, ""), mod.default)
      })
    ).then(() => setReady(true))
  }, [data])

  if (!ready && getAllLocales().length === 0) return null
  return <>{children}</>
}

/** 常用语言配置表:lang / label / title */
export const defaultLangUConfigMap: Record<
  string,
  { lang: string; label: string; title: string }
> = {
  "zh-CN": { lang: "zh-CN", label: "简体中文", title: "Simplified Chinese" },
  "en-US": { lang: "en-US", label: "English", title: "English" }
}
