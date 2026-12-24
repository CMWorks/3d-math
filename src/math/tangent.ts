import type { Point } from "./bounds";
import type { Equation } from "./equation";
import { parseNumbers } from "./expression";
import { round } from "./numbers";

export interface Tangent {
    /** The point as the user typed it, or rounded if they pointed at the surface */
    text: string;
    point: Point;
    /** Points straight out of the surface. */
    normal: Point;
    /** The equation of the tangent plane, such as z=0.54x+0.54y+0.6 */
    tex: string;
}

/** Reads "x, y" for an explicit equation and "x, y, z" for an implicit one. */
export function parseTangent(equation: Equation, text: string): Tangent {
    const [x, y, z = NaN] = parseNumbers(text);
    if (equation.type === "implicit" && Number.isNaN(z)) throw new Error("Type x, y and z, such as 1, 2, 3.");
    if (y === undefined) throw new Error("Type x and y, such as 1, 2.");
    return { ...tangentAt(equation, [x, y, z]), text };
}

export function tangentAt(equation: Equation, near: Point): Tangent {
    if (!equation.slopes) throw new Error("The tangent plane of this function can't be calculated.");

    const [x, y] = near;
    const point: Point =
        equation.type === "explicit"
            ? [x, y, equation.value(x, y)]
            : moveToSurface(equation.value, equation.slopes, near);
    if (!point.every(Number.isFinite)) {
        throw new Error(
            equation.type === "explicit"
                ? "The surface has no point here."
                : "No point of the surface was found from here. Try a point closer to it.",
        );
    }

    const slopes = equation.slopes.map((slope) => slope(...point));
    const normal: Point =
        equation.type === "explicit" ? [-slopes[0], -slopes[1], 1] : [slopes[0], slopes[1], slopes[2]];
    const length = Math.hypot(...normal);
    if (!Number.isFinite(length) || length === 0) throw new Error("No tangent plane was found at this point.");

    const coordinates = equation.type === "explicit" ? [x, y] : point;
    const text = coordinates.map((value) => round(value)).join(", ");
    return { text, point, normal, tex: planeTex(normal, point) };
}

/** Follows the slope from a nearby point until it reaches the surface, using Newton's method. */
function moveToSurface(value: Equation["value"], slopes: NonNullable<Equation["slopes"]>, start: Point): Point {
    let point = start;
    for (let i = 0; i < 50; i++) {
        const height = value(...point);
        if (height === 0) return point;
        const [sx, sy, sz] = slopes.map((slope) => slope(...point));
        const steepness = Math.hypot(sx, sy, sz);
        const distance = height / steepness;
        // Rounding can keep the height of steep surfaces from ever reaching 0, so a tiny distance is enough.
        if (Math.abs(distance) < 1e-9 * (1 + Math.hypot(...point))) return point;
        const scale = distance / steepness;
        point = [point[0] - scale * sx, point[1] - scale * sy, point[2] - scale * sz];
    }
    return [NaN, NaN, NaN];
}

function planeTex([nx, ny, nz]: Point, [x, y, z]: Point): string {
    const isVertical = Math.abs(nz) < 1e-6 * Math.hypot(nx, ny);
    if (isVertical) {
        const largest = Math.abs(nx) > Math.abs(ny) ? nx : ny;
        return `${sumTex(nx / largest, ny / largest, 0)}=${round((nx * x + ny * y) / largest)}`;
    }
    // Every point of the plane has the same nx*x + ny*y + nz*z.
    const total = nx * x + ny * y + nz * z;
    return `z=${sumTex(-nx / nz, -ny / nz, total / nz)}`;
}

/** Writes a*x + b*y + c without needless parts: sumTex(1, 0, -2) is "x-2". */
function sumTex(a: number, b: number, c: number): string {
    const parts = [
        { value: round(a), name: "x" },
        { value: round(b), name: "y" },
        { value: round(c), name: "" },
    ]
        .filter(({ value }) => value !== 0)
        .map(({ value, name }) => {
            const size = Math.abs(value);
            return `${value < 0 ? "-" : "+"}${size === 1 && name ? "" : size}${name}`;
        });
    return parts.join("").replace(/^\+/, "") || "0";
}
