import Point, {
  assertIsPoint,
  assertIsIPoint,
  type coordinate2dArray,
  type iPoint,
  type ReadonlyPoint,
} from "./Point.ts";
import Converters from "./Converters.ts";
import { DISTANCE_TOLERANCE, EPSILON, Guard, type PointLocation } from "./Geometry.ts";
import Angle from "./Angle.ts";
import type { GeometryDriver, Extent } from "./Driver.ts";
import type { RenderDriver, RenderOptions } from "./RenderDriver.ts";
import Line from "./Line.ts";
import Circle from "./Circle.ts";
import { locatePointInRing } from "./Polygon.ts";

/**
 * TriangleInterface is an interface for a Triangle object
 * @interface TriangleInterface
 * @property {iPoint} pA first Point of the triangle
 * @property {iPoint} pB second Point of the triangle
 * @property {iPoint} pC third Point of the triangle
 * @property {string} name optional name of this triangle
 */
export interface TriangleInterface {
  pA: iPoint;
  pB: iPoint;
  pC: iPoint;
  name?: string;
}

export type ReadonlyTriangle = Omit<Triangle, "pA" | "pB" | "pC" | "name" | "rename"> & {
  readonly pA: ReadonlyPoint;
  readonly pB: ReadonlyPoint;
  readonly pC: ReadonlyPoint;
  readonly name: string;
};

/**
 * coordinatesTriangleArray is an array of 3 points with 2d coordinates
 */
export type coordinatesTriangleArray = [
  coordinate2dArray,
  coordinate2dArray,
  coordinate2dArray,
];

export function assertIsTriangle(val: any, msg: string = ""): asserts val is Triangle {
  Guard.throwIf(!(val instanceof Triangle), `${msg} expected a Triangle instance.`);
}


/**
 * Class representing  a triangle in 2 dimension cartesian space
 * @class Triangle
 * @implements {TriangleInterface}
 * @property {Point} pA first Point of the triangle
 * @property {Point} pB second Point of the triangle
 * @property {Point} pC third Point of the triangle
 * @property {string} name optional name of this triangle
 * @property {a} returns the length of side a opposite the angle A and pA of the triangle
 * @property {b} returns the length of side b opposite the angle B and pB of the triangle
 * @property {c} returns the length of side c opposite the angle C and pC of the triangle
 * @property {Angle} aA angle A at pA opposite of the side a of the triangle
 * @property {Angle} aB angle B at pB opposite of the side b of the triangle
 * @property {Angle} aC angle C at pC opposite of the side c of the triangle
 * @example const T0 = new Triangle(new Point(0,0,'P0'), new Point(1,1,'P1'), new Point(1,0,'P2'), "T0");
 */
export default class Triangle implements GeometryDriver {
  private _pA: Point = Point.fromArray([1, 0]); // default pA point
  private _pB: Point = Point.fromArray([0, 1]); // default pB point
  private _pC: Point = Point.fromArray([-1, 0]); // default pC point
  private _name: string | undefined = undefined;

  private static pickThirdPointFromBaseAndHeight(
    pA: Point,
    pB: Point,
    height: number,
    toTheLeft: boolean,
    name?: string,
  ): Point {
    const base = new Line(pA, pB);
    const mid = pA.midPoint(pB);
    const h = base.normalizedDirection;
    const perp = new Point(-h.y, h.x);
    const signed = toTheLeft ? 1 : -1;
    return mid.add(perp.multiply(height * signed)).rename(name ?? "");
  }

  /**
   * get pA returns the first Point of the triangle
   * @returns {ReadonlyPoint} the first Point of the triangle
   */
  get pA(): ReadonlyPoint {
    return this._pA.clone();
  }

