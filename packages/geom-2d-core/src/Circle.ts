import Point, {
    assertIsPoint,
    assertIsIPoint,
    type coordinate2dArray,
    type iPoint,
    type ReadonlyPoint
} from "./Point.ts";
import type {GeometryDriver, Extent} from "./Driver.ts";
import type {RenderDriver, RenderOptions} from "./RenderDriver.ts";
import Converters from "./Converters.ts";
import {ANGULAR_TOLERANCE, DISTANCE_TOLERANCE, EPSILON, Guard, assertDistanceTolerance, roundNumber, type PointLocation} from "./Geometry.ts";
import type Angle from "./Angle.ts";
import {assertIsLine, type default as Line} from "./Line.ts";

export type CircleLineIntersection =
    | {kind: "none"}
    | {kind: "point"; point: Point}
    | {kind: "two-points"; points: [Point, Point]};

export type CircleIntersection = CircleLineIntersection | {kind: "coincident"};

// Allow accumulated rounding from the default eight decimal places in toWKT().
const DEFAULT_WKT_TOLERANCE = 2e-8;

export interface CircleInterface {
    center: iPoint;
    radius: number;
    name?: string;
}

export type ReadonlyCircle = Omit<Circle, 'center' | 'radius' | 'name' | 'translate' | 'rotate' | 'rotateAround'> & {
    readonly center: ReadonlyPoint;
    readonly radius: number;
    readonly name: string;
};

export function assertIsCircle(val: any, msg: string = ""): asserts val is Circle {
    Guard.throwIf(!(val instanceof Circle), `${msg} expected a Circle instance.`);
}

/**
 * Class representing a circle in 2 dimension cartesian space
 */
export default class Circle implements GeometryDriver {
    private _center: Point = Point.fromArray([0, 0]); // default center point
    private _radius: number = 1.0; // default radius
    private _name: string = "";

    get center(): ReadonlyPoint {
        return this._center.clone();
    }

    set center(input: Readonly<iPoint>) {
        assertIsIPoint(input, "Circle center")
        this._center = new Point(input.x, input.y, input.name);
    }

    get radius(): number {
        return this._radius;
    }

    set radius(input: number) {
        if (!Number.isFinite(input) || input <= 0) {
            throw new RangeError("radius should be a finite positive number");
        }
        this._radius = input;
    }

    get name(): string {
        return this._name;
    }

    set name(input: string) {
        let value = input;
        if (typeof value as unknown === "string") {
            this._name = value;
        } else {
            throw new TypeError("name should be a string");
        }
    }

    get diameter(): number {
        return this.radius * 2;
    }

    get area(): number {
        return Math.PI * this.radius * this.radius;
    }

    /**
     * Circle constructor
     * @param {Point} center Point of the circle
     * @param {number} radius radius of the circle
     * @param {string | undefined} name optional name of this circle
     */
    constructor(center: Point, radius: number, name?: string) {
        this._center = center.clone();
        this.radius = radius;
        if (name !== undefined) {
            this.name = name;
        }
    }

    // ──────────────────────────────────────────────────────────────────────────────
    // Static Factories
    // ──────────────────────────────────────────────────────────────────────────────

    /**
     * fromCircle returns a new Circle that is a copy (clone) of the other passed has parameter
     * @param {Circle} other is the Circle you want to copy
     * @returns {Circle} a new Circle located at the same cartesian coordinates as other
     */
    static fromCircle(other: Circle): Circle {
        assertIsCircle(other, "fromCircle other")
        return new Circle(other.center.clone(), other.radius, other.name);
    }

    /**
     * Creates a circle from an array of 3 numbers
     * @param {number[]} inputArray array of 3 numbers [x,y,radius]
     * @param {string | undefined} name optional name of this circle
     */
    static fromArray(inputArray: [number, number, number], name?: string): Circle {
        if (inputArray === undefined) {
            throw new TypeError(
                "Circle should be created from an array of 3 numbers",
            );
        }
        if (inputArray.length === 3) {
            return new Circle(
                Point.fromArray(inputArray.slice(0, 2) as unknown as coordinate2dArray),
                inputArray[2],
                name,
            );
        } else {
            throw new RangeError(
                "Circle should be created from an array of 3 numbers",
            );
        }
    }

