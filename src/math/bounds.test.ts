import { describe, expect, test } from "vitest";

import { parseRange, positionAt, sampleGrid } from "./bounds";
import { testBounds } from "./testBounds";

describe("parseRange", () => {
    test.each(["[-5, 5]", "-5, 5", "(-5, 5)", "[-10/2, sqrt(25)]"])("reads %j", (text) => {
        expect(parseRange(text)).toEqual({ text, min: -5, max: 5 });
    });

    test.each([
        ["[5]", "Type a start and an end, such as [-5, 5]."],
        ["[1, 2, 3]", "Type a start and an end, such as [-5, 5]."],
        ["[5, -5]", "The start must be smaller than the end."],
        ["[5, 5]", "The start must be smaller than the end."],
        ["[0, x]", '"x" is not a number.'],
        ["[-5][5]", "Put commas between the parts."],
    ])("explains what is wrong with %j", (text, message) => {
        expect(() => parseRange(text)).toThrow(message);
    });
});

test("positions on both sides of 0 are exact opposites", () => {
    const range = parseRange("[-5, 5]");
    for (let steps = 1; steps <= 100; steps++) {
        for (let i = 0; i <= steps; i++) {
            expect(positionAt(range, i, steps) + positionAt(range, steps - i, steps)).toBe(0);
        }
    }
});

test("sampleGrid goes along x first", () => {
    expect([...sampleGrid((x, y) => x + 10 * y, testBounds, 1)]).toEqual([-45, -35, 75, 85]);
});