  /**
   * set pA allows to change the first Point of the triangle
   * @param {Readonly<iPoint>} input is the new first Point of the triangle
   */
  set pA(input: Readonly<iPoint>) {
    assertIsIPoint(input, "Triangle pA");
    if (this._pB.isSameLocation(input)) {
      throw new RangeError(
        `pA should be at different location from pB`,
      );
    }
    if (this._pC.isSameLocation(input)) {
      throw new RangeError(
        `pA should be at different location from pC`,
      );
    }
    const point = new Point(input.x, input.y, input.name);
    Triangle.assertNonCollinear(point, this._pB, this._pC);
    this._pA = point;
  }

  /**
   * get pB returns the second Point of the triangle
   * @returns {ReadonlyPoint} the second Point of the triangle
   */
  get pB(): ReadonlyPoint {
    return this._pB.clone();
  }

  /**
   * set pB allows to change the second Point of the triangle
   * @param {Readonly<iPoint>} input is the new second Point of the triangle
   */
  set pB(input: Readonly<iPoint>) {
    assertIsIPoint(input, "Triangle pB");
    if (this._pA.isSameLocation(input)) {
      throw new RangeError(
        `pB should be at different location from pA`,
      );
    }
    if (this._pC.isSameLocation(input)) {
      throw new RangeError(
        `pB should be at different location from pC`,
      );
    }
    const point = new Point(input.x, input.y, input.name);
    Triangle.assertNonCollinear(this._pA, point, this._pC);
    this._pB = point;
  }

  /**
   * get pC returns the third Point of the triangle
   * @returns {ReadonlyPoint} the third Point of the triangle
   */
  get pC(): ReadonlyPoint {
    return this._pC.clone();
  }

  /**
   * set pC allows to change the third Point of the triangle
   * @param {Readonly<iPoint>} input is the new third Point of the triangle
   */
  set pC(input: Readonly<iPoint>) {
    assertIsIPoint(input, "Triangle pC");
    if (this._pA.isSameLocation(input)) {
      throw new RangeError(
        `pC should be at different location from pA`,
      );
    }
    if (this._pB.isSameLocation(input)) {
      throw new RangeError(
        `pC should be at different location from pB`,
      );
    }
    const point = new Point(input.x, input.y, input.name);
    Triangle.assertNonCollinear(this._pA, this._pB, point);
    this._pC = point;
  }

  /**
   * name returns the name attribute of the triangle
   * @returns {string} the name of the triangle
   */
  get name(): string {
    if (this._name === undefined) {
      return "";
    }
    return this._name;
  }

  /**
   * set name allows to change the name attribute of the triangle
   * @param value is the new name of the triangle
   */
  set name(value: string) {
    this._name = value;
  }

  /**
   * a returns the length of side a opposite the angle A and pA of the triangle
   * @returns {number} the length of side a opposite the angle A and pA of the triangle
   */
  get a(): number {
    return this._pB.distanceTo(this._pC);
  }

  /**
   * b returns the length of side b opposite the angle B and pB of the triangle
   * @returns {number} the length of side b opposite the angle B and pB of the triangle
   */
  get b(): number {
    return this._pA.distanceTo(this._pC);
  }

  /**
   * c returns the length of side c opposite the angle C and pC of the triangle
   * @returns {number} the length of side c opposite the angle C and pC of the triangle
   */
  get c(): number {
    return this._pA.distanceTo(this._pB);
  }

  /**
   * aA returns the angle A at pA opposite of the side a of the triangle
   * @returns {Angle} the angle A at pA opposite of the side a of the triangle
   */
  get aA(): Angle {
    return new Angle(
      Math.acos(
        (this.b ** 2 + this.c ** 2 - this.a ** 2) / (2 * this.b * this.c),
      ),
      "radians",
    );
  }

  /**
   * aB returns the angle B at pB opposite of the side b of the triangle
   * @returns {Angle} the angle B at pB opposite of the side b of the triangle
   */
  get aB(): Angle {
    return new Angle(
      Math.acos(
        (this.a ** 2 + this.c ** 2 - this.b ** 2) / (2 * this.a * this.c),
      ),
      "radians",
    );
  }

