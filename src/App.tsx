import { useMemo, useState } from "react";

import { Graph } from "./Graph";
import { parseRange, type Bounds, type Point } from "./math/bounds";
import { parseEquation, type Equation } from "./math/equation";
import { integrate } from "./math/integral";
import { calculateShape, isEmpty } from "./math/shape";
import { tangentAt, type Tangent } from "./math/tangent";
import { parseGradient, parseVectorField } from "./math/vectorField";
import { EquationPanel, type GraphOptions } from "./panels/EquationPanel";
import { FieldPanel, type FieldOptions } from "./panels/FieldPanel";
import { Formula } from "./panels/Formula";
import { IntegralPanel, type IntegralOptions } from "./panels/IntegralPanel";
import { TangentPanel, type TangentOptions } from "./panels/TangentPanel";

const startEquation = parseEquation("z=sin(x)+sin(y)");

const startBounds: Bounds = { x: parseRange("[-5, 5]"), y: parseRange("[-5, 5]"), z: parseRange("[-5, 5]") };

const startField: FieldOptions = {
    show: false,
    source: "vectors",
    vectors: parseVectorField("<y^2-y, x^2-y>"),
    gradient: parseGradient("cos(x)+cos(y)"),
    drawAs: "arrows",
    density: 12,
    sameLength: false,
};

export function App() {
    const [equation, setEquation] = useState(startEquation);
    const [bounds, setBounds] = useState(startBounds);
    const [graph, setGraph] = useState<GraphOptions>({
        show: "surface",
        resolution: 50,
        colors: "rainbow",
        tint: "#000000",
    });
    const [tangent, setTangent] = useState<Tangent>();
    const [pointerError, setPointerError] = useState("");
    const [pointResets, setPointResets] = useState(0);
    const [tangentOptions, setTangentOptions] = useState<TangentOptions>({ followPointer: false, showCurves: false });
    const [integralOptions, setIntegralOptions] = useState<IntegralOptions>({
        showBoxes: false,
        n: 10,
        method: "midpoint",
    });
    const [field, setField] = useState(startField);

    const isExplicit = equation.type === "explicit";
    const shape = useMemo(
        () => calculateShape(equation, bounds, graph.resolution),
        [equation, bounds, graph.resolution],
    );
    const integral = useMemo(
        () => integrate(equation.value, bounds, integralOptions.n, integralOptions.method),
        [equation, bounds, integralOptions.n, integralOptions.method],
    );

    const boxes = isExplicit && integralOptions.showBoxes ? integral : undefined;
    // The boxes stand where the surface is, so they replace it.
    const showSurface = graph.show === "surface" && !boxes;

    function changeEquation(next: Equation) {
        setEquation(next);
        resetTangent(undefined);
    }

    function changeTangent(next: Tangent | undefined, error = "") {
        setTangent(next);
        setPointerError(error);
    }

    /** For changes that don't come from the point box, so that it doesn't keep unfinished text. */
    function resetTangent(next: Tangent | undefined, error?: string) {
        changeTangent(next, error);
        setPointResets((count) => count + 1);
    }

    function handlePoint(point: Point) {
        try {
            resetTangent(tangentAt(equation, point));
        } catch (error) {
            resetTangent(undefined, (error as Error).message);
        }
    }

    return (
        <div className="app">
            <header>
                <h1>3D Math</h1>
                <a href="https://cmoore.dev/">Christopher Moore</a>
            </header>

            <section className="view" aria-label="Graph">
                <Graph
                    equation={equation}
                    bounds={bounds}
                    shape={shape}
                    options={graph}
                    showSurface={showSurface}
                    tangent={tangent}
                    showCurves={isExplicit && tangentOptions.showCurves}
                    boxes={boxes}
                    field={field}
                    onPoint={tangentOptions.followPointer ? handlePoint : undefined}
                />
                <div className="formula">
                    {graph.show !== "nothing" && <Formula tex={equation.tex} />}
                    {field.show && <Formula tex={field[field.source].tex} />}
                </div>
            </section>

            <main>
                <EquationPanel
                    equation={equation}
                    onEquationChange={changeEquation}
                    bounds={bounds}
                    onBoundsChange={setBounds}
                    options={graph}
                    onOptionsChange={setGraph}
                    isEmpty={isEmpty(shape)}
                />
                <TangentPanel
                    equation={equation}
                    tangent={tangent}
                    onTangentChange={changeTangent}
                    onClear={() => resetTangent(undefined)}
                    resets={pointResets}
                    pointerError={pointerError}
                    canFollow={showSurface}
                    options={tangentOptions}
                    onOptionsChange={setTangentOptions}
                />
                <IntegralPanel
                    equation={equation}
                    bounds={bounds}
                    integral={integral}
                    options={integralOptions}
                    onOptionsChange={setIntegralOptions}
                />
                <FieldPanel options={field} onOptionsChange={setField} />

                <p className="credit">
                    Equations such as x²+y²+z²=16 are drawn with the{" "}
                    <a href="https://paulbourke.net/geometry/polygonise/">marching cubes table</a> by Cory Gene Bloyd,
                    published by Paul Bourke.
                </p>
            </main>
        </div>
    );
}
