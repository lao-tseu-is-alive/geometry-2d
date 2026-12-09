# @lao-tseu-is-alive/geom-2d-drawing

Render `geom-2d-core` shapes as SVG strings or Lit templates using a drawing board and styled features.

```sh
npm install @lao-tseu-is-alive/geom-2d-core @lao-tseu-is-alive/geom-2d-drawing
```

```ts
import { Point } from "@lao-tseu-is-alive/geom-2d-core";
import { DrawingBoard, Feature, SVGRenderDriver } from "@lao-tseu-is-alive/geom-2d-drawing";

const svg = new DrawingBoard(new SVGRenderDriver())
  .add(new Feature(new Point(3, 4), { fill: "steelblue" }))
  .render();
```

[Source, documentation, and examples](https://github.com/lao-tseu-is-alive/geometry-2d#readme)
