import {expect, test} from "bun:test";
import {Circle, Line, Point, Polygon, type PointLocation} from "../packages/geom-2d-core";

test("closestPointOnSegment projects onto the segment and clamps to its endpoints", () => {
    const line = Line.fromArray([[0, 0], [4, 0]]);
    const point = new Point(2, 3);
    expect(line.closestPointOnSegment(point).toArray()).toEqual([2, 0]);
    expect(line.closestPointOnSegment({x: -2, y: 3}).toArray()).toEqual([0, 0]);
    expect(line.closestPointOnSegment({x: 6, y: 3}).toArray()).toEqual([4, 0]);
    expect(point.distanceToSegment(new Point(0, 0), new Point(4, 0))).toBe(3);
    expect(point.distanceToSegment(new Point(2, 0), new Point(2, 0))).toBe(3);
});

test("locatePoint distinguishes polygon interiors, edges, vertices and exterior points", () => {
    const polygon = Polygon.fromArray([[0, 0], [4, 0], [4, 4], [2, 2], [0, 4], [0, 4], [0, 0]]);
    const inside: PointLocation = polygon.locatePoint({x: 2, y: 1});
    expect(inside).toBe("inside");
    expect(polygon.locatePoint({x: 3, y: 3}, 0)).toBe("boundary");
    expect(polygon.locatePoint({x: 2, y: 2})).toBe("boundary");
    expect(polygon.locatePoint({x: 2, y: 3})).toBe("outside");
    expect(polygon.locatePoint({x: 4.005, y: 2}, 0.01)).toBe("boundary");
    expect(polygon.locatePoint({x: 4.005, y: 2}, 0)).toBe("outside");
    expect(polygon.locatePoint({x: -0.009, y: -0.009}, 0.01)).toBe("outside");
    expect(polygon.containsPoint({x: 3, y: 3})).toBe(true);
    expect(() => polygon.locatePoint({x: NaN, y: 0})).toThrow(RangeError);
});

test("circle classification uses distance to the circumference on either side", () => {
    const circle = new Circle(new Point(1e9, -1e9), 4);
    expect(circle.locatePoint({x: 1e9, y: -1e9})).toBe("inside");
    expect(circle.locatePoint({x: 1e9 + 4, y: -1e9}, 0)).toBe("boundary");
    expect(circle.locatePoint({x: 1e9 + 4.25, y: -1e9}, 0.25)).toBe("boundary");
    expect(circle.locatePoint({x: 1e9 + 3.75, y: -1e9}, 0.25)).toBe("boundary");
    expect(circle.locatePoint({x: 1e9 + 4.25, y: -1e9})).toBe("outside");
    expect(() => circle.locatePoint(circle.center, -1)).toThrow(RangeError);
});
