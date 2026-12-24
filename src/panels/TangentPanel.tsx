import type { Equation } from "../math/equation";
import { round } from "../math/numbers";
import { parseTangent, type Tangent } from "../math/tangent";
import { Formula } from "./Formula";
import { Checkbox, MathInput } from "./inputs";

export interface TangentOptions {
    /** Moves the point to wherever the user points at the surface */
    followPointer: boolean;
    showCurves: boolean;
}

interface Props {
    equation: Equation;
    tangent: Tangent | undefined;
    onTangentChange: (tangent: Tangent | undefined) => void;
    onClear: () => void;
    /** Goes up when the point changes in another way than by typing */
    resets: number;
    /** Why there is no tangent plane where the user pointed */
    pointerError: string;
    /** False while there is no surface to point at */
    canFollow: boolean;
    options: TangentOptions;
    onOptionsChange: (options: TangentOptions) => void;
}

export function TangentPanel(props: Props) {
    const { equation, tangent, onTangentChange, onClear, resets, pointerError, canFollow, options, onOptionsChange } =
        props;
    const isExplicit = equation.type === "explicit";

    return (
        <details className="panel">
            <summary>Tangent plane</summary>
            <MathInput
                label={isExplicit ? "Point (x, y)" : "Point (x, y, z)"}
                text={tangent?.text ?? ""}
                parse={(text) => (text.trim() ? parseTangent(equation, text) : undefined)}
                onChange={onTangentChange}
                resets={resets}
                hint={isExplicit ? "Such as 1, 2" : "Such as 1, 2, 3. It moves onto the surface."}
            />
            <Checkbox
                label="Follow the pointer or finger"
                checked={options.followPointer}
                onChange={(followPointer) => onOptionsChange({ ...options, followPointer })}
            />
            {options.followPointer && !canFollow && <p className="hint">This only works while the surface is shown.</p>}
            {options.followPointer && pointerError && (
                <p className="error" role="alert">
                    {pointerError}
                </p>
            )}
            {isExplicit && (
                <Checkbox
                    label="Show curves along x and y"
                    checked={options.showCurves}
                    onChange={(showCurves) => onOptionsChange({ ...options, showCurves })}
                />
            )}
            {tangent && (
                <>
                    <dl>
                        <dt>Point</dt>
                        <dd>{tangent.point.map((value) => round(value, 4)).join(", ")}</dd>
                        <dt>Tangent plane</dt>
                        <dd className="formula">
                            <Formula tex={tangent.tex} />
                        </dd>
                    </dl>
                    <button type="button" onClick={onClear}>
                        Clear
                    </button>
                </>
            )}
        </details>
    );
}
