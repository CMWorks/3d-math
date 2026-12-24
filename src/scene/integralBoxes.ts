import * as THREE from "three";

import { positionAt, type Bounds } from "../math/bounds";

/** Draws an n × n grid of see-through boxes, green above zero and cyan below. */
export function createIntegralBoxes(heights: Float64Array, n: number, bounds: Bounds): THREE.Object3D {
    const above: THREE.Matrix4[] = [];
    const below: THREE.Matrix4[] = [];
    const width = (bounds.x.max - bounds.x.min) / n;
    const depth = (bounds.y.max - bounds.y.min) / n;

    heights.forEach((height, index) => {
        if (!Number.isFinite(height) || height === 0) return;
        const x = positionAt(bounds.x, (index % n) + 0.5, n);
        const y = positionAt(bounds.y, Math.floor(index / n) + 0.5, n);
        const box = new THREE.Matrix4().makeScale(width, depth, Math.abs(height)).setPosition(x, y, height / 2);
        (height > 0 ? above : below).push(box);
    });

    const group = new THREE.Group();
    group.add(createBoxes(above, "#0f0"), createBoxes(below, "#00fff0"));
    return group;
}

function createBoxes(boxes: THREE.Matrix4[], color: string): THREE.Object3D {
    const material = new THREE.MeshPhongMaterial({
        color,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.5,
        forceSinglePass: true,
    });
    const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, boxes.length);
    boxes.forEach((box, index) => mesh.setMatrixAt(index, box));
    return mesh;
}
