import { describe, expect, test } from "vitest";

import { testBounds } from "./testBounds";
import { parseGradient, parseVectorField, sampleField } from "./vectorField";

const valueAt = (field: ReturnType<typeof parseGradient>, x: number, y: number, z?: number) =>
    field.parts.map((part) => part(x, y, z));

describe("vector fields", () => {
    test("reads 2D and 3D fields", () => {
        expect(valueAt(parseVectorField("<y^2-y, x^2-y>"), 2, 3)).toEqual([6, 1]);
        expect(valueAt(parseVectorField("<z, x, y>"), 1, 2, 3)).toEqual([3, 1, 2]);
        expect(valueAt(parseVectorField("<atan2(y,x), x>"), 1, 0)).toEqual([0, 1]);
        expect(valueAt(parseVectorField("(y, x)"), 1, 2)).toEqual([2, 1]);
        expect(valueAt(parseVectorField("(x+y), (x-y)"), 1, 2)).toEqual([3, -1]);
    });

    test("the gradient uses the derivative by each variable", () => {
        expect(valueAt(parseGradient("x^2*y"), 3, 2)).toEqual([12, 9]);
        expect(valueAt(parseGradient("ln(x)+y*z"), 2, 3, 4)).toEqual([0.5, 4, 3]);
    });

    test.each(["x^2+y^2", "z=x^2+y^2", "f(x, y) = x^2+y^2", "g(x,y)=x^2+y^2"])("reads the function %j", (text) => {
        expect(valueAt(parseGradient(text), 1, 2)).toEqual([2, 4]);
    });

    test("there is no gradient where the function has no value", () => {
        expect(valueAt(parseGradient("ln(x)"), -1, 0)).toEqual([NaN, NaN]);
        const positions = sampleField(parseGradient("ln(x)"), testBounds, 10).map((sample) => sample.position[0]);
        expect(Math.min(...positions)).toBeGreaterThan(0);
        expect(positions).toHaveLength(50);
    });

    test("samples are in the middle of the cells of each axis", () => {
        const positions = sampleField(parseVectorField("<z, x, y>"), testBounds, 2).map((sample) => sample.position);
        expect(positions[0]).toEqual([-2.5, -1, -1.25]);
        expect(positions[7]).toEqual([2.5, 5, 4.25]);
    });

    test("strength goes from 0 for the shortest vector to 1 for the longest", () => {
        const strengths = sampleField(parseVectorField("<x+5, 0>"), testBounds, 2).map((sample) => sample.strength);
        expect(strengths).toEqual([0, 1, 0, 1]);
    });

    test("every vector of a constant field is the longest", () => {
        const strengths = sampleField(parseGradient("x+y"), testBounds, 2).map((sample) => sample.strength);
        expect(strengths).toEqual([1, 1, 1, 1]);
    });

    test.each([
        ["<sin x, y>", "Put brackets right after sin, such as sin(x) or sin(x)^2."],
        ["<x>", "Type two or three parts, such as <y, x>."],
        ["<z, x>", "A field that uses z needs three parts, such as <y, z, x>."],
    ])("explains what is wrong with %s", (text, message) => {
        expect(() => parseVectorField(text)).toThrow(message);
    });
});
