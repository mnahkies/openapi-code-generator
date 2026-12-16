import {describe, expect, it} from "vitest"
import {TestOutputTypeChecker} from "./typescript-compiler.test-utils.ts"

describe("test/typescript-compiler", () => {
  const typechecker = new TestOutputTypeChecker()

  it("should throw is provided code doesn't typecheck successfully", async () => {
    expect(() =>
      typechecker.typecheck([
        {
          filename: "unit-test.ts",
          content: `
          const x = "foo"
          const y: number = x
        `,
        },
      ]),
    ).toThrow(/TS2322: Type 'string' is not assignable to type 'number'/)
  })

  it("resolves Windows-style virtual files through relative imports", () => {
    typechecker.typecheck([
      {filename: ".\\value.ts", content: "export const value = 1"},
      {
        filename: ".\\index.ts",
        content: 'import {value} from "./value"; const result: number = value',
      },
    ])
  })

  it("should not throw if the provided code is valid", async () => {
    expect(() =>
      typechecker.typecheck([
        {
          filename: "unit-test.ts",
          content: `
            const x = "foo"
            const y: string = x
        `,
        },
      ]),
    ).not.toThrow()
  })
})
