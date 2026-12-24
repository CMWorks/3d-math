import { positionAt, type Bounds, type Point } from "./bounds";
import type { Fn } from "./expression";
import { triangleTable } from "./triangleTable";

// Corners and edges are numbered as on https://paulbourke.net/geometry/polygonise/ to match the table.

/** How many steps each corner of a cube is from the first, as [x, y, z]. */
const corners = [
    [0, 0, 0],
    [1, 0, 0],
    [1, 0, 1],
    [0, 0, 1],
    [0, 1, 0],
    [1, 1, 0],
    [1, 1, 1],
    [0, 1, 1],
];

/** The two corners at the ends of each edge. */
const edges = [
    [0, 1],
    [1, 2],
    [2, 3],
    [3, 0],
    [4, 5],
    [5, 6],
    [6, 7],
    [7, 4],
    [0, 4],
    [1, 5],
    [2, 6],
    [3, 7],
];

/**
 * Finds the surface where f(x, y, z) is 0, by cutting the space into small cubes and
 * looking up which triangles separate the positive corners of each cube from the others.
 * Returns the corners of the triangles: x, y, z of the first, x, y, z of the second, ...
 */
export function marchingCubes(f: Fn, bounds: Bounds, steps: number): number[] {
    const side = steps + 1;
    const values = new Float64Array(side ** 3);
    const indexOf = (i: number, j: number, k: number) => (k * side + j) * side + i;

    for (let k = 0; k <= steps; k++) {
        for (let j = 0; j <= steps; j++) {
            for (let i = 0; i <= steps; i++) {
                values[indexOf(i, j, k)] = f(...toPoint(i, j, k, bounds, steps));
            }
        }
    }

    // How far the value of each corner is from the value of the first corner
    const offsets = corners.map(([di, dj, dk]) => indexOf(di, dj, dk));
    const triangles: number[] = [];
    for (let k = 0; k < steps; k++) {
        for (let j = 0; j < steps; j++) {
            for (let i = 0; i < steps; i++) {
                const first = indexOf(i, j, k);
                let index = 0;
                for (let corner = 0; corner < 8; corner++) {
                    if (values[first + offsets[corner]] > 0) index += 2 ** corner;
                }
                // Most cubes are fully on one side of the surface.
                if (triangleTable[index].length === 0) continue;

                const cube = offsets.map((offset) => values[first + offset]);
                if (!cube.every(Number.isFinite)) continue;
                for (const edge of triangleTable[index]) {
                    const [a, b] = edges[edge];
                    const share = cube[a] / (cube[a] - cube[b]);
                    const [di, dj, dk] = corners[a].map((from, axis) => from + share * (corners[b][axis] - from));
                    triangles.push(...toPoint(i + di, j + dj, k + dk, bounds, steps));
                }
            }
        }
    }
    return triangles;
}

function toPoint(i: number, j: number, k: number, { x, y, z }: Bounds, steps: number): Point {
    return [positionAt(x, i, steps), positionAt(y, j, steps), positionAt(z, k, steps)];
}
