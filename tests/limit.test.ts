import { expect, test } from "vitest";
import { createLimiter, EVERYONE } from "../src/lib/limit";

test("each visitor has a limit, which resets the next day", () => {
  const allow = createLimiter();
  expect([1, 2, 3].map(() => allow("a", "document", 2, "d1"))).toEqual([true, true, false]);
  expect(allow("b", "document", 2, "d1")).toBe(true);
  expect(allow("a", "speak", 2, "d1")).toBe(true);
  expect(allow("a", "document", 2, "d2")).toBe(true);
});
test("everyone together has a limit", () => {
  const allow = createLimiter();
  for (let i = 0; i < EVERYONE * 2; i++) expect(allow(`v${i}`, "document", 2, "d1")).toBe(true);
  expect(allow("new", "document", 2, "d1")).toBe(false);
});