  /**
   * aC returns the angle C at pC opposite of the side c of the triangle
   * @returns {Angle} the angle C at pC opposite of the side c of the triangle
   */
  get aC(): Angle {
    return new Angle(
      Math.acos(
        (this.a ** 2 + this.b ** 2 - this.c ** 2) / (2 * this.a * this.b),
      ),
      "radians",
    );
  }

  private static assertNonCollinear(pA: Point, pB: Point, pC: Point): void {
    if (Point.isCollinear(pA, pB, pC)) {
      throw new RangeError(
        `pA:'${pA.dump()}', pB:'${pB.dump()}' and pC:'${pC.dump()}' should not be collinear`,
      );
    }
  }

  /**
   * Creates a triangle
   * @param {Point} pA first Point of the triangle
   * @param {Point} pB second Point of the triangle
   * @param {Point} pC third Point of the triangle
   * @param {string | undefined} name optional name of this triangle
   */
  constructor(pA: Point, pB: Point, pC: Point, name?: string) {
    assertIsPoint(pA, "Triangle pA");
    assertIsPoint(pB, "Triangle pB");
    assertIsPoint(pC, "Triangle pC");

    if (pA.isSameLocation(pB)) {
      throw new RangeError(
        `pA:'${pA.dump()}' should be at different location from pB:'${pB.dump()}'`,
      );
    }
    if (pA.isSameLocation(pC)) {
      throw new RangeError(
        `pA:'${pA.dump()}' should be at different location from pC:'${pC.dump()}'`,
      );
    }
    if (pB.isSameLocation(pC)) {
      throw new RangeError(
        `pB:'${pB.dump()}' should be at different location from pC:'${pC.dump()}'`,
      );
    }
    Triangle.assertNonCollinear(pA, pB, pC);
    this._pA = pA.clone();
    this._pB = pB.clone(); // make a copy of the Point object
    this._pC = pC.clone(); // make a copy of the Point object
    if (name !== undefined) this.name = name;
  }

  /**
   * fromTriangle returns a new Triangle that is a copy (clone) of the other passed has parameter
   * @param {Triangle} other is the Triangle you want to copy
   * @returns {Triangle} a new Triangle located at the same cartesian coordinates as other
   */
  static fromTriangle(other: Triangle): Triangle {
    assertIsTriangle(other, "Triangle fromTriangle other");
    return new Triangle(
      other._pA,
      other._pB,
      other._pC,
      other._name,
    );
  }

  /**
   * fromArray returns a new Triangle constructed with
   * @param {coordinatesTriangleArray} coordinatesTriangle is an array of 2 points with 2d coordinates: [[number, number], [number, number]]
   * @returns {Triangle} a new Triangle at given coordinates pA:[x0,y0] and pB:[x1,y1]
   */
  static fromArray(coordinatesTriangle: coordinatesTriangleArray): Triangle {
    if (
      typeof coordinatesTriangle !== "undefined" &&
      coordinatesTriangle as unknown instanceof Array &&
      coordinatesTriangle.length === 3 &&
      typeof coordinatesTriangle[0][0] === "number"
    ) {
      return new Triangle(
        Point.fromArray(coordinatesTriangle[0]),
        Point.fromArray(coordinatesTriangle[1]),
        Point.fromArray(coordinatesTriangle[2]),
      );
    } else {
      throw new TypeError(
        "fromArray needs parameter coordinates to be an array of 2 points with 2d coordinates : [[number, number], [number, number]]",
      );
    }
  }

  /**
   * fromObject returns a new Triangle constructed with
   * @param {TriangleInterface} data is an object with pA, pB and pC as properties
   * @returns {Triangle} a new Triangle at given coordinates pA:[x0,y0] and pB:[x1,y1]
   */
  static fromObject(data: Record<string, unknown>): Triangle {
    const tempTriangle: TriangleInterface = Converters.convertToTriangle(data);
    return new Triangle(
      new Point(tempTriangle.pA.x, tempTriangle.pA.y, tempTriangle.pA.name),
      new Point(tempTriangle.pB.x, tempTriangle.pB.y, tempTriangle.pB.name),
      new Point(tempTriangle.pC.x, tempTriangle.pC.y, tempTriangle.pC.name),
      tempTriangle.name,
    );
  }

