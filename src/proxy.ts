import { NextResponse, type NextRequest } from "next/server";
import { INTERNAL_PARAMS, SERVER_PATH_HEADER } from "./header";

/**
 * The request's headers plus the one `pathname()` and `searchParams()` read. Pass the result as
 * `NextResponse.next({ request: { headers } })` (or `NextResponse.rewrite(url, { request: { headers } })`), which
 * forwards it to the render. `NextResponse.next({ headers })` would send it to the browser instead.
 *
 * ```ts
 * export function proxy(request: NextRequest) {
 *   const headers = withServerPath(request);
 *   headers.set("x-something-else", "…");
 *   return NextResponse.next({ request: { headers } });
 * }
 * ```
 *
 * The recorded address is the one the browser asked for (`request.nextUrl`), also when the proxy then rewrites, as
 * `usePathname()` would show it.
 *
 * @param headers Headers to add to, if the proxy has already started its own copy. Defaults to a copy of the
 *   request's.
 */
export function withServerPath(
  request: NextRequest,
  headers: Headers = new Headers(request.headers),
): Headers {
  headers.set(SERVER_PATH_HEADER, serverPathOf(request));
  return headers;
}

/** A whole proxy that does only this: `export { serverPathProxy as proxy } from "@warlock/next-server-path/proxy";`. */
export function serverPathProxy(request: NextRequest): NextResponse {
  return NextResponse.next({ request: { headers: withServerPath(request) } });
}

/** `/path?query`, without Next's own parameters. Percent-encoded, so it is safe in a header. */
export function serverPathOf(request: NextRequest): string {
  const { pathname, searchParams } = request.nextUrl;
  const query = new URLSearchParams(searchParams);
  for (const name of INTERNAL_PARAMS) query.delete(name);
  const search = query.toString();
  return search ? `${pathname}?${search}` : pathname;
}
