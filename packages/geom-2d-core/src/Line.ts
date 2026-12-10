import Point, {
    assertIsIPoint,
    assertIsPoint,
    closestPointOnSegment,
    type coordinate2dArray,
    type iPoint,
    type ReadonlyPoint
} from "./Point.ts";
import Converters from "./Converters.ts";
import Angle from "./Angle.ts";
import type {GeometryDriver, Extent} from "./Driver.ts";
import type {RenderDriver, RenderOptions} from "./RenderDriver.ts";
import {ANGULAR_TOLERANCE, DISTANCE_TOLERANCE, EPSILON, Guard, assertDistanceTolerance, isNumeric} from "./Geometry.ts";

export interface LineInterface {
    start: iPoint;
    end: iPoint;
    name?: string;
    isValid?: boolean;
}

export type coordinatesLineArray = [coordinate2dArray, coordinate2dArray];

export type SegmentIntersection =
    | {kind: "none"}
    | {kind: "point"; point: Point}
    | {kind: "overlap"; start: Point; end: Point};

export function assertIsLine(val: any, msg: string = ""): asserts val is Line {
    Guard.throwIf(!(val instanceof Line), `${msg} expected a Line instance.`);
}


/**
 * Class representing a line in 2 dimension Cartesian space
 * @class Line
 * @property {Point} start Point of the line (p1 is an alias)
 * @property {Point} end Point of the Line (p2 is an alias)
 * @property {string} name optional name of this line
 * @property {number} length of the line
 * @property {number} angle of the line
 * @property {number} slope of the line
 */
export default class Line implements GeometryDriver {
    private _start: Point = Point.fromArray([0, 0]); // default start point
    private _end: Point = Point.fromArray([1, 1]); // default end point
    private _name: string | undefined = undefined;
    private _direction: Point = new Point(0, 0);
    private _lenSq: number = 0;

    /**
     * updateDirectionAndLength: calculates and caches the _direction and _lenSq everytime _start and _end changes
     */
    private updateDirectionAndLength() {
        // calculate the direction vector
        this._direction = this._end.subtract(this._start)
        // Calculate lenSq directly to avoid Point.distanceSquaredTo's Epsilon snapping
        this._lenSq = this._direction.x * this._direction.x + this._direction.y * this._direction.y;
    }

    get start(): ReadonlyPoint {
        return this._start.clone();
    }

    set start(input: Readonly<iPoint>) {
        assertIsIPoint(input, "Line start")
        if (this._end.isSameLocation(input)) {
            throw new RangeError(`start should be at different location from end`);
        }
        this._start = new Point(input.x, input.y, input.name)
        this.updateDirectionAndLength();
    }


    get end(): ReadonlyPoint {
        return this._end.clone();
    }

    set end(input: Readonly<iPoint>) {
        assertIsIPoint(input, "Line end")
        if (this._start.isSameLocation(input)) {
            throw new RangeError("end should be at different location from start");
        }
        this._end = new Point(input.x, input.y, input.name);
        this.updateDirectionAndLength();
    }

    get name(): string {
        if (this._name === undefined) {
            return "";
        }
        return this._name;
    }

    set name(value: string) {
        this._name = value;
    }

    get p1(): ReadonlyPoint {
        return this.start;
    }

    get p2(): ReadonlyPoint {
        return this.end;
    }

    get direction(): Point {
        return this._direction.clone()
    }

    get length(): number {
        return this._start.distanceTo(this._end);
    }

    get angle(): Angle {
        return this._start.angleTo(this._end);
    }

    get slope(): number {
        return this._start.slopeTo(this._end);
    }

    get isVertical(): boolean {
        return Math.abs(this._direction.x) < EPSILON;
    }

    get isHorizontal(): boolean {
        return Math.abs(this._direction.y) < EPSILON;
    }

    get normalizedDirection(): Point {
        return this._direction.normalize()
    }

    /**
     * yIntercept calculates `b` of the line in the form `y = mx + b`.
     * it corresponds to the y value where the line crosses at x=0
     *  Returns NaN for vertical lines, which do not have a defined y-intercept in slope-intercept form.
     */
    get yIntercept(): number {
        if (this.isVertical) return NaN;
        return this._start.y - (this._direction.y / this._direction.x) * this._start.x;
    }

