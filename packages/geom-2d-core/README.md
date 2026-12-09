# @lao-tseu-is-alive/geom-2d-core

TypeScript primitives for Cartesian 2D geometry, including points, lines, circles, triangles, polygons, and angles.

```sh
npm install @lao-tseu-is-alive/geom-2d-core
```

```ts
import { Polygon } from "@lao-tseu-is-alive/geom-2d-core";

const triangle = Polygon.fromArray([[0, 0], [4, 0], [0, 3]]);
console.log(triangle.area()); // 6
```

[Source, documentation, and examples](https://github.com/lao-tseu-is-alive/geometry-2d#readme)
