import { expect, test } from "bun:test";
import { Circle, Line, Point, Polygon, Triangle } from "../packages/geom-2d-core";

test("geometry JSON preserves special characters in shape and vertex names", () => {
    const name = 'name with "quotes", a \\ and a newline\n';
    const a = new Point(0, 0, name);
    const b = new Point(3, 0, name);
    const c = new Point(0, 4, name);
    const line = new Line(a, b, name);
    const triangle = new Triangle(a, b, c, name);
    const polygon = new Polygon([a, b, c], name);
    const circle = new Circle(a, 2, name);

    expect(Point.fromJSON(a.toJSON()).toObject()).toEqual(a.toObject());
    expect(Line.fromJSON(line.toJSON()).toObject()).toEqual(line.toObject());
    expect(Triangle.fromJSON(triangle.toJSON()).toObject()).toEqual(triangle.toObject());
    expect(Polygon.fromJSON(polygon.toJSON()).toObject()).toEqual(polygon.toObject());
    expect(Circle.fromJSON(circle.toJSON()).toObject()).toEqual(circle.toObject());

    expect(JSON.parse(JSON.stringify(polygon.toObject()))).toEqual({
        points: [{x: 0, y: 0, name}, {x: 3, y: 0, name}, {x: 0, y: 4, name}],
        name,
    });
});