    static fromObject(data: Record<string, unknown>): Circle {
        if (data === undefined || data === null) {
            throw new TypeError("cannot create a Circle from nothing");
        }
        const tempCircle: CircleInterface = Converters.convertToCircle(data);
        return new Circle(
            new Point(tempCircle.center.x, tempCircle.center.y, tempCircle.center.name),
            tempCircle.radius,
            tempCircle.name,
        );
    }

    static fromJSON(json: string): Circle {
        try {
            const tmpObject = JSON.parse(json);
            return Circle.fromObject(tmpObject);
        } catch (e) {
            throw new TypeError(
                `Circle:fromJSON got ${e}, needs a valid JSON string as parameter :${json}`,
            );
        }
    }

    /**
     * Creates a circle from its center and one point lying on the circle.
     * @param {Point} center center of the circle
     * @param {Point} pointOnCircle any point on the circumference
     * @param {string | undefined} name optional name of this circle
     * @returns {Circle}
     */
    static fromCenterAndPoint(center: Point, pointOnCircle: Point, name?: string): Circle {
        assertIsPoint(center, "Circle fromCenterAndPoint center");
        assertIsPoint(pointOnCircle, "Circle fromCenterAndPoint pointOnCircle");

        const dx = pointOnCircle.x - center.x;
        const dy = pointOnCircle.y - center.y;
        const radius = Math.sqrt(dx * dx + dy * dy);

        if (radius <= 0) {
            throw new RangeError("Circle radius should be a positive number");
        }

        return new Circle(center.clone(), radius, name);
    }

    /**
     * Creates a circle from the two end points of a diameter.
     * @param {Point} start first end point of the diameter
     * @param {Point} end second end point of the diameter
     * @param {string | undefined} name optional name of this circle
     * @returns {Circle}
     */
    static fromDiameter(start: Point, end: Point, name?: string): Circle {
        assertIsPoint(start, "fromDiameter start");
        assertIsPoint(end, "fromDiameter end");

        if (start.isSameLocation(end)) {
            throw new RangeError("Cannot create a circle from a zero-length diameter");
        }

        const center = new Point(
            (start.x + end.x) / 2,
            (start.y + end.y) / 2,
        );

        const dx = end.x - start.x;
        const dy = end.y - start.y;
        const radius = Math.sqrt(dx * dx + dy * dy) / 2;

        return new Circle(center, radius, name);
    }

    /**
     * Creates the unique circle passing through three non-collinear points.
     * @param {Point} a first point on the circle
     * @param {Point} b second point on the circle
     * @param {Point} c third point on the circle
     * @param {string | undefined} name optional name of this circle
     * @returns {Circle}
     */
    static from3Points(a: Point, b: Point, c: Point, name?: string): Circle {
        assertIsPoint(a, "from3Points a");
        assertIsPoint(b, "from3Points b");
        assertIsPoint(c, "from3Points c");

        // Reject duplicate points
        if (a.isSameLocation(b) || a.isSameLocation(c) || b.isSameLocation(c)) {
            throw new RangeError("Cannot create a circle from duplicate points");
        }

        // Work relative to a and scale before squaring to preserve small offsets.
        const ab = b.subtract(a);
        const ac = c.subtract(a);
        const scale = Math.max(ab.norm(), ac.norm());
        const bx = ab.x / scale;
        const by = ab.y / scale;
        const cx = ac.x / scale;
        const cy = ac.y / scale;
        const cross = bx * cy - by * cx;
        if (Math.abs(cross) <= ANGULAR_TOLERANCE * Math.hypot(bx, by) * Math.hypot(cx, cy)) {
            throw new RangeError("Cannot create a circle from 3 aligned points");
        }

        const bSquared = bx * bx + by * by;
        const cSquared = cx * cx + cy * cy;
        const x = (bSquared * cy - cSquared * by) / (2 * cross);
        const y = (bx * cSquared - cx * bSquared) / (2 * cross);
        const center = new Point(a.x + x * scale, a.y + y * scale);
        const radius = Math.hypot(x, y) * scale;

        return new Circle(center, radius, name);
    }

