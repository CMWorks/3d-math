import * as THREE from "three";

import type { Bounds } from "../math/bounds";
import type { FieldSample } from "../math/vectorField";
import { rainbow } from "./colors";

const xAxis = new THREE.Vector3(1, 0, 0);
const zAxis = new THREE.Vector3(0, 0, 1);

/** Draws one arrow per sample. The longest are as long as the spacing between them. */
export function createArrows(samples: FieldSample[], spacing: number, sameLength: boolean): THREE.Object3D {
    const points: THREE.Vector3[] = [];
    const colors: number[] = [];

    for (const { position, vector, strength } of samples) {
        const direction = new THREE.Vector3(...vector).normalize();
        if (direction.length() === 0) continue;

        const length = spacing * (sameLength ? 1 : THREE.MathUtils.lerp(0.25, 1, strength));
        const start = new THREE.Vector3(...position);
        const tip = start.clone().addScaledVector(direction, length);

        // The two short lines of the arrowhead lean to either side of the arrow.
        const isVertical = Math.abs(direction.z) > 0.99;
        const sideways = new THREE.Vector3().crossVectors(direction, isVertical ? xAxis : zAxis).normalize();
        const back = tip.clone().addScaledVector(direction, -0.25 * length);
        const left = back.clone().addScaledVector(sideways, 0.12 * length);
        const right = back.clone().addScaledVector(sideways, -0.12 * length);

        points.push(start, tip, left, tip, right, tip);
        const color = fieldColor(strength).toArray();
        for (let i = 0; i < 6; i++) colors.push(...color);
    }

    const geometry = new THREE.BufferGeometry().setFromPoints(points);
    geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    return new THREE.LineSegments(geometry, new THREE.LineBasicMaterial({ vertexColors: true }));
}

/** Fills one cell per sample, flat on the grid. */
export function createHeatMap(samples: FieldSample[], { x, y }: Bounds, perSide: number): THREE.Object3D {
    const cell = new THREE.PlaneGeometry((x.max - x.min) / perSide, (y.max - y.min) / perSide);
    // Pushed back a little, so that the lines of the grid stay visible on top.
    const material = new THREE.MeshBasicMaterial({
        side: THREE.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: 1,
        polygonOffsetUnits: 8,
    });
    const mesh = new THREE.InstancedMesh(cell, material, samples.length);
    samples.forEach(({ position, strength }, index) => {
        mesh.setMatrixAt(index, new THREE.Matrix4().setPosition(...position));
        mesh.setColorAt(index, fieldColor(strength));
    });
    return mesh;
}

function fieldColor(strength: number): THREE.Color {
    // Colors get lighter on the way to the screen. This cancels it out, so that thin lines stay easy to see.
    return rainbow(strength, 0.5).convertSRGBToLinear();
}
