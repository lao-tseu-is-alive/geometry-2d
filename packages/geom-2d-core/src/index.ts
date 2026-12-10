import Angle, {type AngleType} from "./Angle.ts";
import {
    EPSILON,
    ANGULAR_TOLERANCE,
    DISTANCE_TOLERANCE,
    PRECISION,
    isNumeric,
    roundNumber,
    getNumberOrFail,
    fixDec,
} from "./Geometry.ts";
import Circle, {type CircleInterface, type CircleIntersection, type CircleLineIntersection} from "./Circle.ts";
import Converters from "./Converters.ts";
import type {GeometryDriver, Extent, BoundingBox} from "./Driver.ts";
import Line, {type LineInterface, type SegmentIntersection, type coordinatesLineArray} from "./Line.ts";
import Point, {type iPoint, type coordinate2dArray} from "./Point.ts";
import Polygon, {type PolygonInterface, type coordinatesPolygonArray} from "./Polygon.ts";
import type {RenderDriver, RenderOptions, ComposeOptions} from "./RenderDriver.ts";
import Triangle, {type TriangleInterface, type coordinatesTriangleArray} from "./Triangle.ts";
import {APP, VERSION, BUILD_DATE} from "./version.ts";

export {
    APP,
    Angle,
    BUILD_DATE,
    Converters,
    Point,
    Line,
    Triangle,
    Polygon,
    Circle,
    EPSILON,
    ANGULAR_TOLERANCE,
    DISTANCE_TOLERANCE,
    PRECISION,
    isNumeric,
    roundNumber,
    getNumberOrFail,
    fixDec,
    VERSION
};
export type {
    AngleType, iPoint, coordinate2dArray,
    TriangleInterface, coordinatesTriangleArray, CircleInterface,
    LineInterface, coordinatesLineArray,
    PolygonInterface, coordinatesPolygonArray,
    SegmentIntersection, CircleIntersection, CircleLineIntersection,
    GeometryDriver, Extent, BoundingBox,
    RenderDriver, RenderOptions, ComposeOptions
};
export type {PointLocation} from "./Geometry.ts";
export {getCombinedExtent} from "./Driver.ts";
