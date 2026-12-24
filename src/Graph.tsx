import { useEffect, useRef, useState } from "react";
import type { Object3D } from "three";

import type { Bounds, Point } from "./math/bounds";
import type { Equation } from "./math/equation";
import type { Integral } from "./math/integral";
import { contourLines } from "./math/marchingSquares";
import type { Shape } from "./math/shape";
import type { Tangent } from "./math/tangent";
import { sampleField, sampleSpacing } from "./math/vectorField";
import type { GraphOptions } from "./panels/EquationPanel";
import type { FieldOptions } from "./panels/FieldPanel";
import { createArrows, createHeatMap } from "./scene/arrows";
import { createContours } from "./scene/contours";
import { createScene, type GraphScene, type Layer } from "./scene/createScene";
import { createIntegralBoxes } from "./scene/integralBoxes";
import { createSurface } from "./scene/surface";
import { createCurves, createTangentPlane } from "./scene/tangentPlane";

const HEAT_MAP_CELLS = 100;

interface Props {
    equation: Equation;
    bounds: Bounds;
    shape: Shape;
    options: GraphOptions;
    showSurface: boolean;
    tangent: Tangent | undefined;
    showCurves: boolean;
    /** Undefined when the boxes are hidden */
    boxes: Integral | undefined;
    field: FieldOptions;
    /** Runs when the user points at the surface. Undefined to turn that off. */
    onPoint: ((point: Point) => void) | undefined;
}

/** Redraws one layer of the graph when one of the values changes. The layer is empty if create returns undefined. */
function useLayer(scene: GraphScene | undefined, name: Layer, create: () => Object3D | undefined, values: unknown[]) {
    useEffect(() => scene?.setLayer(name, create()), [scene, ...values]);
}

/** Shows the 3D graph and keeps each layer of it up to date. */
export function Graph(props: Props) {
    const { equation, bounds, shape, options, showSurface, tangent, showCurves, boxes, field, onPoint } = props;
    const container = useRef<HTMLDivElement>(null);
    const [scene, setScene] = useState<GraphScene>();
    const [hasFailed, setHasFailed] = useState(false);

    useEffect(() => {
        let created: GraphScene;
        try {
            created = createScene(container.current!);
        } catch {
            setHasFailed(true);
            return;
        }
        created.viewFromSide(bounds);
        setScene(created);
        return () => created.dispose();
        // Only runs once, so later changes to the range don't move the camera.
    }, []);

    const { show, resolution, colors, tint } = options;

    useLayer(
        scene,
        "surface",
        () => (showSurface ? createSurface(shape, bounds, { colors, tint, wireframe: showCurves }) : undefined),
        [showSurface, shape, bounds, colors, tint, showCurves],
    );
    useLayer(
        scene,
        "contours",
        () => {
            if (show !== "contours") return undefined;
            // From 20 lines at the lowest resolution to 200 at the highest
            const count = Math.round(1 / (1 / 20 + ((resolution - 1) / 499) * (1 / 200 - 1 / 20)));
            return createContours(contourLines(equation, bounds, count), bounds);
        },
        [show, equation, bounds, resolution],
    );
    useLayer(scene, "tangent", () => tangent && createTangentPlane(tangent), [tangent]);
    useLayer(
        scene,
        "curves",
        () => (tangent && showCurves ? createCurves(equation.value, tangent.point, bounds) : undefined),
        [tangent, showCurves, equation, bounds],
    );
    useLayer(
        scene,
        "boxes",
        () => boxes && createIntegralBoxes(boxes.heights, Math.sqrt(boxes.heights.length), bounds),
        [boxes],
    );

    const { density, drawAs, sameLength } = field;
    const vectors = field.show ? field[field.source] : undefined;
    useLayer(
        scene,
        "field",
        () => {
            if (!vectors) return undefined;
            const is3D = vectors.parts.length === 3;
            if (drawAs === "heat-map") {
                return is3D
                    ? undefined
                    : createHeatMap(sampleField(vectors, bounds, HEAT_MAP_CELLS), bounds, HEAT_MAP_CELLS);
            }
            // A 3D field has arrows above each other too, so it fills up sooner.
            const perSide = is3D ? Math.ceil(density / 2) : density;
            return createArrows(
                sampleField(vectors, bounds, perSide),
                sampleSpacing(vectors, bounds, perSide),
                sameLength,
            );
        },
        [vectors, bounds, drawAs, density, sameLength],
    );

    useEffect(() => (onPoint ? scene?.onPoint(onPoint) : undefined), [scene, onPoint]);

    return (
        <div className="graph">
            <div className="canvas" ref={container} />
            {hasFailed && <p className="graph-error">This browser can't show 3D graphics.</p>}
            <div className="views">
                <button type="button" onClick={() => scene?.viewFromSide(bounds)}>
                    Side view
                </button>
                <button type="button" onClick={() => scene?.viewFromAbove(bounds)}>
                    Top view
                </button>
            </div>
        </div>
    );
}
