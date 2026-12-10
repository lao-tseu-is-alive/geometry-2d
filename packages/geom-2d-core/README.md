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

Shapes expose `toObject()` for embedding geometry in JSON payloads. Use
`JSON.stringify(shape.toObject())` when you need to serialize it yourself, or
call `shape.toJSON()` to get JSON text directly.

## Intersections and tolerances

- `line.intersectSegment(other)` returns `none`, `point`, or `overlap`.
  Overlap endpoints follow the direction of the first segment.
- `circle.intersectLine(line)` and `circle.intersectSegment(line)` intersect
  the circumference with an infinite line or a bounded segment. The result
  has kind `none`, `point`, or `two-points`.
- `circle.intersectCircle(other)` also returns `coincident` when the centers
  and radii agree within tolerance. `intersectsCircle()` tests overlap of the
  filled disks, including containment.

Pass a non-negative distance tolerance as the second argument to these
methods. The default, `DISTANCE_TOLERANCE`, is absolute in coordinate units.
Direction comparisons use `ANGULAR_TOLERANCE`, a dimensionless threshold
applied to unit directions. Polygon winding uses the sign of the signed area.

`Circle.fromWKT()` and `Circle.fromEWKT()` check that every vertex of a closed
`CIRCULARSTRING` lies on the resulting circle. For coordinates rounded more
coarsely than the default exporter, pass a radial tolerance in coordinate units
as the second argument. `Angle` accepts finite values in degrees, radians,
or gradians.

## Spatial queries

`line.closestPointOnSegment(point)` returns the orthogonal projection when it
falls on the segment, and the nearest endpoint otherwise.
`circle.locatePoint(point)`, `polygon.locatePoint(point)`, and
`triangle.locatePoint(point)` return
`"inside"`, `"boundary"`, or `"outside"`. A point within
`DISTANCE_TOLERANCE` of the boundary is classified as `"boundary"`.
Pass a different absolute distance as the second argument if needed.
`triangle.containsPoint(point)` includes the boundary, and
`triangle.centroid()` returns the mean position of its three vertices.
`triangle.incircle()` returns the circle tangent to its three sides, and
`triangle.circumcircle()` returns the circle through its three vertices.

`getCombinedExtent(geometries)` accepts an iterable of objects with a
`getExtent()` method and returns a new `[minX, minY, maxX, maxY]` tuple.
An empty iterable returns `undefined`.

[Source, documentation, and examples](https://github.com/lao-tseu-is-alive/geometry-2d#readme)
