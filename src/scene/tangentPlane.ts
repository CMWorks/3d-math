import * as THREE from "three";

import { positionAt, type Bounds, type Point } from "../math/bounds";
import type { Fn } from "../math/expression";
import type { Tangent } from "../math/tangent";

/** A yellow dot on the surface with a piece of the tangent plane around it. */
export function createTangentPlane({ point, normal }: Tangent): THREE.Object3D {
    const plane = new THREE.Mesh(
        new THREE.PlaneGeometry(2, 2),
        // Pulled forward a little, so that a flat surface doesn't show through it.
        new THREE.MeshStandardMaterial({
            side: THREE.DoubleSide,
            polygonOffset: true,
            polygonOffsetFactor: -1,
            polygonOffsetUnits: -1,
        }),
    );
    // A new plane faces along z. This turns it to face along the normal.
    plane.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(...normal).normalize());

    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.1, 32, 32), new THREE.MeshBasicMaterial({ color: "#ff0" }));

    const group = new THREE.Group();
    group.add(plane, dot);
    group.position.set(...point);
    return group;
}

/** The curves you get by walking over z=f(x, y) through a point, once along x and once along y. */
export function createCurves(f: Fn, [x, y]: Point, bounds: Bounds): THREE.Object3D {
    const steps = 200;
    const points: THREE.Vector3[] = [];

    function addCurve(pointAt: (step: number) => THREE.Vector3) {
        for (let i = 0; i < steps; i++) {
            const start = pointAt(i);
            const end = pointAt(i + 1);
            if (Number.isFinite(start.z) && Number.isFinite(end.z)) points.push(start, end);
        }
    }
    addCurve((step) => {
        const position = positionAt(bounds.x, step, steps);
        return new THREE.Vector3(position, y, f(position, y));
    });
    addCurve((step) => {
        const position = positionAt(bounds.y, step, steps);
        return new THREE.Vector3(x, position, f(x, position));
    });

    return new THREE.LineSegments(
        new THREE.BufferGeometry().setFromPoints(points),
        new THREE.LineBasicMaterial({ color: "#00f" }),
    );
}