    /**
     * Creates a line
     * @param {Point} start Point of the line
     * @param {Point} end Point of the Line
     * @param {string | undefined} name optional name of this line
     */
    constructor(start: Point, end: Point, name?: string) {
        assertIsPoint(start, "Line constructor start")
        assertIsPoint(end, "Line constructor end")
        if (start.isSameLocation(end)) {
            throw new RangeError(
                `start:'${start.dump()}' should be at different location from end:'${end.dump()}'`,
            );
        }
        // Bypass setters to avoid validation collisions with default values
        this._start = start.clone();
        this._end = end.clone();
        if (name !== undefined) this.name = name;
        this.updateDirectionAndLength();
    }

    // ──────────────────────────────────────────────────────────────────────────────
    // Static Factories
    // ──────────────────────────────────────────────────────────────────────────────
    /**
     * fromLine returns a new Line that is a copy (clone) of the other passed has parameter
     * @param {Line} other is the Line you want to copy
     * @returns {Line} a new Line located at the same cartesian coordinates as other
     */
    static fromLine(other: Line): Line {
        assertIsLine(other, "fromLine other")
        return new Line(other.start.clone(), other.end.clone(), other.name);
    }

    /**
     * fromArray returns a new Line constructed with
     * @param {[number, number]} coordinatesLine is an array of 2 points with 2d coordinates : [[number, number], [number, number]]
     * @returns {Line} a new Line at given coordinates start:[x0,y0] and end:[x1,y1]
     */
    static fromArray(coordinatesLine: coordinatesLineArray): Line {
        if (
            coordinatesLine === undefined ||
            !Array.isArray(coordinatesLine) ||
            coordinatesLine.length !== 2
        ) {
            throw new TypeError(
                "fromArray needs parameter coordinates to be an array of 2 points with 2d coordinates : [[number, number], [number, number]]",
            );
        }
        return new Line(
            Point.fromArray(coordinatesLine[0]),
            Point.fromArray(coordinatesLine[1]),
        );
    }

    /**
     * fromTwoPointsCoordinates: returns a new Line constructed with 2 (x,y) coordinates
     * @param {number} x1 is the x coordinate of start point
     * @param {number} y1 is the y coordinate of start point
     * @param {number} x2 is the x coordinate of end point
     * @param {number} y2 is the y coordinate of end point
     * @returns {Line} a new Line at given coordinates start:[x0,y0] and end:[x1,y1]
     */
    static fromTwoPointsCoordinates(x1: number, y1: number, x2: number, y2: number): Line {
        return new Line(new Point(x1, y1), new Point(x2, y2));
    }

    /**
     * fromSlopeAndPoint: returns a new Line constructed with slope and a Point of passage
     * @param {number} m is the slope of the line
     * @param {Point} p is the Point where the line should pass
     */
    static fromSlopeAndPoint(m: number, p: Readonly<iPoint>): Line {
        // For horizontal/vertical, fallback to a direction vector
        const p1 = Point.fromObject(p)
        if (m == Number.POSITIVE_INFINITY) return new Line(p1, new Point(p.x, p.y + 1.0));
        if (m == Number.NEGATIVE_INFINITY) return new Line(p1, new Point(p.x, p.y - 1.0));
        const dx = 1;
        const dy = m * dx;
        return new Line(p1, new Point(p.x + dx, p.y + dy));
    }

    static fromObject(data: Record<string, unknown>) {
        if (data === undefined || data === null) {
            throw new TypeError("cannot create a Line from nothing");
        }
        const tempLine: LineInterface = Converters.convertToLine(data);
        return new Line(
            new Point(tempLine.start.x, tempLine.start.y, tempLine.start.name),
            new Point(tempLine.end.x, tempLine.end.y, tempLine.end.name),
            tempLine.name,
        );
    }

    static fromJSON(json: string): Line {
        try {
            const tmpObject = JSON.parse(json);
            return Line.fromObject(tmpObject);
        } catch (e) {
            throw new TypeError(
                `Line:fromJSON got ${e}, needs a valid JSON string as parameter :${json}`,
            );
        }
    }

