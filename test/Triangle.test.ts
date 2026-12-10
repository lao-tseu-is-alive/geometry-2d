import {describe, test, expect} from "bun:test";
import { Angle, Point, Triangle, type coordinatesTriangleArray } from "../packages/geom-2d-core";

describe("Triangle module", () => {
  const PO = new Point(0, 0, "PO");
  const PObis = new Point(0, 0, "PObis");
  const P1 = new Point(1, 1, "P1");
  const P2 = new Point(1, 0, "P1");
  const T0 = new Triangle(PO, P1, P2, "T0");
  const point1 = new Point(-1, -Math.sqrt(3) / 3);
  const point2 = new Point(1, -Math.sqrt(3) / 3);
  const point3 = new Point(0, (2 * Math.sqrt(3)) / 3);
  const triangleEquilateral = new Triangle(point1, point2, point3);

  describe("Geometric factories", () => {
    test("fromSides preserves the opposite-side convention", () => {
      const triangle = Triangle.fromSides(5, 4, 3, "right");
      expect(triangle.pA.toArray()).toEqual([0, 0]);
      expect(triangle.pB.toArray()).toEqual([3, 0]);
      expect(triangle.pC.toArray()).toEqual([0, 4]);
      expect([triangle.a, triangle.b, triangle.c]).toEqual([5, 4, 3]);
      expect(triangle.name).toBe("right");
      expect(() => Triangle.fromSides(1, 2, 3)).toThrow(RangeError);
      expect(() => Triangle.fromSides(Infinity, 2, 3)).toThrow(TypeError);
    });

    test("fromBaseAndAngles accepts mixed units and rejects impossible angles", () => {
      const triangle = Triangle.fromBaseAndAngles(4, Angle.fromDegrees(45), Angle.fromGradians(50));
      expect(triangle.pC.x).toBeCloseTo(2);
      expect(triangle.pC.y).toBeCloseTo(2);
      expect(triangle.aA.toDegrees()).toBeCloseTo(45);
      expect(triangle.aB.toDegrees()).toBeCloseTo(45);
      expect(() => Triangle.fromBaseAndAngles(4, Angle.fromDegrees(90), Angle.fromDegrees(90))).toThrow(RangeError);
      expect(() => Triangle.fromBaseAndAngles(0, Angle.fromDegrees(45), Angle.fromDegrees(45))).toThrow(RangeError);
    });

    test("fromBaseAndHeight places the apex on either side of the directed base", () => {
      const a = new Point(2, 1);
      const b = new Point(2, 5);
      const left = Triangle.fromBaseAndHeight(a, b, 3);
      const right = Triangle.fromBaseAndHeight(a, b, 3, false);
      expect(left.pC.toArray()).toEqual([-1, 3]);
      expect(right.pC.toArray()).toEqual([5, 3]);
      expect(left.area()).toBe(6);
      expect(right.area()).toBe(6);
      expect(() => Triangle.fromBaseAndHeight(a, b, 0)).toThrow(RangeError);
      expect(() => Triangle.fromBaseAndHeight(a, a, 3)).toThrow(RangeError);
    });

    test("fromTwoPointsAndSide constructs an isosceles triangle and rejects a short side", () => {
      const a = new Point(0, 0);
      const b = new Point(6, 0);
      const triangle = Triangle.fromTwoPointsAndSide(a, b, 5, false);
      expect(triangle.pC.toArray()).toEqual([3, -4]);
      expect([triangle.a, triangle.b, triangle.c]).toEqual([5, 5, 6]);
      expect(() => Triangle.fromTwoPointsAndSide(a, b, 2)).toThrow(RangeError);
    });
  });

  describe("Spatial queries", () => {
    test("incircle is tangent to all three sides in either winding", () => {
      const a = new Point(0, 0);
      const b = new Point(3, 0);
      const c = new Point(0, 4);
      for (const triangle of [new Triangle(a, b, c), new Triangle(a, c, b)]) {
        const circle = triangle.incircle();
        expect(circle.center.x).toBeCloseTo(1);
        expect(circle.center.y).toBeCloseTo(1);
        expect(circle.radius).toBeCloseTo(1);
        expect(triangle.locatePoint(circle.center)).toBe("inside");
        for (const point of [new Point(1, 0), new Point(0, 1), new Point(1.8, 1.6)]) {
          expect(triangle.locatePoint(point)).toBe("boundary");
          expect(circle.locatePoint(point)).toBe("boundary");
        }
      }
    });

    test("circumcircle passes through the vertices at small scales and large offsets", () => {
      const origins = [new Point(0, 0), new Point(1e9, -1e9)];
      for (const origin of origins) {
        for (const scale of [1e-5, 1]) {
          const a = origin;
          const b = origin.add(new Point(4 * scale, 0));
          const c = origin.add(new Point(0, 4 * scale));
          const circle = new Triangle(a, b, c).circumcircle();
          expect(circle.center.x - origin.x).toBeCloseTo(2 * scale, 6);
          expect(circle.center.y - origin.y).toBeCloseTo(2 * scale, 6);
          expect(circle.radius / scale).toBeCloseTo(Math.sqrt(8), 2);
          for (const vertex of [a, b, c]) {
            expect(circle.locatePoint(vertex, 2e-7)).toBe("boundary");
          }
        }
      }
    });

    test("centroid is translation invariant relative to the vertices", () => {
      const offset = new Point(1e9, -1e9);
      const translated = new Triangle(
        offset,
        offset.add(new Point(6, 0)),
        offset.add(new Point(0, 9)),
      );
      expect(translated.centroid().toArray()).toEqual([1e9 + 2, -1e9 + 3]);
      expect(translated.locatePoint(translated.centroid())).toBe("inside");
    });

    test("locatePoint handles both windings, vertices and tolerance from either side", () => {
      const a = new Point(0, 0);
      const b = new Point(4, 0);
      const c = new Point(0, 4);
      for (const triangle of [new Triangle(a, b, c), new Triangle(a, c, b)]) {
        expect(triangle.locatePoint({x: 1, y: 1})).toBe("inside");
        expect(triangle.locatePoint({x: 2, y: 2}, 0)).toBe("boundary");
        expect(triangle.locatePoint(a, 0)).toBe("boundary");
        expect(triangle.locatePoint({x: 2, y: 0.01}, 0.02)).toBe("boundary");
        expect(triangle.locatePoint({x: 2, y: -0.01}, 0.02)).toBe("boundary");
        expect(triangle.containsPoint({x: 2, y: -0.01}, 0.02)).toBe(true);
        expect(triangle.containsPoint({x: 2, y: -0.01}, 0)).toBe(false);
        expect(triangle.locatePoint({x: 3, y: 3})).toBe("outside");
        expect(() => triangle.locatePoint(a, -1)).toThrow(RangeError);
      }
    });
  });
  describe("Triangle constructor", () => {
    test("constructor with parameters should store points", () => {
      expect(T0.pA.isEqual(PO)).toBe(true);
      expect(T0.pB.isEqual(P1)).toBe(true);
      expect(T0.name).toBe("T0");
      expect(T0 instanceof Triangle).toBe(true);
    });
    test("constructor with same points location should throw an Error", () => {
      expect(() => new Triangle(PO, PObis, P2)).toThrow(RangeError);
    });
    test("constructor with pA same points location as pC should throw an Error", () => {
      expect(() => new Triangle(PO, P2, PObis)).toThrow(RangeError);
    });
    test("constructor with pB same points location as pC should throw an Error", () => {
      expect(() => new Triangle(P1, PO, PObis)).toThrow(RangeError);
    });
    test("constructor with colinear pA,pB and Pc throw an Error", () => {
      expect(
        () => new Triangle(new Point(0, 0), new Point(1, 1), new Point(2, 2)),
      ).toThrow(RangeError);
    });
    test("constructor with invalid points should throw an Error", () => {
      expect(
        () =>
          new Triangle(
            {} as unknown as Point,
            {} as unknown as Point,
            {} as unknown as Point,
          ),
      ).toThrow(TypeError);
    });
  });
  describe("Triangle setters", () => {
    test("rejects collinear replacements without changing the triangle", () => {
      const triangle = new Triangle(new Point(0, 0), new Point(1, 0), new Point(0, 1));
      expect(() => { triangle.pA = new Point(2, -1); }).toThrow(RangeError);
      expect(() => { triangle.pB = new Point(0, 2); }).toThrow(RangeError);
      expect(() => { triangle.pC = new Point(2, 0); }).toThrow(RangeError);
      expect(triangle.area()).toBeCloseTo(0.5);
    });
    test("pA setter should store a point", () => {
      const P2 = new Point(2, 4, "P2");
      T0.pA = P2;
      expect(T0.pA.isEqual(P2)).toBe(true);
    });
    test("pA setter should throw an Error if same location as pB ", () => {
      expect(() => {
        T0.pA = new Point(1, 1);
      }).toThrow(RangeError);
    });
    test("pA setter should throw an Error if same location as pC ", () => {
      expect(() => {
        T0.pA = new Point(1, 0);
      }).toThrow(RangeError);
    });
    test("pA setter should throw an Error if not a Point ", () => {
      expect(() => {
        T0.pA = {} as unknown as Point;
      }).toThrow(TypeError);
    });
    test("pB setter should store a point", () => {
      const P3 = new Point(0, 0, "P3");
      T0.pB = P3;
      expect(T0.pB.isEqual(P3)).toBe(true);
    });
    test("pB setter should throw an Error if same location as pA ", () => {
      const T2 = new Triangle(PO, P1, P2, "T2");
      expect(() => {
        T2.pB = new Point(0, 0);
      }).toThrow(RangeError);
    });
    test("pB setter should throw an Error if same location as pC ", () => {
      const T2 = new Triangle(PO, P1, P2, "T2");
      expect(() => {
        T2.pB = new Point(1, 0);
      }).toThrow(RangeError);
    });
    test("pB setter should throw an Error if not a Point ", () => {
      expect(() => {
        T0.pB = {} as unknown as Point;
      }).toThrow(TypeError);
    });
    test("pC setter should throw an Error if same location as pA ", () => {
      const T2 = new Triangle(PO, P1, P2, "T2");
      expect(() => {
        T2.pC = new Point(0, 0);
      }).toThrow(RangeError);
    });
    test("pC setter should throw an Error if same location as pB ", () => {
      const T2 = new Triangle(PO, P1, P2, "T2");
      expect(() => {
        T2.pC = new Point(1, 1);
      }).toThrow(RangeError);
    });
    test("pC setter should throw an Error if not a Point ", () => {
      expect(() => {
        T0.pC = {} as unknown as Point;
      }).toThrow(TypeError);
    });
    test("name setter should store a string", () => {
      T0.name = "T1";
      expect(T0.name).toBe("T1");
    });
    test("name getter should store an empty string if undefined", () => {
      const T1 = new Triangle(PO, P1, P2);
      expect(T1.name).toBe("");
    });
    test("a getter should return the length of side a", () => {
      expect(triangleEquilateral.a).toBeCloseTo(2.0, 3);
    });
    test("b getter should return the length of side b", () => {
      expect(triangleEquilateral.b).toBeCloseTo(2.0, 3);
    });
    test("c getter should return the length of side c", () => {
      expect(triangleEquilateral.c).toBeCloseTo(2.0, 3);
    });
    test("aA getter should return the correct angle A", () => {
      expect(triangleEquilateral.aA.toDegrees()).toBeCloseTo(60, 3);
    });
    test("aB getter should return the correct angle B", () => {
      expect(triangleEquilateral.aB.toDegrees()).toBeCloseTo(60, 3);
    });
    test("aC getter should return the correct angle C in radians", () => {
      expect(triangleEquilateral.aC.toDegrees()).toBeCloseTo(60, 3);
    });
  });
  describe("Triangle.fromTriangle(otherTriangle)", () => {
    const T0 = new Triangle(PO, P1, P2, "T0");
    const T2 = Triangle.fromTriangle(T0);
    test("should throw an Error when parameter is not a valid Triangle", () => {
      expect(
        Triangle.fromTriangle.bind(undefined, [] as unknown as Triangle),
      ).toThrow(TypeError);
    });
    test("should have identical pA, pB and pC points", () => {
      expect(T2.pA.isSameLocation(T0.pA)).toBe(true);
      expect(T2.pB.isSameLocation(T0.pB)).toBe(true);
      expect(T2.pC.isSameLocation(T0.pC)).toBe(true);
    });
    test("should copy Points by value in the new Triangle", () => {
      T2.pA = new Point(10.0, 1.0);
      expect(T2.pA.x).toBe(10.0);
      expect(T2.pA.y).toBe(1.0);
      expect(T2.pA.isEqual(T0.pA)).toBe(false);
      expect(T0.pA.x).toBe(0);
      expect(T0.pA.y).toBe(0);
      expect(PO.x).toBe(0);
      expect(PO.y).toBe(0);
    });
  });
  describe("Triangle.fromArray", () => {
    const T0 = Triangle.fromArray([
      [0, 0],
      [1, 1],
      [1, 0],
    ]);
    test("should create a Triangle from an array", () => {
      expect(T0.pA.x).toBe(0);
      expect(T0.pA.y).toBe(0);
      expect(T0.pB.x).toBe(1);
      expect(T0.pB.y).toBe(1);
      expect(T0.name).toBe("");
    });
    test("should throw an Error if array is not valid", () => {
      expect(
        //prettier-ignore
        Triangle.fromArray.bind(undefined, [0, 0, 1, 1] as unknown as coordinatesTriangleArray),
      ).toThrow(TypeError);
    });
  });
  describe("Triangle.fromJSON", () => {
    const T0 = Triangle.fromJSON(
      '{ "pA": {"x":0, "y":0}, "pB": {"x":1, "y":1}, "pC": {"x":1, "y":0}, "name": "T0" }',
    );
    test("should create a Triangle from a JSON object", () => {
      expect(T0.pA.x).toBe(0);
      expect(T0.pA.y).toBe(0);
      expect(T0.pB.x).toBe(1);
      expect(T0.pB.y).toBe(1);
      expect(T0.name).toBe("T0");
    });
    test("should throw an Error if JSON object is not valid", () => {
      expect(
        Triangle.fromJSON.bind(undefined, "{ pA-it-up: [0, 0], pB: [1, 1] }"),
      ).toThrow(TypeError);
    });
  });
  describe("Triangle.toJSON", () => {
    const T0 = new Triangle(PO, P1, P2, "T0");
    const json = T0.toJSON();
    test("should create a JSON object from a Triangle", () => {
      expect(json).toContain('"pA":{"x":0,"y":0,"name":"PO"}');
      expect(json).toContain('"pB":{"x":1,"y":1,"name":"P1"}');
      expect(json).toContain('"name":"T0"}');
    });
  });
  describe("Triangle.toString", () => {
    const T0 = new Triangle(PO, P1, P2, "T0");
    test("should create a string from a Triangle", () => {
      expect(T0.toString()).toBe("T0:((0,0),(1,1))");
    });
    test("should create a correct string from a Triangle with delimiter", () => {
      expect(T0.toString(";", false)).toBe("T0:0;0;1;1");
    });
  });
  describe("Triangle.clone", () => {
    const T0 = new Triangle(PO, P1, P2, "T0");
    const T1 = T0.clone();
    test("should create a new Triangle that is a copy of itself", () => {
      expect(T1.equal(T0)).toBe(true);
    });
    test("should have different references", () => {
      expect(T1 === T0).toBe(false);
    });
    test("should have different references for points", () => {
      expect(T1.pA === T0.pA).toBe(false);
      expect(T1.pB === T0.pB).toBe(false);
      expect(T1.pC === T0.pC).toBe(false);
    });
  });
  describe("Triangle.sameLocation", () => {
    const T0 = new Triangle(PO, P1, P2, "T0");
    const T1 = new Triangle(new Point(0, 0), P1, P2, "T1");
    const T2 = new Triangle(PO, new Point(3, 5), P2, "T2");
    test("should return true if same location", () => {
      expect(T0.sameLocation(T1)).toBe(true);
    });
    test("should return false if different location", () => {
      expect(T0.sameLocation(T2)).toBe(false);
    });
    test("should throw an Error if parameter is not a Triangle", () => {
      expect(
        T0.sameLocation.bind(undefined, {} as unknown as Triangle),
      ).toThrow(TypeError);
    });
  });
  describe("Triangle.equal", () => {
    const T0 = new Triangle(PO, P1, P2, "T0");
    const T1 = new Triangle(new Point(0, 0), P1, P2, "T0");
    const T2 = new Triangle(PO, new Point(4, 6), P2, "T2");
    const T3 = new Triangle(PO, P1, P2, "T3");
    test("should return true if same location", () => {
      expect(T0.equal(T1)).toBe(true);
    });
    test("should return false if different location", () => {
      expect(T0.equal(T2)).toBe(false);
    });
    test("should return false if different name", () => {
      expect(T0.equal(T3)).toBe(false);
    });
    test("should throw an Error if parameter is not a Triangle", () => {
      expect(T0.equal.bind(undefined, {} as unknown as Triangle)).toThrow(
        TypeError,
      );
    });
  });
  describe("Triangle.rename", () => {
    const T0 = new Triangle(PO, P1, P2, "T0");
    T0.rename("T1");
    test("should rename the Triangle", () => {
      expect(T0.name).toBe("T1");
    });
  });
  describe("Triangle.area", () => {
    const T0 = new Triangle(PO, P1, P2, "T0");
    test("should return the area of the triangle", () => {
      expect(T0.area()).toBe(0.5);
    });
    const PA = new Point(1, -2, "PA");
    const PB = new Point(-3, 4, "PB");
    const PC = new Point(2, 3, "PC");
    const T1 = new Triangle(PA, PB, PC, "T1");
    test("should return the correct area of the triangle", () => {
      expect(T1.area()).toBe(13);
    });
    const T3 = Triangle.fromArray([
      [3, 4],
      [4, 7],
      [6, -3],
    ]);
    test("should return the correct area of the triangle", () => {
      expect(T3.area()).toBe(8);
    });
  });
  describe("Triangle.perimeter", () => {
    const T0 = new Triangle(PO, P1, P2, "T0");
    test("should return the perimeter of the triangle", () => {
      expect(T0.perimeter()).toBeCloseTo(3.414, 3);
    });
    const PA = new Point(1, -2, "PA");
    const PB = new Point(-3, 4, "PB");
    const PC = new Point(2, 3, "PC");
    const T1 = new Triangle(PA, PB, PC, "T1");
    test("should return the correct perimeter of the triangle", () => {
      expect(T1.perimeter()).toBeCloseTo(17.409, 3);
    });
    const T3 = Triangle.fromArray([
      [3, 4],
      [4, 7],
      [6, -3],
    ]);
    test("should return the correct perimeter of the triangle", () => {
      expect(T3.perimeter()).toBeCloseTo(20.976, 3);
    });
  });
  describe("Triangle.isEquilateral", () => {
    const T0 = new Triangle(PO, P1, P2, "T0");
    test("should return false if not an equilateral triangle", () => {
      expect(T0.isEquilateral()).toBe(false);
    });
    const PA = new Point(1, -2, "PA");
    const PB = new Point(-3, 4, "PB");
    const PC = new Point(2, 3, "PC");
    const T1 = new Triangle(PA, PB, PC, "T1");
    test("should return false if not an equilateral triangle", () => {
      expect(T1.isEquilateral()).toBe(false);
    });
    test("should return true if an equilateral triangle", () => {
      expect(triangleEquilateral.isEquilateral()).toBe(true);
    });
  });
  describe("Triangle.isValidTriangleSides", () => {
    test("should return true if valid sides", () => {
      expect(Triangle.isValidTriangleSides(3, 4, 5)).toBe(true);
      expect(Triangle.isValidTriangleSides(2, 2, 2)).toBe(true);
    });
    test("should return false if invalid sides", () => {
      expect(Triangle.isValidTriangleSides(1, 2, 3)).toBe(false);
    });
  });
});
