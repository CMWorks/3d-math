import { describe, expect, test } from "vitest";

import { sampleGrid } from "./bounds";
import { parseEquation } from "./equation";
import { marchingCubes } from "./marchingCubes";
import { contourLines, marchingSquares } from "./marchingSquares";
import { extent } from "./numbers";
import { calculateShape, isEmpty } from "./shape";
import { testBounds } from "./testBounds";

/** Splits x, y, z, x, y, z, ... into points of the given size. */
function toPoints(numbers: number[], size: number): number[][] {
    return Array.from({ length: numbers.length / size }, (_, i) => numbers.slice(i * size, (i + 1) * size));
}

describe("marchingSquares", () => {
    test("finds an ellipse", () => {
        const values = sampleGrid((x, y) => x * x + 4 * y * y, testBounds, 60);
        const points = toPoints(marchingSquares(values, 16, testBounds, 60), 2);
        expect(points.length).toBeGreaterThan(50);
        for (const [x, y] of points) expect(Math.hypot(x, 2 * y)).toBeCloseTo(4, 1);
    });

    test.each([1, -1])("a saddle gives two separate lines", (sign) => {
        const values = Float64Array.from([1, -1, -1, 1], (value) => value * sign);
        expect(marchingSquares(values, 0, testBounds, 1)).toHaveLength(2 * 4);
    });
});

describe("contourLines", () => {
    test.each([
        ["z=x+2*y", 20, (x: number, y: number, z: number) => x + 2 * y - z],
        ["x^2+y^2+z^2=9", 11, (x: number, y: number, z: number) => Math.hypot(x, y, z) - 3],
    ])("of %s are on the surface", (text, count, distance) => {
        const lines = contourLines(parseEquation(text), testBounds, count);
        expect(lines.length).toBeGreaterThan(4);
        for (const { height, segments } of lines) {
            for (const [x, y] of toPoints(segments, 2)) expect(distance(x, y, height)).toBeCloseTo(0, 1);
        }
    });
});

describe("marchingCubes", () => {
    test("makes a sphere without holes", () => {
        const points = toPoints(
            marchingCubes((x, y, z = 0) => x * x + y * y + z * z - 9, testBounds, 15),
            3,
        );
        for (const point of points) expect(Math.hypot(...point)).toBeCloseTo(3, 0);

        // Without holes, every edge belongs to exactly two triangles.
        const corners = points.map((point) => point.map((value) => value.toFixed(6)).join());
        const edges = new Map<string, number>();
        for (let i = 0; i < corners.length; i += 3) {
            const [a, b, c] = corners.slice(i, i + 3);
            for (const edge of [
                [a, b],
                [b, c],
                [c, a],
            ]) {
                const key = edge.sort().join(" ");
                edges.set(key, (edges.get(key) ?? 0) + 1);
            }
        }
        expect(new Set(edges.values())).toEqual(new Set([2]));
    });
});

describe("calculateShape", () => {
    test("an implicit surface fills the range of each axis and stays inside it", () => {
        const shape = calculateShape(parseEquation("x=y/2"), testBounds, 50);
        if (shape.type !== "triangles") throw new Error("Expected triangles");
        const points = toPoints(shape.triangles, 3);
        const [x, y, z] = [0, 1, 2].map((axis) => extent(points.map((point) => point[axis])));
        expect([x.min, x.max, y.min, y.max, z.min, z.max].map((value) => value.toFixed(6))).toEqual(
            [-2, 4, -4, 8, -4, 7].map((value) => value.toFixed(6)),
        );
    });

    test("1/(x+y) has no spikes where x+y is 0", () => {
        const bounds = { ...testBounds, y: testBounds.x };
        const shape = calculateShape(parseEquation("z=1/(x+y)"), bounds, 50);
        if (shape.type !== "heights") throw new Error("Expected heights");
        expect(extent(shape.heights).max).toBeCloseTo(5);
    });

    test("knows when there is nothing to draw", () => {
        expect(isEmpty(calculateShape(parseEquation("z=sqrt(-1)"), testBounds, 10))).toBe(true);
        expect(isEmpty(calculateShape(parseEquation("x^2+y^2+z^2=-1"), testBounds, 10))).toBe(true);
        expect(isEmpty(calculateShape(parseEquation("z=sqrt(x)"), testBounds, 10))).toBe(false);
    });
});
