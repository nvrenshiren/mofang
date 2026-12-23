import { createFromIconfontCN } from "@ant-design/icons"

import React from "react"

interface CDNFontConfig {
  id: string
  name: string
  font_family: string
  css_prefix_text: string
  description: string
  glyphs: CDNFontGlyph[]
}

interface CDNFontGlyph {
  icon_id: string
  name: string
  font_class: string
  unicode: string
  unicode_decimal: number
}

export const InitCDNFont = (scriptUrl: string, config: CDNFontConfig) => {
  const IconFontSource = createFromIconfontCN({
    scriptUrl
  })

  return (
    props: React.ComponentProps<ReturnType<typeof createFromIconfontCN>>
  ) => {
    const { type, ...iconConfig } = props
    return (
      <IconFontSource
        type={`${config.css_prefix_text}${type}`}
        {...iconConfig}
      />
    )
  }
}
