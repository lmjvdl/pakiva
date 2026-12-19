import { describe, expect, it } from "vitest";

import { parseTorobClid, torobClidCookieOptions, torobClidHeaders } from "./torob-clid";

describe("torob click id", () => {
  it("accepts safe ids and rejects everything else", () => {
    expect(parseTorobClid("a1b2-c3_d4")).toBe("a1b2-c3_d4");
    expect(parseTorobClid("")).toBeNull();
    expect(parseTorobClid(undefined)).toBeNull();
    expect(parseTorobClid("x".repeat(65))).toBeNull();
    expect(parseTorobClid("<script>")).toBeNull();
    expect(parseTorobClid("a b")).toBeNull();
  });

  it("forwards only a valid id", () => {
    expect(torobClidHeaders("abc")).toEqual({ "X-Torob-Clid": "abc" });
    expect(torobClidHeaders("bad value")).toEqual({});
  });

  it("keeps the cookie private and for seven days", () => {
    expect(torobClidCookieOptions(true)).toMatchObject({ httpOnly: true, secure: true, maxAge: 604800 });
  });
});
