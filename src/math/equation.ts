import { derivatives, parseExpression, subtract, toFunction, toTex, uses, type Fn } from "./expression";

export interface Equation {
    /** What the user typed */
    text: string;
    tex: string;
    /**
     * "explicit": z is given by value(x, y), such as z=x^2.
     * "implicit": the surface is every point where value(x, y, z) is 0, such as x^2+y^2+z^2=16.
     */
    type: "explicit" | "implicit";
    value: Fn;
    /** The derivatives of value by x and y, and by z if implicit. Undefined if they can't be calculated. */
    slopes: Fn[] | undefined;
}

export function parseEquation(text: string): Equation {
    if (!text.trim()) throw new Error("Type an equation, such as z=x^2-y^2.");

    // Splits at =, but not inside >=, <= or !=
    const sides = text.split(/(?<![<>!])=/);
    if (sides.length > 2) throw new Error("Use only one = sign.");
    // Without an = sign, sin(x) means z=sin(x).
    const [leftText, rightText] = sides.length === 2 ? sides : ["z", text];
    const right = parseExpression(rightText);

    if (["z", "f(x,y)"].includes(leftText.replace(/\s/g, "")) && !uses(right, "z")) {
        return {
            text,
            tex: `${leftText}=${toTex(right)}`,
            type: "explicit",
            value: toFunction(right),
            slopes: derivatives(right, ["x", "y"]),
        };
    }

    if (sides.length === 1) throw new Error("An equation that uses z needs an = sign.");
    const left = parseExpression(leftText);
    const difference = subtract(left, right);
    return {
        text,
        tex: `${toTex(left)}=${toTex(right)}`,
        type: "implicit",
        value: toFunction(difference),
        slopes: derivatives(difference, ["x", "y", "z"]),
    };
}