    /**
     * clone: returns a new Line that is a copy of itself
     * @returns {Line} a new Line located at the same cartesian coordinates as this Line
     */
    clone(): Line {
        return Line.fromLine(this);
    }

    toString(
        separator: string = ",",
        surroundingParenthesis: boolean = true,
        precision: number = 2,
        withName: boolean = true,
    ): string {
        const tmpRes = `${this._start.toString(separator, surroundingParenthesis, precision)}${separator}${this._end.toString(separator, surroundingParenthesis, precision)}`;
        if (surroundingParenthesis) {
            return withName ? `${this.name}:(${tmpRes})` : `(${tmpRes})`;
        } else {
            return withName ? `${this.name}:${tmpRes}` : `${tmpRes}`;
        }
    }

    toLineEquation(): string {
        if (this.isVertical) return `Line: x = ${this._start.x.toFixed(4)}`;
        if (this.isHorizontal) return `Line: y = ${this._start.y.toFixed(4)}`;
        return `Line: y = ${this.slope!.toFixed(4)}x + ${this.yIntercept!.toFixed(4)}`;
    }

    /**
     * toWKT: give an OGC Well-known text (WKT) representation of this class instance
     * https://en.wikipedia.org/wiki/Well-known_text
     * @returns {string} WKT representation of this line geometry
     */
    toWKT(): string {
        return `LINESTRING(${this._start.x} ${this._start.y}, ${this._end.x} ${this._end.y})`
    }

    /**
     * toEWKT: give a Postgis Extended Well-known text (EWKT) representation of this class instance
     * https://postgis.net/docs/using_postgis_dbmanagement.html#EWKB_EWKT
     * @param {number} srid is the Spatial reference systems identifier EPSG code, default is 2056 for Switzerland MN95
     * @returns {string} WKT representation of this line geometry
     */
    toEWKT(srid: number = 2056): string {
        return `SRID=${srid};${this.toWKT()}`
    }

    // TO implement toEWKB maybe we can use lib: https://github.com/cschwarz/wkx

    /**
     * toGeoJSON: give a GeoJSON (http://geojson.org/) representation of this class instance geometry
     * @returns {string}
     */
    toGeoJSON(): string {
        return `{"type":"LineString","coordinates":[[${this._start.x},${this._start.y}],[${this._end.x},${this._end.y}]]}`
    }

    /** Returns a plain object suitable for JSON.stringify(). */
    toObject(): LineInterface {
      return {
        start: this._start.toObject(),
        end: this._end.toObject(),
        ...(this.name.length > 0 ? {name: this.name} : {}),
      };
    }

    /** Returns JSON text accepted by Line.fromJSON(). */
    toJSON(): string {
      return JSON.stringify(this.toObject());
    }

    /**
     * sameLocation allows comparing if this Line segment is at exact same location as other
     * @param {Line} other
     * @returns {boolean} if the other line is in reverse order (start ↔ end) it will also return true
     */
    sameLocation(other: Line): boolean {
        assertIsLine(other, "Line sameLocation other")
        return (
            this._start.isSameLocation(other._start) && this._end.isSameLocation(other._end) ||
            this._start.isSameLocation(other._end) && this._end.isSameLocation(other._start)
        );
    }

    /**
     * sameInfiniteLineLocation: allows comparing if this infinite Line is the same as the other infinite line
     * i.e., they are collinear and overlap on the same infinite line
     * @param {Line} other
     * @returns {boolean}
     */
    sameInfiniteLineLocation(other: Line): boolean {
        assertIsLine(other, "Line sameInfiniteLineLocation other")
        if (!this.isParallelTo(other)) return false;
        // Check if other.start lies on this infinite line
        return this.containsPoint(other._start) || this.containsPoint(other._end);
    }

    /**
     * equal allows comparing equality with other, they should have the same values
     * for start and end and the same names if you just want to check the geom use
     * sameLocation(other) instead
     * @param {Line} other
     * @returns {boolean}
     */
    equal(other: Line): boolean {
        assertIsLine(other, "Line equal other")
        return this.sameLocation(other) && this.name === other.name;
    }

    /**
     * rename allows changing the name attribute of the line
     * @param {string} newName is the new name of the line
     * @returns {Point} return this instance of the object (to allow function chaining)
     */
    rename(newName: string): this {
        this.name = newName;
        return this;
    }

