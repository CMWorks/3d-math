import { sampleGrid, type Bounds } from "./bounds";
import type { Equation } from "./equation";
import { marchingCubes } from "./marchingCubes";

/** The points that make up a surface, ready to be drawn. */
export type Shape =
    | { type: "heights"; heights: Float64Array; steps: number }
    /** The corners of the triangles: x, y, z of the first, x, y, z of the second, ... */
    | { type: "triangles"; triangles: number[] };

/** Resolution goes from 1 to 500. */
export function calculateShape({ type, value }: Equation, bounds: Bounds, resolution: number): Shape {
    if (type === "explicit") {
        return { type: "heights", heights: sampleGrid(value, bounds, resolution), steps: resolution };
    }
    // Work grows with the cube of the steps here, so they only go from 5 to 100.
    const steps = Math.round(5 + ((resolution - 1) / 499) * 95);
    return { type: "triangles", triangles: marchingCubes(value, bounds, steps) };
}

export function isEmpty(shape: Shape): boolean {
    return shape.type === "heights" ? !shape.heights.some(Number.isFinite) : shape.triangles.length === 0;
}