  /**
   * fromJSON returns a new Triangle constructed with
   * @param {string} json is a string representing this object with pA, pB and pC as properties in json format
   * @returns {Triangle} a new Triangle at given coordinates pA:[x0,y0] and pB:[x1,y1]
   */
  static fromJSON(json: string): Triangle {
    try {
      const tmpObject = JSON.parse(json);
      return Triangle.fromObject(tmpObject);
    } catch (e) {
      throw new TypeError(
        `Triangle:fromJSON got ${e}, needs a valid JSON string as parameter :${json}`,
      );
    }
  }

  /**
   * fromSides builds a triangle where pA is in origin (0,0) and pB at (c,0)
   * pC is at the upper intersection of the circle of radius b centered at pA
   * and the circle of radius a centered at pB.
   * @param {number} a is the side of the triangle opposite of pA
   * @param {number} b is the side of the triangle opposite of pB
   * @param {number} c is the side of the triangle opposite of pC
   * @param {string} name is the optional name of the triangle
   * @throws TypeError if a,b, or c are not finite numbers
   * @throws RangeError if a,b, and c are not valid triangle sides
   * @returns {Triangle} a new Triangle at coordinates pA:[0,0] and pB:[c,0] and pC calculated
   */
  static fromSides(a: number, b: number, c: number, name?: string): Triangle {
    if (!Number.isFinite(a) || !Number.isFinite(b) || !Number.isFinite(c)) {
      throw new TypeError("Triangle.fromSides expects finite numbers");
    }
    if (!Triangle.isValidTriangleSides(a, b, c)) {
      throw new RangeError("Invalid triangle side lengths");
    }

    const pA = new Point(0, 0);
    const pB = new Point(c, 0);
    const x = (b * b + c * c - a * a) / (2 * c);
    const y2 = b * b - x * x;
    if (y2 < -EPSILON) {
      throw new RangeError("No real triangle for these sides");
    }
    const pC = new Point(x, Math.sqrt(Math.max(0, y2)));
    return new Triangle(pA, pB, pC, name);
  }

  /**
   * Creates a triangle given the base length and two angles.
   *
   * @param base - The length of the base of the triangle. Must be positive.
   * @param angleA - The angle at pA, in any supported Angle unit.
   * @param angleB - The angle at pB, in any supported Angle unit.
   * @param name - Optional name for the triangle.
   * @returns A new Triangle instance.
   * @throws {RangeError} If the base is not positive or if the angles do not form a valid triangle.
   */
  static fromBaseAndAngles(
    base: number,
    angleA: Angle,
    angleB: Angle,
    name?: string,
  ): Triangle {
    if (!Number.isFinite(base) || base <= 0) {
      throw new RangeError("Base must be positive");
    }
    const A = angleA.toRadians();
    const B = angleB.toRadians();
    const C = Math.PI - A - B;
    if (C <= EPSILON) {
      throw new RangeError("Angles do not form a valid triangle");
    }

    const c = base;
    const a = c * Math.sin(A) / Math.sin(C);
    const b = c * Math.sin(B) / Math.sin(C);
    return Triangle.fromSides(a, b, c, name);
  }

  static fromBaseAndHeight(
    pA: Point,
    pB: Point,
    height: number,
    toTheLeft: boolean = true,
    name?: string,
  ): Triangle {
    if (!Number.isFinite(height) || height <= 0) {
      throw new RangeError("Height must be positive");
    }
    if (pA.isSameLocation(pB)) {
      throw new RangeError("Base points must be distinct");
    }

    const base = new Line(pA, pB);
    const mid = pA.midPoint(pB);
    const dir = base.normalizedDirection;
    const perp = new Point(-dir.y, dir.x);
    const sign = toTheLeft ? 1 : -1;
    const pC = mid.add(perp.multiply(height * sign));
    return new Triangle(pA, pB, pC, name);
  }