    /**
     * getPointAt returns a point on the line using parametric form: P(t) = P1 + t * direction
     * Here, `direction` is the vector from `P1` to `P2`, so `t = 0` gives `P1` and `t = 1` gives `P2`.
     * @param t Parameter along the line. `t=0` → `p1`, `t=1` → `p2`, `t=0.5` → midpoint between p1 and p2
     */
    getPointAt(t: number): Point {
        return new Point(
            this._start.x + t * this._direction.x,
            this._start.y + t * this._direction.y);
    }

    /** Shortest perpendicular distance from an other to this infinite line */
    getDistanceTo(other: Readonly<iPoint>): number {
        assertIsIPoint(other, "Line getDistanceTo other");
        const direction = this.normalizedDirection;
        const dx = other.x - this._start.x;
        const dy = other.y - this._start.y;
        return Math.abs(direction.x * dy - direction.y * dx);
    }

    /** Checks parallelism using the sine of the angle between the directions. */
    isParallelTo(other: Line): boolean {
        assertIsLine(other, "Line isParallelTo other");
        return Math.abs(this.normalizedDirection.cross(other.normalizedDirection)) < ANGULAR_TOLERANCE;
    }

    /** Checks perpendicularity using the cosine of the angle between the directions. */
    isPerpendicularTo(other: Line): boolean {
        assertIsLine(other, "Line isPerpendicularTo other");
        return Math.abs(this.normalizedDirection.dot(other.normalizedDirection)) < ANGULAR_TOLERANCE;
    }

    /** Returns the intersection of two infinite lines, or null for parallel lines. */
    getIntersectionWith(other: Line): Point | null {
        if (this.isParallelTo(other)) return null;

        const offset = other._start.subtract(this._start);
        const t = offset.cross(other._direction) / this._direction.cross(other._direction);
        return this.getPointAt(t);
    }

    /**
     * getSegmentIntersectionWith returns the intersection point of two finite line segments.
     * Returns null if they do not intersect or if they are parallel/collinear.
     */
    getSegmentIntersectionWith(other: Line): Point | null {
        if (this.isParallelTo(other)) return null;

        const p = this._start;
        const r = this._direction;
        const q = other._start;
        const s = other._direction;

        const rCrossS = r.cross(s);
        const qMinusP = q.subtract(p);

        const t = qMinusP.cross(s) / rCrossS;
        const u = qMinusP.cross(r) / rCrossS;

        if (t >= 0 && t <= 1 && u >= 0 && u <= 1) {
            return p.add(r.multiply(t));
        }

        return null;
    }

    /**
     * Classifies the intersection of two finite segments, including collinear overlap.
     * Tolerance is an absolute distance in coordinate units. Overlap endpoints are
     * ordered from this segment's start towards its end. Contacts and overlaps of
     * length at most the tolerance are represented by one point.
     */
    intersectSegment(other: Line, tolerance = DISTANCE_TOLERANCE): SegmentIntersection {
        assertIsLine(other, "Line intersectSegment other");
        assertDistanceTolerance(tolerance);

        const direction = this.normalizedDirection;
        const otherDirection = other.normalizedDirection;
        const length = this.length;
        const otherLength = other.length;
        const offset = other._start.subtract(this._start);
        const cross = direction.cross(otherDirection);
        if (Math.abs(cross) <= ANGULAR_TOLERANCE &&
            // Require both endpoints to lie close to each supporting line.
            this.getDistanceTo(other._start) <= tolerance &&
            this.getDistanceTo(other._end) <= tolerance &&
            other.getDistanceTo(this._start) <= tolerance &&
            other.getDistanceTo(this._end) <= tolerance) {
            // The dominant axis avoids normalizing exact shared endpoints before comparing them.
            const axis = Math.abs(direction.x) >= Math.abs(direction.y) ? "x" : "y";
            const otherStart = offset[axis] / this._direction[axis];
            const otherEnd = (other._end[axis] - this._start[axis]) / this._direction[axis];
            const start = Math.max(0, Math.min(otherStart, otherEnd));
            const end = Math.min(1, Math.max(otherStart, otherEnd));
            const overlapLength = (end - start) * length;
            if (overlapLength < -tolerance) return {kind: "none"};
            if (overlapLength <= tolerance) {
                const contact = Math.max(0, Math.min(1, start + (end - start) / 2));
                return {kind: "point", point: this.getPointAt(contact)};
            }
            return {kind: "overlap", start: this.getPointAt(start), end: this.getPointAt(end)};
        }

        if (cross === 0) return {kind: "none"};
        const along = offset.cross(otherDirection) / cross;
        const otherAlong = offset.cross(direction) / cross;
        if (along < -tolerance || along > length + tolerance ||
            otherAlong < -tolerance || otherAlong > otherLength + tolerance) {
            return {kind: "none"};
        }
        const contact = Math.max(0, Math.min(length, along));
        return {kind: "point", point: this.getPointAt(contact / length)};
    }

