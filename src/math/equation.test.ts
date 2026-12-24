import { describe, expect, test } from "vitest";

import { parseEquation } from "./equation";

describe("parseEquation", () => {
    test.each(["z=x^2+y", "z = x^2 + y", " z =x^2+y ", "f(x,y)=x^2+y", "f(x, y) = x^2+y", "x^2+y"])(
        "reads %j as a height for every x and y",
        (text) => {
            const equation = parseEquation(text);
            expect(equation.type).toBe("explicit");
            expect(equation.value(3, 1)).toBe(10);
            expect(equation.slopes?.map((slope) => slope(3, 1))).toEqual([6, 1]);
        },
    );

    test.each(["x^2+y^2+z^2=16", "y=x^2", "z=x+z", "x^2+y^2=z"])("reads %j as an implicit surface", (text) => {
        expect(parseEquation(text).type).toBe("implicit");
    });

    test("an implicit equation is 0 on its surface", () => {
        const sphere = parseEquation("x^2 + y^2 + z^2 = 16");
        expect(sphere.value(0, 0, 4)).toBe(0);
        expect(sphere.value(0, 0, 5)).toBe(9);
    });

    test("ln is the natural logarithm", () => {
        const { value, slopes } = parseEquation("z=2ln(x)");
        expect(value(Math.E, 0)).toBeCloseTo(2);
        expect(slopes?.[0](4, 0)).toBe(0.5);
    });

    test("comparisons are 1 or 0", () => {
        const { value } = parseEquation("z=x>=0");
        expect([value(-1, 0), value(0, 0)]).toEqual([0, 1]);
    });

    test.each([
        "z=(x-20)!",
        "z=nthRoot(x-3,2)",
        "z=1/(x-1)",
        "z=(x+1)(y+1)",
        "z=2(x+1)",
        "z=atan2(y,x)",
        "z=x>0 ? 1 : y",
        "z=(x>2)*sqrt(x-2)",
        "z=atan2(sqrt(x-2),y)",
    ])("accepts %j", (text) => {
        expect(parseEquation(text).type).toBe("explicit");
    });

    test.each([
        ["z=(x^2)^(1/2)", -2, -1],
        ["z=(x^2)^(3/2)", -2, -12],
        ["z=cbrt(x)", -8, 1 / 12],
        ["z=nthRoot(x,3)", -8, 1 / 12],
        ["z=x^3", 0, 0],
    ])("the slope of %s is right at x=%d", (text, x, slope) => {
        expect(parseEquation(text).slopes?.[0](x, 0)).toBeCloseTo(slope);
    });

    test.each(["z=sqrt(x)", "z=abs(sqrt(x))"])("%s is NaN where it has no real value", (text) => {
        const { value } = parseEquation(text);
        expect(value(-1, 0)).toBeNaN();
        expect(value(4, 0)).toBe(2);
    });

    test("functions without a known derivative can still be drawn", () => {
        const equation = parseEquation("z=floor(x)");
        expect(equation.value(1.5, 0)).toBe(1);
        expect(equation.slopes).toBeUndefined();
    });

    test.each([
        ["", "Type an equation, such as z=x^2-y^2."],
        ["z=sin(", "This can't be read: unexpected end of expression."],
        ["z=", "Something is missing here."],
        ["z==x", "Use only one = sign."],
        ["z=xy", '"xy" is not a known name. To multiply, type x*y.'],
        ["z=foo(x)", '"foo" is not a known name.'],
        ["x^2+y^2+z^2", "An equation that uses z needs an = sign."],
        ["z=x(y+1)", "To multiply, type x*(y + 1)."],
        ["z=pi(x+1)", "To multiply, type pi*(x + 1)."],
        ["z=2e(x+1)", "To multiply, type e*(x + 1)."],
        ["z=PI(x+1)", "To multiply, type PI*(x + 1)."],
        ["z=atan2(y)", "This can't be read: too few arguments in function atan2."],
        ["z=sin x", "Put brackets right after sin, such as sin(x) or sin(x)^2."],
        ["z=sin^2(x)", "Put brackets right after sin, such as sin(x) or sin(x)^2."],
        ["z=ln x", "Put brackets right after ln, such as ln(x) or ln(x)^2."],
        ["z=xln(x)", '"xln" is not a known name.'],
        ["z=lnx", '"lnx" is not a known name.'],
        ["z=valueOf(x)", '"valueOf" is not a known name.'],
        ["z=sin(x,y)", "This can't be read: too many arguments in function sin."],
        ["z=1:100000", '":" can\'t be used here.'],
    ])("explains what is wrong with %j", (text, message) => {
        expect(() => parseEquation(text)).toThrow(message);
    });
});