  static fromTwoPointsAndSide(
    pA: Point,
    pB: Point,
    sideAC: number,
    toTheLeft: boolean = true,
    name?: string,
  ): Triangle {
    if (!Number.isFinite(sideAC) || sideAC <= 0) {
      throw new RangeError("sideAC must be positive");
    }
    if (pA.isSameLocation(pB)) {
      throw new RangeError("Base points must be distinct");
    }

    const base = new Line(pA, pB);
    const dir = base.normalizedDirection;
    const perp = new Point(-dir.y, dir.x);
    const d = pA.distanceTo(pB);
    const x = (d * d + sideAC * sideAC - sideAC * sideAC) / (2 * d);
    const heightSq = sideAC * sideAC - x * x;
    if (heightSq < -EPSILON) {
      throw new RangeError("Impossible geometry for the given constraints");
    }

    const mid = pA.add(dir.multiply(x));
    const sign = toTheLeft ? 1 : -1;
    const pC = mid.add(perp.multiply(Math.sqrt(Math.max(0, heightSq)) * sign));
    return new Triangle(pA, pB, pC, name);
  }

  /**
   * isValidTriangleSides returns true if the given sides of the triangle are valid
   * @param {number} a length of side a opposite the angle A and pA of the triangle
   * @param {number} b length of side b opposite the angle B and pB of the triangle
   * @param {number} c length of side c opposite the angle C and pC of the triangle
   * @returns {boolean} true if the sides of the triangle are valid
   */
  static isValidTriangleSides(a: number, b: number, c: number): boolean {
    return a + b > c && a + c > b && b + c > a;
  }

  /**
   * clone  returns a new Triangle that is a copy of itself
   * @returns {Triangle} a new Triangle located at the same cartesian coordinates as this Triangle
   */
  clone(): Triangle {
    return Triangle.fromTriangle(this);
  }

  /**
   * toString returns a string representing the triangle
   * @returns {string} a string representing the triangle
   */
  toString(
    separator: string = ",",
    surroundingParenthesis: boolean = true,
    precision: number = 2,
    withName: boolean = true,
  ): string {
    const tmpRes = `${this._pA.toString(separator, surroundingParenthesis, precision)}${separator}${this._pB.toString(separator, surroundingParenthesis, precision)}`;
    if (surroundingParenthesis) {
      return withName ? `${this.name}:(${tmpRes})` : `(${tmpRes})`;
    } else {
      return withName ? `${this.name}:${tmpRes}` : `${tmpRes}`;
    }
  }

  /** Returns a plain object suitable for JSON.stringify(). */
  toObject(): TriangleInterface {
    return {
      pA: this._pA.toObject(),
      pB: this._pB.toObject(),
      pC: this._pC.toObject(),
      name: this.name,
    };
  }

  /** Returns JSON text accepted by Triangle.fromJSON(). */
  toJSON(): string {
    return JSON.stringify(this.toObject());
  }

  /**
   * sameLocation allows to compare if this Triangle is at the same location as other
   * @param {Triangle} other
   * @returns {boolean} true if the 2 triangles are at the same location
   */
  sameLocation(other: Triangle): boolean {
    assertIsTriangle(other, "Triangle sameLocation other");
    return (
      this._pA.isSameLocation(other._pA) &&
      this._pB.isSameLocation(other._pB) &&
      this._pC.isSameLocation(other._pC)
    );
  }

  /**
   * equal allows to compare equality with other, they should have the same values for pA,pB and pC
   * @param {Triangle} other
   * @returns {boolean}
   */
  equal(other: Triangle): boolean {
    assertIsTriangle(other, "Triangle equal other");
    return (
      this.sameLocation(other) && this.name === other.name
    );
  }

  /**
   * rename allows to change the name attribute of the triangle
   * @param {string} newName is the new name of the triangle
   * @returns {Point} return this instance of the object (to allow function chaining)
   */
  rename(newName: string): this {
    this.name = newName;
    return this;
  }

