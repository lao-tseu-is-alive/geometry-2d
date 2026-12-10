import type { RenderDriver, RenderOptions } from "./RenderDriver.ts";

/**
 * Represents an Axis-Aligned Bounding Box.
 */
export interface BoundingBox {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

/**
 * Axis-aligned bounding box: [minX, minY, maxX, maxY]
 */
export type Extent = [number, number, number, number];

/** Returns a new extent enclosing all inputs, or undefined when the iterable is empty. */
export function getCombinedExtent(geometries: Iterable<Pick<GeometryDriver, "getExtent">>): Extent | undefined {
  let combined: Extent | undefined;
  for (const geometry of geometries) {
    const [minX, minY, maxX, maxY] = geometry.getExtent();
    if (combined === undefined) {
      combined = [minX, minY, maxX, maxY];
    } else {
      combined[0] = Math.min(combined[0], minX);
      combined[1] = Math.min(combined[1], minY);
      combined[2] = Math.max(combined[2], maxX);
      combined[3] = Math.max(combined[3], maxY);
    }
  }
  return combined;
}

/**
 * Contract every geometry class must satisfy.
 * Enforces pure mathematical logic — zero rendering knowledge.
 */
export interface GeometryDriver {
  /** Compute the area enclosed by this geometry (0 for points and lines) */
  getArea(): number;

  /** Compute the perimeter / boundary length (0 for points) */
  getPerimeter(): number;

  /** Axis-aligned bounding box as [minX, minY, maxX, maxY] */
  getExtent(): Extent;

  /**
   * Visitor double-dispatch: calls the correct renderXxx method on the driver.
   * Each geometry implementation calls renderer.renderXxx(this, ...) so the
   * renderer receives the concrete type without instanceof checks.
   */
  accept<T = string>(renderer: RenderDriver<T>, options: RenderOptions, invertY: boolean): T;
}