    /** Checks if a point lies on this bounded segment, including its endpoints.
     */
    isPointOnSegment(point: Readonly<iPoint>): boolean {
        assertIsIPoint(point, "Line isPointOnSegment point");

        // Must lie on the infinite line
        if (!this.containsPoint(point)) return false;

        // Must lie within the bounding box of the segment
        const minX = Math.min(this._start.x, this._end.x) - EPSILON;
        const maxX = Math.max(this._start.x, this._end.x) + EPSILON;
        const minY = Math.min(this._start.y, this._end.y) - EPSILON;
        const maxY = Math.max(this._start.y, this._end.y) + EPSILON;

        return point.x >= minX && point.x <= maxX && point.y >= minY && point.y <= maxY;
    }

    /**
     * Checks if a point is within the given perpendicular distance of this infinite line.
     * @param {iPoint} point is the point to test
     * @param {number} tolerance to use for the test (default is EPSILON 1e-9)
     * @returns {boolean} true if the point lies on the infinite line defined by this Line
     */
    containsPoint(point: Readonly<iPoint>, tolerance = DISTANCE_TOLERANCE): boolean {
        assertDistanceTolerance(tolerance);
        return this.getDistanceTo(point) <= tolerance;
    }

    /** Orthogonally projects another onto this line
     * Drops a perpendicular from other to line. Essential for snapping, Voronoi, etc.
     * */
    projectPointToLine(other: Readonly<iPoint>): Point {
        assertIsIPoint(other, "Line projectPointToLine other")
        const t = ((other.x - this._start.x) * this._direction.x + (other.y - this._start.y) * this._direction.y) / this._lenSq;
        return new Point(this._start.x + t * this._direction.x, this._start.y + t * this._direction.y);
    }

    /** Returns the nearest point on the finite segment, including either endpoint. */
    closestPointOnSegment(point: Readonly<iPoint>): Point {
        assertIsIPoint(point, "Line closestPointOnSegment point");
        return closestPointOnSegment(point, this._start, this._end);
    }

    /** Reflects another across this line */
    reflectPointAcrossLine(other: Readonly<iPoint>): Point {
        assertIsIPoint(other, "Line reflectPointAcrossLine other")
        const proj = this.projectPointToLine(other);
        return new Point(2 * proj.x - other.x, 2 * proj.y - other.y);
    }

    /** Returns the angle (radians, 0 to π) between this line and another */
    getAngleTo(other: Line): number {
        assertIsLine(other, "Line getAngleTo other")
        const dx1 = this._direction.x, dy1 = this._direction.y;
        const dx2 = other._direction.x, dy2 = other._direction.y;
        const len1 = Math.sqrt(dx1 * dx1 + dy1 * dy1);
        const len2 = Math.sqrt(dx2 * dx2 + dy2 * dy2);
        if (len1 < EPSILON || len2 < EPSILON) return NaN;

        const cosAngle = (dx1 * dx2 + dy1 * dy2) / (len1 * len2);
        // Clamp for floating-point safety
        return Math.acos(Math.max(-1, Math.min(1, cosAngle)));
    }

    /** Moves the start to the given coordinates and translates the end by the same amount. */
    moveToArray(arrCoordinates: coordinate2dArray): Line {
        return this.moveTo(arrCoordinates[0], arrCoordinates[1]);
    }

