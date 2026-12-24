import * as THREE from "three";

import { positionAt, type Bounds } from "../math/bounds";
import { extent } from "../math/numbers";
import type { Shape } from "../math/shape";
import { rainbow } from "./colors";

export type ColorMode = "rainbow" | "blue" | "white" | "green";

export interface SurfaceLook {
    colors: ColorMode;
    /** Added to the rainbow colors, as "#rrggbb" */
    tint: string;
    wireframe: boolean;
}

export function createSurface(shape: Shape, bounds: Bounds, look: SurfaceLook): THREE.Mesh {
    return shape.type === "heights"
        ? createHeightSurface(shape.heights, shape.steps, bounds, look)
        : createTriangleSurface(shape.triangles);
}

/** The plain gray surface used for implicit equations. */
function createTriangleSurface(triangles: number[]): THREE.Mesh {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(triangles, 3));
    return new THREE.Mesh(
        geometry,
        new THREE.MeshPhongMaterial({ color: "#aaa", flatShading: true, side: THREE.DoubleSide }),
    );
}

/** Splits every cell of the grid into two triangles. */
function createHeightSurface(heights: Float64Array, steps: number, bounds: Bounds, look: SurfaceLook): THREE.Mesh {
    // Triangles don't share corners, so that each corner can have its own color. That makes the grid lines.
    const size = steps * steps * 2 * 3 * 3;
    const positions = new Float32Array(size);
    const colors = new Float32Array(size);
    let used = 0;

    const { min, max } = extent(heights);
    const paint = painters[look.colors];
    const tint = new THREE.Color(look.tint);
    const color = new THREE.Color();

    function addTriangle(...corners: [i: number, j: number][]) {
        const points = corners.map(([i, j]) => [
            positionAt(bounds.x, i, steps),
            positionAt(bounds.y, j, steps),
            heights[j * (steps + 1) + i],
        ]);
        // Leaves a hole where the function has no value.
        if (!points.every(([, , z]) => Number.isFinite(z))) return;

        points.forEach((point, corner) => {
            paint(color, max > min ? (point[2] - min) / (max - min) : 0.5, corner, tint);
            positions.set(point, used);
            color.toArray(colors, used);
            used += 3;
        });
    }

    for (let j = 0; j < steps; j++) {
        for (let i = 0; i < steps; i++) {
            addTriangle([i, j], [i, j + 1], [i + 1, j]);
            addTriangle([i, j + 1], [i + 1, j + 1], [i + 1, j]);
        }
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions.subarray(0, used), 3));
    geometry.setAttribute("color", new THREE.BufferAttribute(colors.subarray(0, used), 3));
    // Every part is lit as if it were flat, so that the color only depends on the height.
    const normals = new Float32Array(used).map((_, index) => (index % 3 === 2 ? 1 : 0));
    geometry.setAttribute("normal", new THREE.BufferAttribute(normals, 3));
    return new THREE.Mesh(
        geometry,
        new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, wireframe: look.wireframe }),
    );
}

/** Sets the color of one corner (0, 1 or 2) of a triangle. Height goes from 0 at the lowest point to 1 at the highest. */
type Painter = (color: THREE.Color, height: number, corner: number, tint: THREE.Color) => void;

const white = new THREE.Color("#fff");

const painters: Record<ColorMode, Painter> = {
    rainbow(color, height, corner, tint) {
        color.copy(rainbow(height, 0.4)).add(corner === 1 ? white : tint);
    },
    blue(color, height, corner) {
        color.setRGB(0, 0, corner === 0 ? 0 : height);
    },
    white(color, _height, corner) {
        // Far brighter than white. The glow fills the triangle and leaves a thin line along the opposite side.
        color.setScalar(corner === 0 ? 26 : 1);
    },
    green(color, height) {
        // Counts through color codes from 0f4240 down to 0000f0, so blue repeats quickly and green slowly.
        color.setHex(Math.round(THREE.MathUtils.lerp(1000000, 240, height)));
    },
};
