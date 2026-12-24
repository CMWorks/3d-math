import * as THREE from "three";

import type { Bounds } from "../math/bounds";
import type { ContourLine } from "../math/marchingSquares";
import { rainbow } from "./colors";

/** Draws the contour lines flat on the grid. The lowest line is blue, and the top of the z range is red. */
export function createContours(lines: ContourLine[], { z }: Bounds): THREE.Object3D {
    const group = new THREE.Group();
    const lowest = lines[0]?.height ?? z.min;
    for (const { height, segments } of lines) {
        const points: THREE.Vector2[] = [];
        for (let i = 0; i < segments.length; i += 2) {
            points.push(new THREE.Vector2(segments[i], segments[i + 1]));
        }
        const color = rainbow((height - lowest) / (z.max - lowest), 0.4);
        group.add(
            new THREE.LineSegments(
                new THREE.BufferGeometry().setFromPoints(points),
                new THREE.LineBasicMaterial({ color }),
            ),
        );
    }
    return group;
}
