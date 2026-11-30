/**
 * The request header the proxy writes the page's path and query string into (`/learn/spells?lang=tr`). The proxy
 * always overwrites it, so a value a client sends never gets through on a route the proxy runs for.
 */
export const SERVER_PATH_HEADER = "x-server-path";

/** Query parameters Next.js adds for its own use (`?_rsc=` on client navigations), never part of the page's address. */
export const INTERNAL_PARAMS: readonly string[] = ["_rsc"];
