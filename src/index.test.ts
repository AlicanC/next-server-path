import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { SERVER_PATH_HEADER } from "./header.js";

let incoming = new Headers();
jest.unstable_mockModule("next/headers.js", () => ({ headers: async () => incoming }));

// Imported after the mock is registered, so it gets the mocked next/headers.
const { pathname, searchParams } = await import("./index.js");

beforeEach(() => {
  incoming = new Headers({
    [SERVER_PATH_HEADER]: "/learn/spells?account=Ember&lang=tr&tag=a&tag=b",
  });
});

describe("pathname", () => {
  it("is the path without the query", async () => {
    expect(await pathname()).toBe("/learn/spells");
  });
  it("is the path when there is no query", async () => {
    incoming = new Headers({ [SERVER_PATH_HEADER]: "/" });
    expect(await pathname()).toBe("/");
  });
  it("explains a missing proxy", async () => {
    incoming = new Headers();
    await expect(pathname()).rejects.toThrow(/withServerPath\(\) in proxy\.ts/);
  });
});

describe("searchParams", () => {
  it("reads like useSearchParams()", async () => {
    const q = await searchParams();
    expect(q.get("account")).toBe("Ember");
    expect(q.getAll("tag")).toEqual(["a", "b"]);
    expect(q.has("missing")).toBe(false);
    expect(q.toString()).toBe("account=Ember&lang=tr&tag=a&tag=b");
  });
  it("is read-only, as useSearchParams() is", async () => {
    // Typed without arguments (they're deprecated stubs); call them the way code ported from URLSearchParams would.
    const q: URLSearchParams = await searchParams();
    expect(() => q.set("account", "x")).toThrow(/ReadonlyURLSearchParams/);
    expect(() => q.delete("account")).toThrow(/ReadonlyURLSearchParams/);
  });
  it("copies into a URLSearchParams to build a new query", async () => {
    const next = new URLSearchParams(await searchParams());
    next.set("lang", "en");
    expect(next.toString()).toBe("account=Ember&lang=en&tag=a&tag=b");
  });
  it("drops _rsc from a header that wasn't written by the proxy", async () => {
    incoming = new Headers({ [SERVER_PATH_HEADER]: "/a?_rsc=1&b=2" });
    expect((await searchParams()).toString()).toBe("b=2");
  });
  it("is empty without a query", async () => {
    incoming = new Headers({ [SERVER_PATH_HEADER]: "/a" });
    expect([...(await searchParams())]).toEqual([]);
  });
});
