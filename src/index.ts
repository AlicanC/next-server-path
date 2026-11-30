import { headers } from "next/headers.js";
import { ReadonlyURLSearchParams } from "next/navigation.js";
import { INTERNAL_PARAMS, SERVER_PATH_HEADER } from "./header.js";

export { SERVER_PATH_HEADER } from "./header.js";

/**
 * The page's path, like `usePathname()`, for server components, layouts, `generateMetadata` and server actions (there:
 * the page the action was called from). Percent-encoded, as in the address bar.
 *
 * ```ts
 * const path = await pathname(); // "/learn/spells"
 * ```
 *
 * Needs `withServerPath` in `proxy.ts`, with a matcher that covers the route, and throws if it is missing. Makes the
 * route dynamic (it reads `headers()`).
 *
 * In a layout it is the path the layout was last rendered for: Next.js keeps layouts across client-side navigations,
 * so after a `<Link>` from `/` to `/learn` a root layout still has `/`. For something that must follow navigation (an
 * active nav item), use `usePathname()` in a client component.
 */
export async function pathname(): Promise<string> {
  return (await read()).pathname;
}

/**
 * The page's query string, like `useSearchParams()`: a `ReadonlyURLSearchParams` (`get`, `getAll`, `has`, iteration;
 * `set`, `append`, `delete` and `sort` throw). Copy it into `new URLSearchParams(…)` to build a new query.
 *
 * ```ts
 * const lang = (await searchParams()).get("lang") ?? "en";
 * ```
 *
 * Same requirements and the same caveat about layouts as {@link pathname}: a layout is not rendered again when only the
 * query string changes in a client-side navigation.
 */
export async function searchParams(): Promise<ReadonlyURLSearchParams> {
  return new ReadonlyURLSearchParams((await read()).query);
}

async function read(): Promise<{ pathname: string; query: URLSearchParams }> {
  const raw = (await headers()).get(SERVER_PATH_HEADER);
  if (raw === null) {
    throw new Error(
      `next-server-path: the request has no ${SERVER_PATH_HEADER} header. Call withServerPath() in proxy.ts ` +
        "and make sure the proxy's matcher covers this route.",
    );
  }
  const queryAt = raw.indexOf("?");
  const query = new URLSearchParams(queryAt === -1 ? "" : raw.slice(queryAt + 1));
  // The proxy already drops these; a header that didn't come from it might not have.
  for (const name of INTERNAL_PARAMS) query.delete(name);
  return { pathname: queryAt === -1 ? raw : raw.slice(0, queryAt), query };
}
