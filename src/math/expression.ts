import { all, create, type MathNode } from "mathjs";

const math = create(all);
math.import({ ln: math.log });
// The usual abs would give abs(sqrt(x)) a value for negative x, because math.js has complex numbers.
math.import({ abs: math.typed("abs", { number: Math.abs }) }, { override: true });

// Gives real roots of negative numbers. Only for derivatives, because z=x^y would be drawn with random gaps and jumps.
const realMath = create(all, { predictable: true });

export type Variable = "x" | "y" | "z";

const variables = ["x", "y", "z"];

/** Returns NaN where the formula has no real value, such as sqrt(-1). */
export type Fn = (x: number, y: number, z?: number) => number;

/** Every error thrown here is shown to the user as it is. */
export function parseExpression(text: string): MathNode {
    if (!text.trim()) throw new Error("Something is missing here.");

    let node: MathNode;
    try {
        node = math.parse(text);
    } catch (error) {
        throw unreadable(error);
    }
    node.traverse(checkPart);
    // math.js only knows the derivative of ln(x) by the name log(x).
    node = node.transform((part) => (isNamed(part, "ln") ? new math.SymbolNode("log") : part));

    try {
        node.compile().evaluate(new Map(variables.map((name) => [name, 1])));
    } catch (error) {
        // Finds mistakes such as sin(x, y). Other errors only mean that there is no value at 1, such as for (x-3)!
        if (/^Too (few|many) arguments/.test((error as Error).message)) throw unreadable(error);
    }
    return node;
}

function unreadable(error: unknown): Error {
    // Leaves out details at the end, such as (char 5).
    const reason = (error as Error).message
        .replace(/ \(.*\)$/, "")
        .replace("End of matrix ] expected", "Check the commas and brackets");
    return new Error(`This can't be read: ${reason.charAt(0).toLowerCase()}${reason.slice(1)}.`);
}

/** Refuses parts of a formula that math.js accepts but can't calculate. */
function checkPart(part: MathNode, path: string) {
    if (math.isRangeNode(part)) throw new Error('":" can\'t be used here.');
    if (math.isFunctionNode(part)) {
        // x(y+1) and pi(y+1) look like functions to math.js.
        const { name } = part.fn;
        if (variables.includes(name) || typeof math[name as keyof typeof math] === "number") {
            throw new Error(`To multiply, type ${name}*(${part.args.join(", ")}).`);
        }
    }
    if (!math.isSymbolNode(part) || variables.includes(part.name)) return;

    const { name } = part;
    if (!Object.hasOwn(math, name)) {
        const hint = /^[xyz]+$/.test(name) ? ` To multiply, type ${[...name].join("*")}.` : "";
        throw new Error(`"${name}" is not a known name.${hint}`);
    }
    if (path !== "fn" && typeof math[name as keyof typeof math] === "function") {
        throw new Error(`Put brackets right after ${name}, such as ${name}(x) or ${name}(x)^2.`);
    }
}

function isNamed(node: MathNode, name: string): boolean {
    return math.isSymbolNode(node) && node.name === name;
}

export function uses(node: MathNode, variable: Variable): boolean {
    return node.filter((part) => isNamed(part, variable)).length > 0;
}

/** Reads expressions separated by commas. Commas inside a function, such as atan2(y,x), are left alone. */
export function parseList(text: string): MathNode[] {
    const list = parseExpression(`[${removeBrackets(text.trim())}]`);
    if (!math.isArrayNode(list)) throw new Error("Put commas between the parts.");
    return list.items;
}

/** Removes brackets around a whole list, as in (1, 2), but not around its parts, as in (1), (2). */
function removeBrackets(text: string): string {
    let depth = 0;
    const end = [...text].findIndex((character) => {
        if (character === "(") depth++;
        if (character === ")") depth--;
        return depth === 0;
    });
    return end > 0 && end === text.length - 1 ? text.slice(1, -1) : text;
}

/** Reads numbers separated by commas. Each can be a formula, such as 2*pi. */
export function parseNumbers(text: string): number[] {
    return parseList(text).map((node) => {
        const value = toFunction(node)(NaN, NaN, NaN);
        if (!Number.isFinite(value)) throw new Error(`"${node}" is not a number.`);
        return value;
    });
}

export function subtract(left: MathNode, right: MathNode): MathNode {
    return new math.OperatorNode("-", "subtract", [left, right]);
}

export function toFunction(node: MathNode): Fn {
    const code = node.compile();
    const scope = new Map<Variable, number>();
    return (x, y, z = NaN) => {
        scope.set("x", x).set("y", y).set("z", z);
        try {
            const value: unknown = code.evaluate(scope);
            // Comparisons such as x>0 give true or false, which are drawn as 1 and 0.
            return typeof value === "number" || typeof value === "boolean" ? Number(value) : NaN;
        } catch {
            return NaN;
        }
    };
}

/** How fast the formula changes along each variable. Undefined for functions such as floor(x), which math.js can't do. */
export function derivatives(node: MathNode, by: Variable[]): Fn[] | undefined {
    try {
        // Simplifying would turn the derivative of (x^2)^(1/2) into 1, which is wrong for negative x.
        return by.map((variable) => toFunction(realMath.derivative(node, variable, { simplify: false })));
    } catch {
        return undefined;
    }
}

export function toTex(node: MathNode): string {
    // Removes the space that TeX leaves between a function and its brackets.
    return node.toTex({ parenthesis: "keep", implicit: "hide" }).replaceAll("\\left(", "\\mathopen{}\\left(");
}