    /**
     * Creates a Circle from a WKT CIRCULARSTRING.
     * Supports both common full-circle representations:
     *   - 5-point: CIRCULARSTRING(p0, p90, p180, p270, p0)
     *   - 3-point: CIRCULARSTRING(p0, p180, p0)
     *
     * @param wkt WKT string, e.g. "CIRCULARSTRING(1 0, 0 1, -1 0, 0 -1, 1 0)"
     * @param tolerance Maximum radial deviation in coordinate units, plus floating-point roundoff.
     * @returns {Circle} new Circle instance
     * @throws {TypeError|RangeError} if parsing fails or geometry is invalid
     */
    static fromWKT(wkt: unknown, tolerance = DEFAULT_WKT_TOLERANCE): Circle {
        if (typeof wkt !== "string" || wkt.trim() === "") {
            throw new TypeError("fromWKT requires a valid WKT string");
        }
        assertDistanceTolerance(tolerance);

        const trimmed = wkt.trim();

        const match = trimmed.match(/^CIRCULARSTRING\s*\((.+)\)$/i);
        if (!match?.[1]) {
            throw new TypeError(`fromWKT: expected CIRCULARSTRING, got: ${wkt}`);
        }

        const coordPairs = match[1]
            .trim()
            .split(",")
            .map(s => s.trim());

        if (coordPairs.length < 3) {
            throw new TypeError(
                `fromWKT: CIRCULARSTRING must have at least 3 points, got ${coordPairs.length}`,
            );
        }

        const points: Point[] = coordPairs.map(pair => {
            const parts = pair.split(/\s+/);

            if (parts.length < 2) {
                throw new TypeError(`fromWKT: invalid coordinate pair: ${pair}`);
            }

            const x = Number(parts[0]);
            const y = Number(parts[1]);

            if (!Number.isFinite(x) || !Number.isFinite(y)) {
                throw new TypeError(`fromWKT: invalid coordinate pair: ${pair}`);
            }

            return new Point(x, y);
        });

        const first = points[0];
        const last = points.at(-1);

        if (first === undefined || last === undefined) {
            throw new TypeError("fromWKT: no points parsed from CIRCULARSTRING");
        }

        if (!first.isSameLocation(last, EPSILON * 10)) {
            throw new RangeError("fromWKT: CIRCULARSTRING is not closed");
        }

        let opposite: Point | undefined;

        if (points.length === 3) {
            opposite = points[1];
        } else if (points.length === 5) {
            opposite = points[2];
        } else {
            opposite = points.reduce<Point>((farthest, point) => {
                return point.distanceTo(first) > farthest.distanceTo(first)
                    ? point
                    : farthest;
            }, first);
        }

        if (opposite === undefined) {
            throw new RangeError("fromWKT: cannot determine opposite point");
        }

        const circle = Circle.fromDiameter(first, opposite);
        const center = circle._center;
        const radius = circle._radius;
        for (const point of points) {
            const distance = Math.hypot(point.x - center.x, point.y - center.y);
            // At large offsets, coordinates may already be rounded to a coarser grid.
            const roundoff = 2 * Number.EPSILON * Math.max(
                Math.abs(point.x), Math.abs(point.y), Math.abs(center.x), Math.abs(center.y), radius,
            );
            if (Math.abs(distance - radius) > tolerance + roundoff) {
                throw new RangeError("fromWKT: points do not lie on a single circle");
            }
        }
        return circle;
    }

    /**
     * Creates a Circle from an EWKT string (with optional SRID).
     * Reuses fromWKT() and its radial tolerance after stripping the SRID prefix.
     */
    static fromEWKT(ewkt: unknown, tolerance = DEFAULT_WKT_TOLERANCE): Circle {
        if (typeof ewkt  !== "string" || ewkt.trim() === "") {
            throw new TypeError("fromEWKT requires a valid EWKT string");
        }

        let geomPart = ewkt.trim();

        // Remove SRID=xxxx; prefix if present
        const sridMatch = geomPart.match(/^SRID=\d+;/i);
        if (sridMatch) {
            geomPart = geomPart.slice(sridMatch[0].length).trim();
        }

        return Circle.fromWKT(geomPart, tolerance);
    }

