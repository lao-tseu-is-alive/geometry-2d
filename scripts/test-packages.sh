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
import { Angle, Point, Triangle, getCombinedExtent, type Extent } from "@lao-tseu-is-alive/geom-2d-core";
import { DrawingBoard, Feature, SVGRenderDriver } from "@lao-tseu-is-alive/geom-2d-drawing";
import { GeomAngleInput } from "@lao-tseu-is-alive/geom-2d-ui";

const svg = new DrawingBoard(new SVGRenderDriver())
    .add(new Feature(new Point(3, 4)))
    .render();
if (!svg.includes('cx="3" cy="-4"')) throw new Error("Expected a rendered point");
if (!(new GeomAngleInput().angle instanceof Angle)) {
    throw new Error("Expected the UI to use the installed core package");
}

const triangle = Triangle.fromSides(5, 4, 3);
const inscribed = triangle.incircle();
const circumscribed = triangle.circumcircle();
if (Math.abs(inscribed.radius - 1) > 1e-9 || Math.abs(circumscribed.radius - 2.5) > 1e-9) {
    throw new Error("Expected circle radii 1 and 2.5 for a 3-4-5 triangle");
}

const extent: Extent | undefined = getCombinedExtent([triangle, new Point(-2, 6)]);
if (extent?.join(",") !== "-2,0,3,6" || getCombinedExtent([]) !== undefined) {
    throw new Error("Expected the combined geometry bounds and undefined for empty input");
}
const emptyBoard = new DrawingBoard(new SVGRenderDriver());
if (emptyBoard.getGlobalExtent().join(",") !== "0,0,0,0") {
    throw new Error("Expected an empty drawing board to keep its default extent");
}
EOF

"$repo/node_modules/.bin/tsc" --strict --module NodeNext smoke.ts
node smoke.js
