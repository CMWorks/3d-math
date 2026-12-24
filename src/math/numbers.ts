export function round(value: number, decimals = 2): number {
    // Adding 0 turns -0 into 0.
    return Number(value.toFixed(decimals)) + 0;
}

/** The smallest and largest value, ignoring NaN and Infinity. */
export function extent(values: Iterable<number>): { min: number; max: number } {
    let min = Infinity;
    let max = -Infinity;
    for (const value of values) {
        if (!Number.isFinite(value)) continue;
        if (value < min) min = value;
        if (value > max) max = value;
    }
    return { min, max };
}