    /**
     * clone returns a new Circle that is a copy of itself
     * @returns {Circle} a new Circle located at the same cartesian coordinates as this Circle
     */
    clone(): Circle {
        return Circle.fromCircle(this);
    }

    toString(
        separator: string = ",",
        surroundingParenthesis: boolean = true,
        precision: number = 2,
        withName: boolean = true,
    ): string {
        const tmpRes = `${this.center.toString(separator, surroundingParenthesis, precision)}${separator}radius:${roundNumber(this.radius, precision)}`;
        if (surroundingParenthesis) {
            return withName ? `${this.name}:(${tmpRes})` : `(${tmpRes})`;
        } else {
            return withName ? `${this.name}:${tmpRes}` : `${tmpRes}`;
        }
    }

    toObject(): CircleInterface {
        return {
            center: this._center.toObject(),
            radius: this.radius,
            ...(this.name !== undefined ? {name: this.name} : {}),
        };
    }


    /**
     * toWKT: Returns an EWKT representation of the circle as a CIRCULARSTRING.
     * Uses 5 points (two arcs) to properly represent a full closed circle,
     * as required by PostGIS.
     *
     * @param precision decimal places for coordinates (default 8)
     */
    toWKT(precision: number = 8): string {
        const p0 = this.getPointOnCircle(0);           //   0°  (east)
        const p1 = this.getPointOnCircle(Math.PI / 2); //  90°  (north)
        const p2 = this.getPointOnCircle(Math.PI);     // 180°  (west)
        const p3 = this.getPointOnCircle(3 * Math.PI / 2); // 270° (south)
        const p4 = p0.clone();                         // back to start

        // Use toString with no surrounding parenthesis and custom precision
        const pts = [
            p0.toString(" ", false, precision),
            p1.toString(" ", false, precision),
            p2.toString(" ", false, precision),
            p3.toString(" ", false, precision),
            p4.toString(" ", false, precision),
        ].join(", ");

        const circularString = `CIRCULARSTRING(${pts})`;
        return `${circularString}`;
    }

    /**
     * toEWKT: Returns an EWKT representation of the circle as a CIRCULARSTRING.
     * Uses 5 points (two arcs) to properly represent a full closed circle,
     * as required by PostGIS.
     *
     * @param srid Spatial Reference ID (default 2056 for Swiss MN95)
     * @param precision decimal places for coordinates (default 8)
     */
    toEWKT(srid: number = 2056, precision: number = 8): string {
        return `SRID=${srid};${this.toWKT(precision)}`;
    }

    toJSON(): string {
        return JSON.stringify(this.toObject());
    }

    /**
     * sameLocation: allows comparing if this Circle is at the exact same location as other with same radius
     * @param {Circle} other
     * @returns {boolean} true if both Circles are at the same center and have the same radius
     */
    sameLocation(other: Circle): boolean {
        assertIsCircle(other, "Circle sameLocation other")
        return (this._center.isSameLocation(other._center) && (Math.abs(this._radius - other._radius) < EPSILON));
    }

    /**
     * equal allows comparing equality with other, they should have the same values
     * for center and radius and the same names if you just want to check the geom use
     * sameLocation(other) instead
     * @param {Circle} other
     * @returns {boolean}
     */
    equal(other: Circle): boolean {
        assertIsCircle(other, "Circle equal other")
        return this.sameLocation(other) && this.name === other.name;
    }

    /**
     * Returns a Point on the circle's circumference at a given angle.
     * @param angleRadians angle in radians (counter-clockwise from positive X axis)
     */
    private getPointOnCircle(angleRadians: number): Point {
        const dx = this._radius * Math.cos(angleRadians);
        const dy = this._radius * Math.sin(angleRadians);
        return new Point(
            this._center.x + dx,
            this._center.y + dy
        );
    }

