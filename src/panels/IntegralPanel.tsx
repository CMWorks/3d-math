import { useState } from "react";

import type { Bounds } from "../math/bounds";
import type { Equation } from "../math/equation";
import { integrate, type Integral, type Method } from "../math/integral";
import { round } from "../math/numbers";
import { Checkbox, Choice, Slider } from "./inputs";

/** The number of boxes per side for the more exact volume. Too many to draw. */
const FINE = 2000;

export interface IntegralOptions {
    showBoxes: boolean;
    /** The number of boxes per side */
    n: number;
    method: Method;
}

interface Props {
    equation: Equation;
    bounds: Bounds;
    integral: Integral;
    options: IntegralOptions;
    onOptionsChange: (options: IntegralOptions) => void;
}

export function IntegralPanel({ equation, bounds, integral, options, onOptionsChange }: Props) {
    // Remembers which integral it belongs to, so that it disappears when anything changes.
    const [fine, setFine] = useState<{ result: Integral; replaces: Integral }>();
    const [isCalculating, setIsCalculating] = useState(false);

    if (equation.type === "implicit") {
        return (
            <details className="panel">
                <summary>Volume</summary>
                <p>This only works for equations that start with z, such as z=x^2-y^2.</p>
            </details>
        );
    }

    const showsFine = fine?.replaces === integral;
    const { volume, absoluteVolume, average, hasGaps } = showsFine ? fine.result : integral;
    const perSide = showsFine ? FINE : options.n;

    function calculateFine() {
        setIsCalculating(true);
        // Waits a moment so that the button can change first. The calculation takes about a second.
        setTimeout(() => {
            setFine({ result: integrate(equation.value, bounds, FINE, options.method), replaces: integral });
            setIsCalculating(false);
        }, 50);
    }

    return (
        <details className="panel">
            <summary>Volume</summary>
            <Checkbox
                label="Show boxes"
                checked={options.showBoxes}
                onChange={(showBoxes) => onOptionsChange({ ...options, showBoxes })}
            />
            <Slider
                label="Boxes per side"
                min={2}
                max={100}
                value={options.n}
                onChange={(n) => onOptionsChange({ ...options, n })}
            />
            <Choice
                label="Measure height at"
                options={{ midpoint: "Midpoint", "bottom-left": "Bottom left", "top-right": "Top right" }}
                value={options.method}
                onChange={(method) => onOptionsChange({ ...options, method })}
            />
            <p>
                With {perSide} × {perSide} boxes:
            </p>
            <dl aria-live="polite">
                <dt>Volume</dt>
                <dd>{round(volume, 4)}</dd>
                <dt>Absolute volume</dt>
                <dd>{round(absoluteVolume, 4)}</dd>
                <dt>Average value</dt>
                <dd>{round(average, 4)}</dd>
            </dl>
            {hasGaps && <p>The function has no value in part of this range. That part counts as 0.</p>}
            <button type="button" onClick={calculateFine} disabled={isCalculating || showsFine}>
                {isCalculating ? "Calculating…" : `Calculate with ${FINE} × ${FINE}`}
            </button>
        </details>
    );
}
