import { defineConfig, presetAttributify, presetIcons } from "unocss"
import { presetWind4 } from "@unocss/preset-wind4"
import transformerVariantGroup from "@unocss/transformer-variant-group"
import transformerDirectives from "@unocss/transformer-directives"
import { createRemToPxProcessor } from "@unocss/preset-wind4/utils"
import { classNameExtractor } from "../scripts/uno/classname-extractor"

export default defineConfig<any>({
  presets: [
    presetWind4({
      preflights: {
        reset: !0,
        theme: {
          mode: "on-demand",
          process: [createRemToPxProcessor(16)]
        }
      }
    }),
    presetAttributify({
      strict: !0,
      prefix: "un-",
      prefixedOnly: !0
    }), // 属性化模式
    presetIcons() // 图标预设
  ],
  extractors: [classNameExtractor],
  shortcuts: {},
  rules: [
    // 自定义动画简写：animate-[name_duration_easing_delay_iteration]
    // 内置 animate-[...] 只能匹配 theme.animation.keyframes 中的完整 keyframe 名，
    // 这里我们自定义：把 keyframe 内容从 theme 注入到 @keyframes，并把剩余部分作为 animation 简写
    [
      /^animate-\[(.+)\]$/,
      ([, body], { theme }) => {
        const cleaned = body
          .replace(/(^|[^\\])_/g, "$1 ")
          .replace(/\\_/g, "_")
          .trim()
        const tokens = cleaned.split(/\s+/)
        const name = tokens[0]

        if ("animation" in theme) {
          const kf = theme.animation.keyframes[name]
          const rest = tokens.slice(1).join(" ")
          return [
            `@keyframes ${name}${kf}`,
            { animation: rest ? `${name} ${rest}` : name }
          ]
        } else {
          return
        }
      }
    ]
  ],

  safelist: [],
  transformers: [transformerDirectives(), transformerVariantGroup()],
  theme: {
    animation: {
      keyframes: {
        blobDrift:
          "{0%{transform:translate(0,0)_scale(1)}33%{transform:translate(30px,-20px)_scale(1.1)}66%{transform:translate(-20px,15px)_scale(0.95)}100%{transform:translate(0,0)_scale(1)}}",
        orbPulse:
          "{0%{transform:translate(-50%,-50%)_scale(1);opacity:0.6}50%{transform:translate(-50%,-50%)_scale(1.05);opacity:0.9}100%{transform:translate(-50%,-50%)_scale(1);opacity:0.6}}",
        auroraWave:
          "{0%{transform:translateX(-50%)_scaleY(0.8);opacity:0.3}25%{transform:translateX(-30%)_scaleY(1.1);opacity:0.5}50%{transform:translateX(-10%)_scaleY(0.9);opacity:0.35}75%{transform:translateX(-30%)_scaleY(1.05);opacity:0.5}100%{transform:translateX(-50%)_scaleY(0.8);opacity:0.3}}",
        twinkle:
          "{0%,100%{opacity:0.2;transform:scale(0.8)}50%{opacity:1;transform:scale(1.2)}}",
        floatUp:
          "{0%,100%{transform:translateY(0)}50%{transform:translateY(-15px)}}",
        shimmer:
          "{0%{background-position:0%_center}100%{background-position:200%_center}}",
        fadeSlideUp:
          "{from{opacity:0;transform:translateY(24px)}to{opacity:1;transform:translateY(0)}}",
        slideDown:
          "{from{opacity:0;transform:translateY(-8px)_scaleY(0.95)}to{opacity:1;transform:translateY(0)_scaleY(1)}}",
        pulse: "{0%,100%{opacity:1}50%{opacity:0.5}}"
      }
    },
    colors: {
      // 可以扩展主题颜色
    }
  },
  blocklist: [/^ant-/, /^mui-/],
  postprocess: [createRemToPxProcessor(16)]
})
