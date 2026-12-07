import { describe, expect, it } from "vitest";

import { buildCsp, originOf } from "./csp";

const base = { nonce: "abc123", isDev: false, apiOrigin: "https://shop.example", mediaOrigin: "https://shop.example", upgradeInsecure: true };

describe("buildCsp", () => {
  it("is strict by default and carries the nonce", () => {
    const csp = buildCsp(base);
    expect(csp).toContain("script-src 'self' 'nonce-abc123' 'strict-dynamic'");
    expect(csp).not.toContain("unsafe-eval");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("worker-src 'self'");
    expect(csp).toContain("manifest-src 'self'");
    expect(csp).toContain("upgrade-insecure-requests");
    expect(csp).toContain("connect-src 'self' https://shop.example");
  });
  it("allows Google Analytics only when enabled", () => {
    expect(buildCsp(base)).not.toContain("googletagmanager");
    const csp = buildCsp({ ...base, analytics: true });
    expect(csp.match(/script-src[^;]*/)?.[0]).toContain("https://www.googletagmanager.com");
    expect(csp.match(/connect-src[^;]*/)?.[0]).toContain("https://*.google-analytics.com");
    expect(csp.match(/script-src[^;]*/)?.[0]).not.toContain("unsafe-inline");
  });
  it("allows inline styles but never inline scripts", () => {
    expect(buildCsp(base).match(/style-src[^;]*/)?.[0]).toContain("'unsafe-inline'");
    expect(buildCsp(base).match(/script-src[^;]*/)?.[0]).not.toContain("unsafe-inline");
  });
  it("relaxes only what dev tooling needs", () => {
    const csp = buildCsp({ ...base, isDev: true });
    expect(csp).toContain("'unsafe-eval'");
    expect(csp).toContain("ws:");
    expect(csp).not.toContain("upgrade-insecure-requests");
  });
  it("does not upgrade requests on plain-HTTP sites", () => {
    expect(buildCsp({ ...base, upgradeInsecure: false })).not.toContain("upgrade-insecure-requests");
  });
  it("extracts origins", () => {
    expect(originOf("http://localhost:8000/api")).toBe("http://localhost:8000");
  });
});
