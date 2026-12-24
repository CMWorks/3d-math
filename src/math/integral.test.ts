import { describe, expect, test } from "vitest";

import { integrate, type Method } from "./integral";
import { testBounds } from "./testBounds";

describe("integrate", () => {
    test("the volume under z=1 is the area of the region for every n", () => {
        for (let n = 2; n <= 100; n++) {
            const { volume, absoluteVolume, average } = integrate(() => 1, testBounds, n, "midpoint");
            expect(volume).toBeCloseTo(120, 8);
            expect(absoluteVolume).toBeCloseTo(120, 8);
            expect(average).toBeCloseTo(1, 8);
        }
    });

    // With two boxes per side, each is 5 wide and 6 deep, so moving half a box changes the height by 2.5 or 3.
    test.each<[Method, number, number]>([
        ["bottom-left", -300, -120],
        ["midpoint", 0, 240],
        ["top-right", 300, 600],
    ])("%s measures z=x and z=y at the right place", (method, volumeOfX, volumeOfY) => {
        expect(integrate((x) => x, testBounds, 2, method).volume).toBeCloseTo(volumeOfX, 8);
        expect(integrate((_x, y) => y, testBounds, 2, method).volume).toBeCloseTo(volumeOfY, 8);
    });

    test("absolute volume counts volume below zero as positive", () => {
        const { volume, absoluteVolume } = integrate((x) => x, testBounds, 10, "midpoint");
        expect(volume).toBeCloseTo(0, 8);
        expect(absoluteVolume).toBeCloseTo(300, 8);
    });

    test("gets close to the exact volume of a paraboloid", () => {
        expect(integrate((x, y) => x * x + y * y, testBounds, 100, "midpoint").volume).toBeCloseTo(2920, 0);
    });

    test("cells without a value count as 0", () => {
        const { volume, hasGaps } = integrate((x) => (x > 0 ? 1 : NaN), testBounds, 10, "midpoint");
        expect(volume).toBeCloseTo(60, 8);
        expect(hasGaps).toBe(true);
    });
});
