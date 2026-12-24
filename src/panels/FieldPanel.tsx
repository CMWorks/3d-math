import { parseGradient, parseVectorField, type VectorField } from "../math/vectorField";
import { Checkbox, Choice, MathInput, Slider } from "./inputs";

export interface FieldOptions {
    show: boolean;
    source: "vectors" | "gradient";
    vectors: VectorField;
    gradient: VectorField;
    drawAs: "arrows" | "heat-map";
    /** Arrows per side for 2D fields */
    density: number;
    sameLength: boolean;
}

interface Props {
    options: FieldOptions;
    onOptionsChange: (options: FieldOptions) => void;
}

export function FieldPanel({ options, onOptionsChange }: Props) {
    const is3D = options[options.source].parts.length === 3;

    return (
        <details className="panel">
            <summary>Vector field</summary>
            <Checkbox
                label="Show field"
                checked={options.show}
                onChange={(show) => onOptionsChange({ ...options, show })}
            />
            <Choice
                label="Field"
                options={{ vectors: "Vectors", gradient: "Gradient of a function" }}
                value={options.source}
                onChange={(source) => onOptionsChange({ ...options, source })}
            />
            {options.source === "vectors" ? (
                <MathInput
                    key="vectors"
                    label="Vector at each point"
                    text={options.vectors.text}
                    parse={parseVectorField}
                    onChange={(vectors) => onOptionsChange({ ...options, vectors })}
                    hint="Such as <y, x> or <y, z, x>"
                />
            ) : (
                <MathInput
                    key="gradient"
                    label="f(x, y)"
                    text={options.gradient.text}
                    parse={parseGradient}
                    onChange={(gradient) => onOptionsChange({ ...options, gradient })}
                />
            )}
            <Choice
                label="Draw as"
                options={{ arrows: "Arrows", "heat-map": "Heat map" }}
                value={options.drawAs}
                onChange={(drawAs) => onOptionsChange({ ...options, drawAs })}
            />
            {options.drawAs === "heat-map" && is3D && (
                <p className="error" role="alert">
                    A heat map only works for fields without z.
                </p>
            )}
            {options.drawAs === "arrows" && (
                <>
                    <Slider
                        label="Density"
                        min={1}
                        max={100}
                        value={options.density}
                        onChange={(density) => onOptionsChange({ ...options, density })}
                    />
                    <Checkbox
                        label="Same length for all arrows"
                        checked={options.sameLength}
                        onChange={(sameLength) => onOptionsChange({ ...options, sameLength })}
                    />
                </>
            )}
        </details>
    );
}
