import { describe, expect, test } from "vitest";

import { parseEquation } from "./equation";
import { parseTangent, tangentAt } from "./tangent";

const sphere = parseEquation("x^2+y^2+z^2=16");

describe("tangents", () => {
    test("of a surface given by z", () => {
        const tangent = parseTangent(parseEquation("z=x^2+y"), "1, 2");
        expect(tangent.point).toEqual([1, 2, 3]);
        expect(tangent.tex).toBe("z=2x+y-1");
    });

    test("a point near an implicit surface moves onto it", () => {
        const { point, tex } = tangentAt(sphere, [0.1, 0, 3.8]);
        expect(Math.hypot(...point)).toBeCloseTo(4);
        expect(tex).toMatch(/^z=/);
    });

    test("vertical planes have no z in their equation", () => {
        expect(tangentAt(sphere, [4, 0, 0]).tex).toBe("x=4");
    });

    test.each([
        ["z=e^(x^2)", "4, 0", "x=4"],
        ["z=e^(x*y)", "4, 4", "x+y=8"],
        ["z=x^10", "5, 0", "x=5"],
    ])("the steep plane of %s at %s goes through the point", (equation, point, tex) => {
        expect(parseTangent(parseEquation(equation), point).tex).toBe(tex);
    });

    test("points on very steep implicit surfaces are found", () => {
        const { point } = tangentAt(parseEquation("x^12+y^12+z^12=4^12"), [3.9, 2, 1.5]);
        expect(point[0]).toBeCloseTo(4, 2);
    });

    test.each(["1, 2", "(1, 2)", "(1), (2)", "(1), sqrt(4)", "2-1, (1+1)"])("reads the point %j", (text) => {
        expect(parseTangent(parseEquation("z=x+y"), text).point).toEqual([1, 2, 3]);
    });

    test("keeps a typed point as it is and rounds one from the pointer", () => {
        expect(parseTangent(parseEquation("z=x+y"), "0.001, 1/3").text).toBe("0.001, 1/3");
        expect(tangentAt(parseEquation("z=x+y"), [1.234, 1 / 3, 0]).text).toBe("1.23, 0.33");
        expect(tangentAt(sphere, [4.1, 0, 0]).text).toBe("4, 0, 0");
    });

    test.each([
        ["z=floor(x)", "1, 1", "The tangent plane of this function can't be calculated."],
        ["z=sqrt(x)", "-1, 0", "The surface has no point here."],
        ["z=cos(sqrt(x^2+y^2))", "0, 0", "No tangent plane was found at this point."],
        ["z=abs(x)", "0, 0", "No tangent plane was found at this point."],
        ["z=x", "1", "Type x and y, such as 1, 2."],
        ["z=x", "1 2", "This can't be read: check the commas and brackets."],
        ["x^2+y^2+z^2=16", "1", "Type x, y and z, such as 1, 2, 3."],
        ["x^2+y^2+z^2=16", "1, 2", "Type x, y and z, such as 1, 2, 3."],
        ["x^2+y^2+z^2=16", "0, 0, 0", "No point of the surface was found from here. Try a point closer to it."],
        ["x^2+y^2=z^2", "0, 0, 0", "No tangent plane was found at this point."],
    ])("explains why %s has no tangent plane at %s", (equation, point, message) => {
        expect(() => parseTangent(parseEquation(equation), point)).toThrow(message);
    });
});
