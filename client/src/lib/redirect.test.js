import { expect, test } from "vitest";
import { safeRedirect } from "./redirect";

test.each([
  ["/lessons/1?a=b#c", "/lessons/1?a=b#c"],
  ["//evil.example", "/dashboard"],
  ["/\\evil.example", "/dashboard"],
  ["https://evil.example", "/dashboard"],
  ["javascript:alert(1)", "/dashboard"],
  [null, "/dashboard"],
])("safeRedirect(%s) goes to %s", (target, expected) => {
  expect(safeRedirect(target)).toBe(expected);
});
