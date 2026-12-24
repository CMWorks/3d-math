import { positionAt, type Bounds } from "./bounds";
import type { Fn } from "./expression";

/** Where in each cell the height of its box is measured, as a share of the cell's width. */
const offsets = { midpoint: 0.5, "bottom-left": 0, "top-right": 1 };

export type Method = keyof typeof offsets;

export interface Integral {
    /** The height of each box, row by row. NaN where the function has no value. */
    heights: Float64Array;
    volume: number;
    /** Counts volume below zero as positive. */
    absoluteVolume: number;
    average: number;
    /** True if the function has no value in some cells. They count as 0. */
    hasGaps: boolean;
}

/** Estimates the volume under z=f(x, y) with n × n boxes. */
export function integrate(f: Fn, { x, y }: Bounds, n: number, method: Method): Integral {
    const offset = offsets[method];
    const heights = new Float64Array(n * n);
    let sum = 0;
    let absoluteSum = 0;
    let hasGaps = false;

    for (let j = 0; j < n; j++) {
        for (let i = 0; i < n; i++) {
            const height = f(positionAt(x, i + offset, n), positionAt(y, j + offset, n));
            heights[j * n + i] = height;
            if (Number.isFinite(height)) {
                sum += height;
                absoluteSum += Math.abs(height);
            } else {
                hasGaps = true;
            }
        }
    }

    const cellArea = ((x.max - x.min) / n) * ((y.max - y.min) / n);
    return {
        heights,
        volume: sum * cellArea,
        absoluteVolume: absoluteSum * cellArea,
        average: sum / (n * n),
        hasGaps,
    };
}
