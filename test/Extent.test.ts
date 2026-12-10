import {expect, test} from "bun:test";
import {Circle, getCombinedExtent, Line, Point, type Extent} from "../packages/geom-2d-core";

test("combines extents of mixed geometries from an iterable without including the origin", () => {
    function* geometries() {
        yield new Point(-10, 4);
        yield Line.fromArray([[-7, 3], [-2, 8]]);
        yield new Circle(new Point(-6, 5), 2);
    }

    expect(getCombinedExtent(geometries())).toEqual([-10, 3, -2, 8]);
    expect(getCombinedExtent([])).toBeUndefined();
});

test("returns an independent extent even for a single structural input", () => {
    const original: Extent = [2, 3, 4, 5];
    const combined = getCombinedExtent([{getExtent: () => original}]);
    expect(combined).toEqual(original);
    expect(combined).not.toBe(original);
});
