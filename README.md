# next-server-path

`usePathname()` and `useSearchParams()` for the server. Next.js (App Router, 16+) gives a page its `searchParams` as a
prop, but layouts get no query string, and server components deep in the tree get neither path nor query. This package
has two parts:

1. **In `proxy.ts`**, `withServerPath(request)` copies the request's path and query into a request header.
2. **On the server**, `await pathname()` and `await searchParams()` read that header back, in any server component,
   layout, `generateMetadata` or server action.

```ts
import { pathname, searchParams } from "next-server-path";

const path = await pathname(); // "/learn/spells", like usePathname()
const lang = (await searchParams()).get("lang"); // a ReadonlyURLSearchParams, like useSearchParams()
```

## Setup

The package is plain ES modules with type declarations (`dist/`), so the app needs no `transpilePackages`.

If the app has no proxy yet, use this one as the whole proxy:

```ts
// proxy.ts
export { serverPathProxy as proxy } from "next-server-path/proxy";

// Pages only: not Next's own files, and not files in public/ (anything with an extension).
export const config = { matcher: ["/((?!_next/|.*\\.[^/]+$).*)"] };
```

To add it to a proxy you already have, pass the headers it returns as `request: { headers }`. That forwards them to the
render. A top-level `headers` would send them to the browser instead.

```ts
import { withServerPath } from "next-server-path/proxy";

export function proxy(request: NextRequest) {
  const headers = withServerPath(request); // a copy of the request's headers, plus ours
  headers.set("x-something-else", "…");
  return NextResponse.next({ request: { headers } });
  // or: NextResponse.rewrite(url, { request: { headers } })
}
```

`withServerPath(request, headers)` adds to a `Headers` object the proxy has already started.

## What you get

This was checked against `usePathname()` / `useSearchParams()` on the same page in a Next 16.4.6 app:

| Case                         | `pathname()` / `searchParams()`                                                     |
| ---------------------------- | ----------------------------------------------------------------------------------- |
| `/a?tag=1&tag=2`             | `/a`; `getAll("tag")` is `["1", "2"]`                                               |
| `/%C3%A7ay%20x?q=%C3%A7`     | `/%C3%A7ay%20x` (percent-encoded, as `usePathname()` returns it); `get("q")` is `ç` |
| Proxy rewrites to `/target`  | The address the browser asked for, not `/target`                                    |
| Client sends `x-server-path` | Overwritten by the proxy                                                            |
| Server action                | The page the action was called from                                                 |
| Next's `?_rsc=`              | Never included                                                                      |

`searchParams()` returns Next's own `ReadonlyURLSearchParams`, so `set`, `append`, `delete` and `sort` throw. To build a
new query, copy it: `new URLSearchParams(await searchParams())`.

Both functions read `headers()`, so the route renders on every request (dynamic). On a route the proxy's matcher
skips, they throw an error that says so.

## Layouts don't follow client navigation

Next.js keeps a layout across client-side navigations: it renders only the segments that change, even when the query
string changes. **In a layout, `pathname()` and `searchParams()` are the address the layout was last rendered for.**
After a `<Link>` from `/a` to `/b`, the root layout still shows `/a`, while the page and `usePathname()` show `/b`.

So in a layout, use them only for values that every navigation keeps (a `?lang=` that all links carry, for example),
or for things that only matter on the first request. For anything that has to follow navigation, such as an active
nav item, use `usePathname()` in a client component. Pages, `generateMetadata` and server actions always get the
current address.

## Development

Node 26.13.1 (`.nvmrc`) and pnpm 12.23.0 (`packageManager`).

```sh
pnpm install
pnpm test       # Jest
pnpm run check  # typecheck (tsrs), lint (oxlint), format check (oxfmt); also the pre-commit hook
pnpm run build  # dist/: ES modules and .d.ts
```

CI runs the checks (`.github/workflows/checks.yml`) and Jest (`.github/workflows/test.yml`) in parallel on every pull
request, and again on every push to `main` as part of the release workflow.

## Releasing

Versions, `CHANGELOG.md`, npm and GitHub releases are handled by [Changesets](https://github.com/changesets/changesets)
and `.github/workflows/release.yml`.

1. In a pull request with a change users will notice, run `pnpm changeset`: pick `patch`, `minor` or `major` and write
   the changelog line. Commit the file it adds under `.changeset/`.
2. Once it is merged, the release workflow opens (or updates) a **Version Packages** pull request that bumps
   `version`, writes `CHANGELOG.md` and deletes the changesets.
3. Merging that pull request publishes to npm, tags `v<version>` and creates the GitHub release with the changelog
   entry. It publishes only after the checks and Jest pass on `main`.

Publishing uses [npm trusted publishing](https://docs.npmjs.com/trusted-publishers), so the repository keeps no npm
token. The very first publish needs one, because trusted publishing is set up on a package that already exists:

1. Add an npm access token that can publish as the `NPM_TOKEN` repository secret, and merge the first Version Packages
   pull request.
2. On npmjs.com, under the package's settings, add a trusted publisher: GitHub Actions, this repository, workflow
   `release.yml`.
3. Delete the `NPM_TOKEN` secret (and the token on npm).

The repository needs **Settings → Actions → General → Allow GitHub Actions to create and approve pull requests**, so
the workflow can open the Version Packages pull request.