  /** determinant returns the determinant of the triangle
   * @returns {number} the determinant of the triangle
   */
  determinant(): number {
    return Point.determinant(this._pA, this._pB, this._pC);
  }

  /**
   * area returns the area of the triangle
   * derived from the shoelace formula : https://en.wikipedia.org/wiki/Shoelace_formula
   * @returns {number} the area of the triangle
   */
  area(): number {
    return Math.abs(this.determinant() / 2);
  }

  /** Returns the area centroid, the arithmetic mean of the three vertices. */
  centroid(): Point {
    const a = this._pA;
    const b = this._pB;
    const c = this._pC;
    // Form the mean relative to pA to keep the calculation local.
    return new Point(
      a.x + ((b.x - a.x) / 3 + (c.x - a.x) / 3),
      a.y + ((b.y - a.y) / 3 + (c.y - a.y) / 3),
    );
  }

  /** Returns the circle inside the triangle tangent to all three sides. */
  incircle(): Circle {
    const a = this.a;
    const b = this.b;
    const c = this.c;
    const scale = Math.max(a, b, c);
    const perimeter = a / scale + b / scale + c / scale;
    const ab = this._pB.subtract(this._pA);
    const ac = this._pC.subtract(this._pA);

    // The incenter is the mean of the vertices weighted by opposite side lengths.
    const weightB = (b / scale) / perimeter;
    const weightC = (c / scale) / perimeter;
    const center = new Point(
      this._pA.x + (weightB * ab.x + weightC * ac.x),
      this._pA.y + (weightB * ab.y + weightC * ac.y),
    );
    // The inradius is twice the area divided by the perimeter.
    const cross = (ab.x / scale) * (ac.y / scale) - (ab.y / scale) * (ac.x / scale);
    return new Circle(center, Math.abs(cross / perimeter) * scale);
  }

  /** Returns the unique circle through all three vertices. */
  circumcircle(): Circle {
    return Circle.from3Points(this._pA, this._pB, this._pC);
  }

  /** Classifies the point relative to the triangle, using a distance tolerance at its boundary. */
  locatePoint(point: Readonly<iPoint>, tolerance = DISTANCE_TOLERANCE): PointLocation {
    return locatePointInRing(point, [this._pA, this._pB, this._pC], tolerance);
  }

  /** Returns true for points inside the triangle or on its boundary. */
  containsPoint(point: Readonly<iPoint>, tolerance = DISTANCE_TOLERANCE): boolean {
    return this.locatePoint(point, tolerance) !== "outside";
  }

  /**
   * perimeter returns the perimeter of the triangle
   * @returns {number} the perimeter of the triangle
   */
  perimeter(): number {
    return this.a + this.b + this.c;
  }

  /**
   * isEquilateral returns true if the triangle is equilateral
   */
  isEquilateral(): boolean {
    return (
      Math.abs(this.a - this.b) <= EPSILON &&
      Math.abs(this.b - this.c) <= EPSILON &&
      Math.abs(this.c - this.a) <= EPSILON
    );
  }

  // ── GeometryDriver implementation ──────────────────────────────

  /**
   * Returns the area of the triangle (delegates to area()).
   */
  getArea(): number {
    return this.area();
  }

  /**
   * Returns the perimeter of the triangle (delegates to perimeter()).
   */
  getPerimeter(): number {
    return this.perimeter();
  }

  /**
   * Returns the axis-aligned bounding box of the triangle.
   */
  getExtent(): Extent {
    return [
      Math.min(this._pA.x, this._pB.x, this._pC.x),
      Math.min(this._pA.y, this._pB.y, this._pC.y),
      Math.max(this._pA.x, this._pB.x, this._pC.x),
      Math.max(this._pA.y, this._pB.y, this._pC.y),
    ];
  }

  /**
   * Visitor double-dispatch: delegates to renderer.renderTriangle.
   */
  accept<T = string>(renderer: RenderDriver<T>, options: RenderOptions, invertY: boolean): T {
    return renderer.renderTriangle(this, options, invertY);
  }
}
