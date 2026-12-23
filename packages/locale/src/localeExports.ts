import {
  createIntl,
  createIntlCache,
  IntlConfig,
  IntlShape
} from "react-intl"
import { lsCommon, EventCommon } from "@whzhuke/common"

declare global {
  interface Window {
    localeData?: Record<string, Record<string, string>>
  }
}

const intlCache = createIntlCache()
let currentIntl: IntlShape | null = null

/** 追加语言包(懒加载完成后注册) */
export function addLocale(name: string, messages: Record<string, string>) {
  if (!window.localeData) window.localeData = {}
  window.localeData[name] = messages
}

/** 获取指定语言(或当前)的 IntlShape */
export function getIntl(locale?: string): IntlShape {
  if (!currentIntl || (locale && currentIntl.locale !== locale)) {
    currentIntl = createIntl(
      { locale: locale || getLocale(), messages: getMessages(locale || getLocale()) },
      intlCache
    )
  }
  return currentIntl
}

export function setIntl(intl: IntlShape) {
  currentIntl = intl
}

/** 当前语言:localStorage `locale` > navigator.language > zh-CN */
export function getLocale(): string {
  const saved = lsCommon.getItem("locale")
  if (saved) return saved
  const nav = typeof navigator !== "undefined" ? navigator.language : "zh-CN"
  return nav || "zh-CN"
}

/** he/ar/fa/ku 等 RTL 语言返回 rtl */
export function getDirection(locale: string): "rtl" | "ltr" {
  return /^(he|ar|fa|ku)/.test(locale) ? "rtl" : "ltr"
}

export function getMessages(locale: string): Record<string, string> {
  return window.localeData?.[locale] || {}
}

/** 切换语言;realReload=true 整页刷新,否则广播 lang_change 事件 */
export function setLocale(lang: string, realReload = true) {
  lsCommon.setItem("locale", lang)
  if (realReload) {
    window.location.reload()
  } else {
    EventCommon.EventBus.emit("lang_change", lang)
  }
}

/** 格式化消息语法糖 */
export function formatMessage(
  id: string,
  values?: Record<string, unknown>
): string {
  return getIntl().formatMessage({ id }, values as Record<string, string>)
}

export function getAllLocales(): string[] {
  return Object.keys(window.localeData || {})
}

export const localeInfo = {
  get: () => getLocale(),
  getDirection,
  getMessages
}

export { createIntl, RawIntlProvider, useIntl, FormattedMessage } from "react-intl"
export type { IntlConfig } from "react-intl"
