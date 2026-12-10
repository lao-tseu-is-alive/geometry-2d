import { expect, test } from "bun:test";
import { Circle, Line, Point, Polygon, type CircleIntersection, type SegmentIntersection } from "../packages/geom-2d-core";

test("segment intersections distinguish crossing, endpoint contact and collinear overlap", () => {
    const segment = Line.fromArray([[4, 4], [0, 0]]);
    const overlap: SegmentIntersection = segment.intersectSegment(Line.fromArray([[1, 1], [5, 5]]), 0);
    expect(overlap.kind).toBe("overlap");
    if (overlap.kind !== "overlap") throw new Error("Expected overlap");
    expect(overlap.start.toArray()).toEqual([4, 4]);
    expect(overlap.end.toArray()).toEqual([1, 1]);
    expect(segment.intersectSegment(Line.fromArray([[4, 4], [5, 5]]), 0)).toEqual({
        kind: "point", point: new Point(4, 4),
    });
    expect(segment.intersectSegment(Line.fromArray([[5, 5], [6, 6]]))).toEqual({kind: "none"});
    expect(segment.intersectSegment(Line.fromArray([[0, 1], [4, 5]]))).toEqual({kind: "none"});
    expect(segment.intersectSegment(Line.fromArray([[2, 0], [2, 4]]))).toEqual({
        kind: "point", point: new Point(2, 2),
    });
    expect(segment.getSegmentIntersectionWith(Line.fromArray([[1, 1], [5, 5]]))).toBeNull();
});

test("nearly parallel segments can still cross when their endpoints are separated", () => {
    const base = Line.fromArray([[0, 0], [100, 0]]);
    const crossing = Line.fromArray([[0, -1e-8], [100, 1e-8]]);
    expect(base.isParallelTo(crossing)).toBe(true);
    expect(base.intersectSegment(crossing)).toEqual({kind: "point", point: new Point(50, 0)});
});

test("segment distance tolerance controls near contacts", () => {
    const a = Line.fromArray([[0, 0], [1, 0]]);
    const b = Line.fromArray([[1 + 1e-7, 0], [2, 0]]);
    expect(a.intersectSegment(b)).toEqual({kind: "none"});
    expect(a.intersectSegment(b, 1e-6)).toEqual({kind: "point", point: new Point(1, 0)});
    expect(() => a.intersectSegment(b, -1)).toThrow(RangeError);
    expect(() => a.moveRel(1e20, 1e20)).toThrow(RangeError);
    expect(a.start.toArray()).toEqual([0, 0]);
    expect(a.end.toArray()).toEqual([1, 0]);
});

test("polygon turn direction and convexity hold across scales and translations", () => {
    const polygon = Polygon.fromArray([[0, 0], [4, 0], [4, 4], [2, 1], [0, 4]]);
    for (const scale of [1e-5, 1, 1e5]) {
        const transformed = polygon.scale(scale).translate(new Point(1e6, -1e6));
        expect(transformed.orientation()).toBe(1);
        expect(transformed.isConvex()).toBe(false);
        expect(transformed.isSimple()).toBe(true);
    }
});

test("polygon simplicity rejects a vertex touching a non-adjacent edge", () => {
    const polygon = Polygon.fromArray([[0, 0], [4, 0], [4, 4], [2, 0], [0, 4]]);
    expect(polygon.isSimple()).toBe(false);
});

test("circle-line intersections are ordered and segment intersections are clipped", () => {
    const circle = new Circle(new Point(0, 0), 5);
    const line = Line.fromArray([[8, 0], [4, 0]]);
    expect(circle.intersectLine(line)).toEqual({
        kind: "two-points", points: [new Point(5, 0), new Point(-5, 0)],
    });
    expect(circle.intersectSegment(line)).toEqual({kind: "point", point: new Point(5, 0)});
    expect(circle.intersectSegment(Line.fromArray([[5, 5], [7, 5]]))).toEqual({kind: "none"});
    expect(circle.intersectLine(Line.fromArray([[0, 5], [7, 5]]))).toEqual({
        kind: "point", point: new Point(0, 5),
    });
    expect(circle.intersectSegment(Line.fromArray([[5, 0], [7, 0]]))).toEqual({
        kind: "point", point: new Point(5, 0),
    });
});

test("circle-circle intersections distinguish coincidence, tangency and containment", () => {
    const circle = new Circle(new Point(0, 0), 5);
    expect(circle.intersectCircle(circle.clone())).toEqual({kind: "coincident"});
    const tangent = new Circle(new Point(2, 0), 3);
    expect(circle.intersectCircle(tangent)).toEqual({kind: "point", point: new Point(5, 0)});
    expect(tangent.intersectCircle(circle)).toEqual({kind: "point", point: new Point(5, 0)});
    expect(circle.intersectCircle(new Circle(new Point(10, 0), 5))).toEqual({
        kind: "point", point: new Point(5, 0),
    });
    expect(circle.intersectCircle(new Circle(new Point(1, 0), 2))).toEqual({kind: "none"});
    expect(circle.intersectCircle(new Circle(new Point(11, 0), 5))).toEqual({kind: "none"});
    const secant: CircleIntersection = circle.intersectCircle(new Circle(new Point(6, 0), 5));
    expect(secant.kind).toBe("two-points");
    if (secant.kind !== "two-points") throw new Error("Expected two points");
    expect(secant.points.map(p => p.toArray())).toEqual([[3, 4], [3, -4]]);
    expect(() => circle.intersectCircle(tangent, Infinity)).toThrow(RangeError);
});

test("circle secants preserve distance units at different scales", () => {
    for (const scale of [1e-5, 1, 1e5]) {
        const circle = new Circle(new Point(0, 0), 5 * scale);
        const line = Line.fromArray([[-6 * scale, 3 * scale], [6 * scale, 3 * scale]]);
        const result = circle.intersectSegment(line);
        expect(result.kind).toBe("two-points");
        if (result.kind !== "two-points") throw new Error("Expected two points");
        expect(result.points[0].x / scale).toBeCloseTo(-4, 9);
        expect(result.points[1].x / scale).toBeCloseTo(4, 9);
    }
});