    // ──────────────────────────────────────────────────────────────────────────────
    // --- Spatial Queries ---
    // ──────────────────────────────────────────────────────────────────────────────
    /**
     * containsPoint: checks if other Point lies inside or on the boundary of the circle.
     * @param {Circle} other
     * @returns {boolean}
     */
    containsPoint(other: Readonly<iPoint>): boolean {
        assertIsIPoint(other, "Circle containsPoint other")
        const distanceSq = this.distanceToPointSq(other);
        return distanceSq <= Math.pow(this._radius, 2);
    }

    /** Classifies a point using its radial distance from the circumference. */
    locatePoint(point: Readonly<iPoint>, tolerance = DISTANCE_TOLERANCE): PointLocation {
        assertIsIPoint(point, "Circle locatePoint point");
        assertDistanceTolerance(tolerance);
        if (!Number.isFinite(point.x) || !Number.isFinite(point.y)) {
            throw new RangeError("Expected coordinates to be finite numbers");
        }
        const radialOffset = Math.hypot(point.x - this._center.x, point.y - this._center.y) - this._radius;
        if (Math.abs(radialOffset) <= tolerance) return "boundary";
        return radialOffset < 0 ? "inside" : "outside";
    }

    /**
     * Calculates the Euclidean distance to an other.
     * Note: Using distance squared is computationally cheaper (avoiding Math.sqrt).
     */
    distanceToPointSq(other: Readonly<iPoint>): number {
        assertIsIPoint(other, "distanceToPointSq other")
        const dx = this._center.x - other.x;
        const dy = this._center.y - other.y;
        return dx * dx + dy * dy;
    }

    /**
     * Checks if this circle overlaps with another circle.
     */
    intersectsCircle(other: Circle): boolean {
        assertIsCircle(other, "intersectsCircle other")
        const distanceSq = this.distanceToPointSq(other._center);
        const radiusSum = this._radius + other._radius;
        return distanceSq <= Math.pow(radiusSum, 2);
    }

    /** Intersects the circumference with the infinite line through the segment's endpoints. */
    intersectLine(line: Line, tolerance = DISTANCE_TOLERANCE): CircleLineIntersection {
        return this.intersectLinear(line, false, tolerance);
    }

    /**
     * Intersects the circumference with the finite segment. Endpoints are included
     * within the distance tolerance. Points are ordered from start towards end.
     */
    intersectSegment(line: Line, tolerance = DISTANCE_TOLERANCE): CircleLineIntersection {
        return this.intersectLinear(line, true, tolerance);
    }

    private intersectLinear(line: Line, bounded: boolean, tolerance: number): CircleLineIntersection {
        assertIsLine(line, "Circle line intersection");
        assertDistanceTolerance(tolerance);

        const offset = this._center.subtract(line.start);
        const direction = line.normalizedDirection;
        const perpendicular = Math.abs(offset.cross(direction));
        const radius = this._radius;
        if (perpendicular - radius > tolerance) return {kind: "none"};

        const along = offset.dot(direction);
        const length = line.length;
        const halfChord = radius - perpendicular <= tolerance
            ? 0
            : radius * Math.sqrt(((radius - perpendicular) / radius) * (1 + perpendicular / radius));
        const candidates = halfChord === 0 ? [along] : [along - halfChord, along + halfChord];
        const points = candidates
            .filter(distance => !bounded || (distance >= -tolerance && distance <= length + tolerance))
            .map(distance => line.getPointAt(distance / length));

        if (points.length === 0) return {kind: "none"};
        if (points.length === 1) return {kind: "point", point: points[0]!};
        return {kind: "two-points", points: [points[0]!, points[1]!]};
    }

