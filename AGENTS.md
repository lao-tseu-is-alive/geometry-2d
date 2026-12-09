# Geometry 2D contributor guide

## Project layout

| Path | Responsibility |
| --- | --- |
| `packages/geom-2d-core` | Browser-independent TypeScript geometry, numeric helpers, and renderer interfaces |
| `packages/geom-2d-drawing` | Features, drawing boards, and SVG string and Lit rendering backends |
| `packages/geom-2d-ui` | Lit web components, including `<geom-angle-input>` |
| `test` | Bun tests for the three packages |
| `example` | Drawing demos that use built bundles |
| `packages/geom-2d-ui/demo` | Angle input demo |

Keep geometry usable without a DOM. Drawing and UI import core through
`@lao-tseu-is-alive/geom-2d-core`. Use the package entry points for public
exports and avoid deep imports across workspaces.

## Working in the repo

- Inspect `git status --short` first. Keep changes scoped and preserve unrelated
  edits and untracked files.
- Use Bun for workspace dependencies, tests, and builds. Use npm for packaging,
  consumer installation checks, and publishing.
- Follow existing TypeScript conventions, including strict types and explicit
  type imports. Update the public export and the relevant example or package
  README when changing how consumers use an API.
- Edit sources under `packages/`. The build recreates `dist/`, including
  its package manifests. Typedoc generates the API reference under `docs/`.
- Keep credentials, local environment files, and npm authentication material
  out of source, command output, and examples.

## Behavior to preserve

- Geometry uses Cartesian coordinates. Rendering handles screen coordinates
  through the existing `invertY` option.
- Polygon WKT, EWKT, and GeoJSON exports close the ring. GeoJSON exterior rings
  use counterclockwise winding. Preserve the distinction between stored
  vertices and the exported ring.
- Triangle vertex setters enforce the constructor's collinearity rule before
  changing state. Polygon simplicity checks cover overlapping edges and
  backtracking as well as crossings.
- An `angle-change` listener receives matching `value`, `mode`, and `angle`
  values during dispatch, including before Lit's next render.

## Verification

```sh
bun install --frozen-lockfile
bun test
bun run build
bash scripts/test-packages.sh
```

Use `bun test test/<name>.test.ts` for focused checks. Put regression tests
alongside the existing tests and exercise the affected public behavior.
For package exports, declarations, or dependency changes, run the smoke
test after building. It packs the three staged packages, installs them in a
temporary project, and runs TypeScript and Node checks.

Use `bun run dev` after a build for the drawing demos, and
`bun run dev:ui` to verify browser interactions in the angle input.

## npm releases

1. For a coordinated release, update the root and all three workspace
   versions together. Run `bun install --lockfile-only` and review `bun.lock`.
2. Run the verification steps above. Pack from `dist/geom-2d-{core,drawing,ui}`.
   Inspect each tarball for its version, README, license, ESM entry point,
   TypeScript declarations, and GitHub repository metadata. The staged drawing
   and UI manifests should reference the release version of core in their
   peer dependencies.
3. With release authorization, publish to `@lao-tseu-is-alive` with
   `npm publish --access public` from each staged package directory or from its
   tested tarball. Publish core first, then drawing and UI. Have the maintainer
   complete any npm 2FA prompts directly in the browser.
4. Verify availability and the `latest` tags on the public registry. Push the
   annotated `vX.Y.Z` tag when authorized, pointing it to the exact source
   commit built for npm.

The root workspace is private. `ts-simple-2d-geometry` is the deprecated
legacy package and directs users to the three scoped replacements. Use a new
version for release corrections, including README and metadata updates.
