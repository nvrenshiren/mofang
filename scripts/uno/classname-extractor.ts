/**
 * UnoCSS 自定义 className 提取器
 *
 * 比 UnoCSS 默认提取器更强的地方:
 *  1. 状态机追踪表达式边界 ({...} / (...) / [...]) 而非简单计数
 *  2. 正确处理模板字符串里的 ${...} 嵌套
 *  3. 注释擦除,过滤 // ... 和 /* ... *​/ 里的 className
 *  4. 支持 cls / classList 触发关键字
 *  5. 兼容 class: {...} 写法 (后端模板常见)
 *
 * 走规则:
 *   - 属性写法: className="..." → 直接到对应引号
 *   - 表达式写法: className={...} → 状态机定位表达式边界,提取内部所有字符串字面量
 */

function findClassNameExpression(
  code: string,
  startPos: number
): { start: number; end: number } {
  let depth = 0
  let stringChar: string | null = null
  let escape = false
  let templateDepth = 0 // 模板字符串内 ${} 嵌套深度

  for (let i = startPos; i < code.length; i++) {
    const ch = code[i]
    const prev = i > 0 ? code[i - 1] : ""

    // 在字符串内部
    if (stringChar) {
      if (escape) {
        escape = false
        continue
      }
      if (ch === "\\") {
        escape = true
        continue
      }
      if (ch === stringChar) {
        stringChar = null
        continue
      }
      // 模板字符串内嵌 ${}
      if (stringChar === "`" && ch === "$" && code[i + 1] === "{") {
        templateDepth++
        i++
        continue
      }
      continue
    }

    // 进入字符串
    if (ch === '"' || ch === "'" || ch === "`") {
      stringChar = ch
      continue
    }

    // 模板字符串 ${} 内部当 JS 代码追踪
    if (templateDepth > 0) {
      if (ch === "{") depth++
      else if (ch === "}") {
        depth--
        if (depth === 0) templateDepth--
      }
      continue
    }

    // 深度追踪
    if (ch === "(" || ch === "[" || ch === "{") {
      depth++
    } else if (ch === ")" || ch === "]" || ch === "}") {
      depth--
      if (depth === -1) return { start: startPos, end: i }
    } else if (depth === 0 && (ch === "," || ch === ";" || ch === "\n")) {
      return { start: startPos, end: i }
    }
  }
  return { start: startPos, end: code.length }
}

function extractStringLiterals(code: string): string[] {
  const matches: string[] = []
  const re = /"((?:[^"\\]|\\.)*)"|'((?:[^'\\]|\\.)*)'|`((?:[^`\\]|\\.)*)`/g
  let m: RegExpExecArray | null
  while ((m = re.exec(code)) !== null) {
    const content = m[1] ?? m[2] ?? m[3]
    if (content) {
      content.split(/\s+/).forEach(cls => cls && matches.push(cls))
    }
  }
  return matches
}

export function extractClassNames(code: string): string[] {
  // 注释擦除:替换为同长度空格,保留位置供后续正则匹配
  const cleanedCode = code
    .replace(/\/\/[^\n]*/g, m => " ".repeat(m.length))
    .replace(/\/\*[\s\S]*?\*\//g, m => " ".repeat(m.length))

  const matches = new Set<string>()
  // 支持 = 和 : 两种赋值;触发关键字覆盖 className/class/cls/classList
  const triggerRe = /(?:className|class|cls|classList)\s*[:=]\s*/g
  let m: RegExpExecArray | null
  while ((m = triggerRe.exec(cleanedCode)) !== null) {
    const start = m.index + m[0].length
    const firstChar = cleanedCode[start]

    // === 属性写法: class="..." ===
    if (firstChar === '"' || firstChar === "'" || firstChar === "`") {
      const stringChar = firstChar
      let i = start + 1
      let escape = false
      while (i < cleanedCode.length) {
        if (escape) {
          escape = false
          i++
          continue
        }
        if (cleanedCode[i] === "\\") {
          escape = true
          i++
          continue
        }
        if (cleanedCode[i] === stringChar) break
        i++
      }
      const literal = cleanedCode.substring(start + 1, i)
      literal.split(/\s+/).forEach(cls => cls && matches.add(cls))
      continue
    }

    // === 表达式写法: className={...} ===
    const { end } = findClassNameExpression(cleanedCode, start)
    const exprCode = cleanedCode.substring(start, end)
    extractStringLiterals(exprCode).forEach(cls => matches.add(cls))
  }
  return Array.from(matches)
}

/**
 * UnoCSS 提取器格式
 * 配合 uno.config.ts 的 extractors 字段使用
 */
export const classNameExtractor = {
  name: "class-name-state-machine",
  extract(ctx: { code: string }) {
    return extractClassNames(ctx.code)
  }
}
