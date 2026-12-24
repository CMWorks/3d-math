import { parseRange, type Bounds } from "../math/bounds";
import { parseEquation, type Equation } from "../math/equation";
import type { ColorMode } from "../scene/surface";
import { Choice, MathInput, Slider } from "./inputs";

export interface GraphOptions {
    show: "surface" | "contours" | "nothing";
    resolution: number;
    colors: ColorMode;
    tint: string;
}

interface Props {
    equation: Equation;
    onEquationChange: (equation: Equation) => void;
    bounds: Bounds;
    onBoundsChange: (bounds: Bounds) => void;
    options: GraphOptions;
    onOptionsChange: (options: GraphOptions) => void;
    /** True if there is nothing to draw */
    isEmpty: boolean;
}

export function EquationPanel(props: Props) {
    const { equation, onEquationChange, bounds, onBoundsChange, options, onOptionsChange, isEmpty } = props;

    return (
        <section className="panel" aria-label="Equation">
            <MathInput
                label="Equation"
                text={equation.text}
                parse={parseEquation}
                onChange={onEquationChange}
                hint="Such as z=x^2-y^2 or x^2+y^2+z^2=16"
                problem={
                    isEmpty &&
                    (equation.type === "explicit"
                        ? "This equation has no points in this range."
                        : "No points were found in this range. A higher resolution may help.")
                }
            />

            <div className="ranges">
                {(["x", "y", "z"] as const).map((axis) => (
                    <MathInput
                        key={axis}
                        label={<span className={`axis-${axis}`}>{axis} range</span>}
                        text={bounds[axis].text}
                        parse={parseRange}
                        onChange={(range) => onBoundsChange({ ...bounds, [axis]: range })}
                    />
                ))}
            </div>

            <Choice
                label="Show"
                options={{ surface: "Surface", contours: "Contour lines", nothing: "Nothing" }}
                value={options.show}
                onChange={(show) => onOptionsChange({ ...options, show })}
            />
            <Slider
                label="Resolution"
                min={1}
                max={500}
                value={options.resolution}
                onChange={(resolution) => onOptionsChange({ ...options, resolution })}
            />

            {equation.type === "explicit" && options.show === "surface" && (
                <div className="colors">
                    <div className="field">
                        <label htmlFor="colors">Colors</label>
                        <select
                            id="colors"
                            value={options.colors}
                            onChange={(event) =>
                                onOptionsChange({ ...options, colors: event.target.value as ColorMode })
                            }
                        >
                            <option value="rainbow">Rainbow</option>
                            <option value="blue">Blue</option>
                            <option value="white">White</option>
                            <option value="green">Green bands</option>
                        </select>
                    </div>
                    {options.colors === "rainbow" && (
                        <div className="field">
                            <label htmlFor="tint">Tint</label>
                            <input
                                id="tint"
                                type="color"
                                value={options.tint}
                                onChange={(event) => onOptionsChange({ ...options, tint: event.target.value })}
                            />
                        </div>
                    )}
                </div>
            )}
        </section>
    );
}