    /**
     * Classifies the intersection of two circumferences. Circles are coincident
     * when their centers and radii agree within the distance tolerance.
     */
    intersectCircle(other: Circle, tolerance = DISTANCE_TOLERANCE): CircleIntersection {
        assertIsCircle(other, "Circle intersectCircle other");
        assertDistanceTolerance(tolerance);

        const offset = other._center.subtract(this._center);
        const distance = offset.norm();
        const radius = this._radius;
        const otherRadius = other._radius;
        const difference = Math.abs(radius - otherRadius);
        if (distance <= tolerance && difference <= tolerance) return {kind: "coincident"};
        if (distance === 0 || distance - (radius + otherRadius) > tolerance ||
            difference - distance > tolerance) return {kind: "none"};

        const ux = offset.x / distance;
        const uy = offset.y / distance;
        const externalTangent = Math.abs(distance - (radius + otherRadius)) <= tolerance;
        const internalTangent = Math.abs(distance - difference) <= tolerance;
        if (externalTangent || internalTangent) {
            const along = !externalTangent && radius < otherRadius ? -radius : radius;
            return {kind: "point", point: new Point(this._center.x + along * ux, this._center.y + along * uy)};
        }

        // Project the common chord onto the axis through the two centers.
        const along = distance / 2 + ((radius - otherRadius) / distance) * (radius / 2 + otherRadius / 2);
        const ratio = Math.min(1, Math.abs(along) / radius);
        const halfChord = radius * Math.sqrt((1 - ratio) * (1 + ratio));
        const x = this._center.x + along * ux;
        const y = this._center.y + along * uy;
        if (halfChord === 0) return {kind: "point", point: new Point(x, y)};
        return {kind: "two-points", points: [
            new Point(x - halfChord * uy, y + halfChord * ux),
            new Point(x + halfChord * uy, y - halfChord * ux),
        ]};
    }

    // ──────────────────────────────────────────────────────────────────────────────
    // Transformations (Return new Circle instances)
    // ──────────────────────────────────────────────────────────────────────────────

    /**
     * translate will add the coordinates of the other to a copy of this Circle
     * @param {Point} other
     * @returns {Circle} return a new Circle object translated by other.x, other.y
     */
    translate(other: Readonly<iPoint>): Circle {
        assertIsIPoint(other, "Circle translate other")
        const newCenter = this._center.add(other);
        return new Circle(newCenter, this._radius, this._name)
    }

    /**
     * rotate will rotate a copy of this Circle by theta around the origin (0,0)
     * in the case of a circle at 0,0 rotation does nothing so it's just returning a copy of itself
     * @param {Angle} theta is the angle to rotate this Circle
     * @returns {Circle} return a clone of this Circle
     */
    rotate(theta: Angle): Circle {
        if (this._center.isOrigin()) {
            return this.clone()
        }
        return new Circle(this._center.rotate(theta), this._radius, this._name)
    }

    /**
     * rotateAround will rotate a copy of this Circle by theta around another center Point
     * @param {Angle} theta is the angle to rotate this Circle
     * @param {Point} center is the Point to use as center of rotation
     */
    rotateAround(theta: Angle, center: Readonly<iPoint>): Circle {
        assertIsIPoint(center, "Circle rotateAround center")
        // if given center is origin no need translate
        if (center.x === 0 && center.y === 0) {
            return this.rotate(theta);
        }
        // Translate points so center is the origin
        const centerTranslated = this._center.subtract(center);
        const centerRotated = centerTranslated.rotate(theta);
        // Translate point back
        return new Circle(centerRotated.add(center), this._radius, this._name);
    }


    // ── GeometryDriver implementation ──────────────────────────────

    /**
     * Returns the area of the circle (delegates to area()).
     */
    getArea(): number {
        return this.area;
    }

    /**
     * Returns the circumference of the circle.
     */
    getPerimeter(): number {
        return 2 * Math.PI * this.radius;
    }

    /**
     * Returns the axis-aligned bounding box of the circle.
     */
    getExtent(): Extent {
        return [
            this._center.x - this._radius,
            this._center.y - this._radius,
            this._center.x + this._radius,
            this._center.y + this._radius,
        ];
    }

    /**
     * Visitor double-dispatch: delegates to renderer.renderCircle.
     */
    accept<T = string>(renderer: RenderDriver<T>, options: RenderOptions, invertY: boolean): T {
        return renderer.renderCircle(this, options, invertY);
    }
}
