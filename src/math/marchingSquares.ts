import { positionAt, sampleGrid, type Bounds } from "./bounds";
import type { Equation } from "./equation";

export interface ContourLine {
    height: number;
    /** Pairs of points, each pair a short line: x1, y1, x2, y2, ... */
    segments: number[];
}

const STEPS = 60;

/** Slices the surface at `count` evenly spaced heights. Heights that miss the surface are left out. */
export function contourLines({ type, value }: Equation, bounds: Bounds, count: number): ContourLine[] {
    const heights = type === "explicit" ? sampleGrid(value, bounds, STEPS) : undefined;
    const lines: ContourLine[] = [];
    for (let i = 0; i < count; i++) {
        const height = positionAt(bounds.z, i, count);
        const segments = heights
            ? marchingSquares(heights, height, bounds, STEPS)
            : marchingSquares(
                  sampleGrid((x, y) => value(x, y, height), bounds, STEPS),
                  0,
                  bounds,
                  STEPS,
              );
        if (segments.length > 0) lines.push({ height, segments });
    }
    return lines;
}

/** The two corners at the ends of each side of a cell, as [across, up]. */
const sides = {
    bottom: { from: [0, 0], to: [1, 0] },
    right: { from: [1, 0], to: [1, 1] },
    top: { from: [0, 1], to: [1, 1] },
    left: { from: [0, 0], to: [0, 1] },
} as const;

type Side = keyof typeof sides;

/**
 * The sides that the line crosses, two for each piece of line. The index adds up the corners above the level:
 * 1 for bottom left, 2 for bottom right, 4 for top right and 8 for top left.
 * Pictures of each case: https://en.wikipedia.org/wiki/Marching_squares
 */
const cases: Side[][] = [
    [],
    ["left", "bottom"],
    ["bottom", "right"],
    ["left", "right"],
    ["top", "right"],
    ["left", "bottom", "top", "right"],
    ["bottom", "top"],
    ["left", "top"],
    ["left", "top"],
    ["bottom", "top"],
    ["bottom", "right", "left", "top"],
    ["top", "right"],
    ["left", "right"],
    ["bottom", "right"],
    ["left", "bottom"],
    [],
];

/** Finds the lines where a grid from sampleGrid crosses the level. Returns pairs of points: x1, y1, x2, y2, ... */
export function marchingSquares(values: Float64Array, level: number, { x, y }: Bounds, steps: number): number[] {
    const segments: number[] = [];
    const valueAt = (i: number, j: number) => values[j * (steps + 1) + i];

    for (let j = 0; j < steps; j++) {
        for (let i = 0; i < steps; i++) {
            const corners = [valueAt(i, j), valueAt(i + 1, j), valueAt(i + 1, j + 1), valueAt(i, j + 1)];
            if (!corners.every(Number.isFinite)) continue;

            const index = corners.reduce((sum, value, corner) => sum + (value > level ? 2 ** corner : 0), 0);
            for (const side of cases[index]) {
                const { from, to } = sides[side];
                const start = valueAt(i + from[0], j + from[1]);
                const end = valueAt(i + to[0], j + to[1]);
                const share = (level - start) / (end - start);
                segments.push(
                    positionAt(x, i + from[0] + share * (to[0] - from[0]), steps),
                    positionAt(y, j + from[1] + share * (to[1] - from[1]), steps),
                );
            }
        }
    }
    return segments;
}