    /**
     * Moves this segment in place, using its start as the anchor.
     * @throws RangeError if the new coordinates are non-finite or the segment collapses at floating-point precision.
     */
    moveTo(newX: number, newY: number): Line {
        if (!Number.isFinite(newX) || !Number.isFinite(newY)) {
            throw new RangeError("Expected coordinates to be finite numbers");
        }
        const start = new Point(newX, newY, this._start.name);
        const end = new Point(newX + this._direction.x, newY + this._direction.y, this._end.name);
        if (start.isSameLocation(end)) {
            throw new RangeError("Segment endpoints must remain distinct after translation");
        }
        this._start = start;
        this._end = end;
        this.updateDirectionAndLength();
        return this;
    }

    /**
     * moveRel move this Point relative to its position by the deltaX, deltaY displacement in cartesian space
     * @param {number} deltaX is the new x coordinates in cartesian space of this Point
     * @param {number} deltaY is the new y coordinates in cartesian space of this Point
     * @returns {Point} return this instance of the object (to allow function chaining)
     */
    moveRel(deltaX: number, deltaY: number): Line {
        return this.moveTo(this._start.x + deltaX, this._start.y + deltaY);
    }

    /**
     * moveRelArray move this Line relative to its position by the arrVector displacement in cartesian space
     * @param {Array} arrVector is an array representing the vector displacement to apply to actual coordinates [deltaX, deltaY]
     * @returns {Point} return this instance of the object (to allow function chaining)
     */
    moveRelArray(arrVector: coordinate2dArray): Line {
        if (isNumeric(arrVector[0]) && isNumeric(arrVector[1])) {
            return this.moveRel(arrVector[0], arrVector[1]);
        } else {
            throw new TypeError(
                "moveRelArray needs an array of 2 numbers like this [1.0, 2.0]",
            );
        }
    }

    // ──────────────────────────────────────────────────────────────────────────────
    // Transformations (Return new Line instances)
    // ──────────────────────────────────────────────────────────────────────────────

    /**
     * translate will add the coordinates of the other to a copy of this Line
     * @param {Point} other
     * @returns {Line} return a new Line object translated by other.x,other.y
     */
    translate(other: Readonly<iPoint>): Line {
        assertIsIPoint(other, "Line translate other")
        const newStart = this._start.add(other);
        const newEnd = this._end.add(other);
        return new Line(newStart, newEnd)
    }

    /**
     * rotate will rotate a copy of this Line by theta around the origin (0,0
     * @param {Angle} theta is the angle to rotate this Line
     * @returns {Line} return a new Line object rotated by theta
     */
    rotate(theta: Angle): Line {
        return new Line(this._start.rotate(theta), this._end.rotate(theta))
    }

    /**
     * rotateAround will rotate a copy of this Line by theta around another center Point
     * @param {Angle} theta is the angle to rotate this Line
     * @param {Point} center is the Point to use as a center of rotation
     * @returns {Line} return a new Line object rotated
     */
    rotateAround(theta: Angle, center: Readonly<iPoint>): Line {
        assertIsIPoint(center, "Line rotateAround center")
        // if given center is origin no need translate
        if (center.x === 0 && center.y === 0) {
            return this.rotate(theta);
        }
        // Translate points so center is the origin
        const p1Translated = this._start.subtract(center);
        const p1Rotated = p1Translated.rotate(theta);
        const p2Translated = this._end.subtract(center);
        const p2Rotated = p2Translated.rotate(theta);
        // Translate point back
        return new Line(p1Rotated.add(center), p2Rotated.add(center));
    }


    // ── GeometryDriver implementation ──────────────────────────────

    /**
     * A line segment has no area.
     */
    getArea(): number {
        return 0;
    }

    /**
     * Returns the length of the line segment.
     */
    getPerimeter(): number {
        return this.length;
    }

    /**
     * Returns the axis-aligned bounding box of the line segment.
     */
    getExtent(): Extent {
        return [
            Math.min(this._start.x, this._end.x),
            Math.min(this._start.y, this._end.y),
            Math.max(this._start.x, this._end.x),
            Math.max(this._start.y, this._end.y),
        ];
    }

    /**
     * Visitor double-dispatch: delegates to renderer.renderLine.
     */
    accept<T = string>(renderer: RenderDriver<T>, options: RenderOptions, invertY: boolean): T {
        return renderer.renderLine(this, options, invertY);
    }
}
