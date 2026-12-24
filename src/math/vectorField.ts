import { positionAt, type Bounds, type Point } from "./bounds";
import { derivatives, parseExpression, parseList, toFunction, toTex, uses, type Fn, type Variable } from "./expression";
import { extent } from "./numbers";

export interface VectorField {
    /** What the user typed */
    text: string;
    tex: string;
    /** One function for each direction: x and y, and z if the field is 3D. */
    parts: Fn[];
}

export interface FieldSample {
    position: Point;
    vector: Point;
    /** From 0 for the shortest vector in the field to 1 for the longest. */
    strength: number;
}

/** Reads a field such as <y, x> or <y, z, x>. */
export function parseVectorField(text: string): VectorField {
    const nodes = parseList(text.trim().replace(/^<|>$/g, ""));
    if (nodes.length !== 2 && nodes.length !== 3) throw new Error("Type two or three parts, such as <y, x>.");
    if (nodes.length === 2 && nodes.some((node) => uses(node, "z"))) {
        throw new Error("A field that uses z needs three parts, such as <y, z, x>.");
    }
    return { text, tex: `\\langle ${nodes.map(toTex).join(", ")}\\rangle`, parts: nodes.map(toFunction) };
}

/** The field that points uphill on f(x, y) or f(x, y, z). */
export function parseGradient(text: string): VectorField {
    // Also accepts z=... and f(x, y)=... with any letter for f
    const node = parseExpression(text.replace(/^\s*(z|\w\([^)]*\))\s*=/, ""));
    const variables: Variable[] = uses(node, "z") ? ["x", "y", "z"] : ["x", "y"];
    const slopes = derivatives(node, variables);
    if (!slopes) throw new Error("The gradient of this function can't be calculated.");

    // The derivative of ln(x) is 1/x, which also has values where ln(x) has none.
    const f = toFunction(node);
    const parts = slopes.map(
        (slope): Fn =>
            (x, y, z) =>
                Number.isFinite(f(x, y, z)) ? slope(x, y, z) : NaN,
    );
    return { text, tex: `f(${variables.join(",")})=${toTex(node)}`, parts };
}

/** The space between two samples, along the axis where they are closest. */
export function sampleSpacing({ parts }: VectorField, { x, y, z }: Bounds, perSide: number): number {
    const axes = parts.length === 3 ? [x, y, z] : [x, y];
    return Math.min(...axes.map(({ min, max }) => (max - min) / perSide));
}

/** Measures the field at the middle of every cell in a grid. Leaves out places where it has no value. */
export function sampleField({ parts }: VectorField, bounds: Bounds, perSide: number): FieldSample[] {
    const samples: FieldSample[] = [];
    const layers = parts.length === 3 ? perSide : 1;

    for (let k = 0; k < layers; k++) {
        for (let j = 0; j < perSide; j++) {
            for (let i = 0; i < perSide; i++) {
                const x = positionAt(bounds.x, i + 0.5, perSide);
                const y = positionAt(bounds.y, j + 0.5, perSide);
                const z = parts.length === 3 ? positionAt(bounds.z, k + 0.5, perSide) : 0;
                const [vx, vy, vz = 0] = parts.map((part) => part(x, y, z));
                const length = Math.hypot(vx, vy, vz);
                if (Number.isFinite(length)) {
                    samples.push({ position: [x, y, z], vector: [vx, vy, vz], strength: length });
                }
            }
        }
    }

    const { min, max } = extent(samples.map((sample) => sample.strength));
    for (const sample of samples) {
        // If every vector has the same length, they all count as the longest.
        sample.strength = max > min ? (sample.strength - min) / (max - min) : 1;
    }
    return samples;
}
