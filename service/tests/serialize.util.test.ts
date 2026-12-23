import { describe, expect, it } from "vitest"
import { Prisma } from "../prisma/generated/client"
import serializeDecimal from "../src/common/utils/serialize.util"

describe("serializeDecimal", () => {
  it("Decimal → number", () => {
    expect(serializeDecimal(new Prisma.Decimal("12.34"))).toBe(12.34)
    expect(serializeDecimal(new Prisma.Decimal(0))).toBe(0)
  })

  it("递归处理嵌套对象与数组", () => {
    const input = {
      price: new Prisma.Decimal("99.5"),
      rows: [
        { amount: new Prisma.Decimal("1.1"), title: "a" },
        { amount: new Prisma.Decimal("2.2"), title: "b" }
      ],
      nested: { deep: { fee: new Prisma.Decimal("0.01") } }
    }
    const out = serializeDecimal(input)
    expect(out.price).toBe(99.5)
    expect(out.rows.map(r => r.amount)).toEqual([1.1, 2.2])
    expect(out.nested.deep.fee).toBe(0.01)
    expect(out.rows[0].title).toBe("a")
  })

  it("Date / null / 原始类型保持原样", () => {
    const d = new Date("2026-07-04T00:00:00Z")
    expect(serializeDecimal(d)).toBe(d)
    expect(serializeDecimal(null)).toBeNull()
    expect(serializeDecimal(undefined)).toBeUndefined()
    expect(serializeDecimal("text")).toBe("text")
    expect(serializeDecimal(42)).toBe(42)
  })
})
