#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."
repo="$PWD"
consumer="$(mktemp -d)"
trap 'rm -rf "$consumer"' EXIT

tarballs=()
for name in geom-2d-core geom-2d-drawing geom-2d-ui; do
    tarball="$(npm pack "./dist/$name" --pack-destination "$consumer" --cache "$consumer/npm-cache" --loglevel error)"
    tarballs+=("./$tarball")
done

cd "$consumer"
printf '%s\n' '{"private":true,"type":"module"}' > package.json
npm install --cache "$consumer/npm-cache" --no-audit --no-fund "${tarballs[@]}"

cat > smoke.ts <<'EOF'
import { Angle, Point } from "@lao-tseu-is-alive/geom-2d-core";
import { DrawingBoard, Feature, SVGRenderDriver } from "@lao-tseu-is-alive/geom-2d-drawing";
import { GeomAngleInput } from "@lao-tseu-is-alive/geom-2d-ui";

const svg = new DrawingBoard(new SVGRenderDriver())
    .add(new Feature(new Point(3, 4)))
    .render();
if (!svg.includes('cx="3" cy="-4"')) throw new Error("Expected a rendered point");
if (!(new GeomAngleInput().angle instanceof Angle)) {
    throw new Error("Expected the UI to use the installed core package");
}
EOF

"$repo/node_modules/.bin/tsc" --strict --module NodeNext smoke.ts
node smoke.js
