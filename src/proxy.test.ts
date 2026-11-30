import { describe, expect, it } from "@jest/globals";
import { NextRequest } from "next/server.js";
import { SERVER_PATH_HEADER } from "./header.js";
import { serverPathProxy, withServerPath } from "./proxy.js";

const req = (url: string, headers?: Record<string, string>) => new NextRequest(url, { headers });

describe("withServerPath", () => {
  it("records the path and query, without _rsc", () => {
    const h = withServerPath(req("https://x.dev/learn/spells?lang=tr&_rsc=abc&account=Ember"));
    expect(h.get(SERVER_PATH_HEADER)).toBe("/learn/spells?lang=tr&account=Ember");
  });
  it("records just the path when there is no query", () => {
    expect(withServerPath(req("https://x.dev/")).get(SERVER_PATH_HEADER)).toBe("/");
  });
  it("overwrites a value the client sent, and keeps the other headers", () => {
    const h = withServerPath(
      req("https://x.dev/a", { [SERVER_PATH_HEADER]: "/spoofed", cookie: "c=1" }),
    );
    expect(h.get(SERVER_PATH_HEADER)).toBe("/a");
    expect(h.get("cookie")).toBe("c=1");
  });
  it("adds to headers the proxy already started", () => {
    const own = new Headers({ "x-own": "1" });
    expect(withServerPath(req("https://x.dev/a"), own)).toBe(own);
    expect(own.get(SERVER_PATH_HEADER)).toBe("/a");
    expect(own.get("x-own")).toBe("1");
  });
  it("keeps the path and query percent-encoded", () => {
    expect(withServerPath(req("https://x.dev/r/%C3%A7?q=%C3%A7")).get(SERVER_PATH_HEADER)).toBe(
      "/r/%C3%A7?q=%C3%A7",
    );
  });
});

describe("serverPathProxy", () => {
  it("forwards the header to the render, not to the browser", () => {
    const res = serverPathProxy(req("https://x.dev/a?b=1"));
    expect(res.headers.get(`x-middleware-request-${SERVER_PATH_HEADER}`)).toBe("/a?b=1");
    expect(res.headers.get(SERVER_PATH_HEADER)).toBeNull();
  });
});
