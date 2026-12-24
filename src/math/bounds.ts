import { parseNumbers, type Fn } from "./expression";

export interface Range {
    /** What the user typed, such as "[-5, 5]" */
    text: string;
    min: number;
    max: number;
}

export interface Bounds {
    x: Range;
    y: Range;
    z: Range;
}

export type Point = [x: number, y: number, z: number];

export function parseRange(text: string): Range {
    const numbers = parseNumbers(text.trim().replace(/^\[|\]$/g, ""));
    if (numbers.length !== 2) throw new Error("Type a start and an end, such as [-5, 5].");
    const [min, max] = numbers;
    if (min >= max) throw new Error("The start must be smaller than the end.");
    return { text, min, max };
}

/**
 * The position after `step` of `steps` equal steps along a range.
 * Loops count whole steps and use this, because adding up decimals can give one step too many.
 * Positions on both sides of 0 are exact opposites. Otherwise 1/(x+y) would be huge instead of undefined where x=-y.
 */
export function positionAt({ min, max }: Range, step: number, steps: number): number {
    return (min * (steps - step) + max * step) / steps;
}

/** The values of f on a grid with steps + 1 points per side. The value at (i, j) is at index j * (steps + 1) + i. */
export function sampleGrid(f: Fn, { x, y }: Bounds, steps: number): Float64Array {
    const values = new Float64Array((steps + 1) ** 2);
    let index = 0;
    for (let j = 0; j <= steps; j++) {
        for (let i = 0; i <= steps; i++) {
            values[index++] = f(positionAt(x, i, steps), positionAt(y, j, steps));
        }
    }
    return values;
}
