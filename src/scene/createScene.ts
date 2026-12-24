import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

import type { Bounds, Point } from "../math/bounds";

// The colors were chosen without color management, which would change how they look.
THREE.ColorManagement.enabled = false;

/** The parts of the graph that can be replaced without rebuilding the others. */
export type Layer = "surface" | "contours" | "tangent" | "curves" | "boxes" | "field";

export type GraphScene = ReturnType<typeof createScene>;

/** Sets up the camera, lights, grid and controls, and adds a canvas to the container. */
export function createScene(container: HTMLElement) {
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    const canvas = renderer.domElement;
    canvas.tabIndex = 0;
    canvas.setAttribute(
        "aria-label",
        "3D graph. The arrow keys move it, Shift with the arrow keys turns it, and plus and minus zoom.",
    );
    canvas.setAttribute("role", "img");
    container.append(canvas);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#fff");
    scene.add(...createLights());

    // In three.js y points up. Turning everything by a quarter lets the rest of the code use x, y and z as in math.
    const graph = new THREE.Group();
    graph.rotation.x = -Math.PI / 2;
    graph.updateMatrixWorld();
    graph.add(createGrid(), createAxis("#f00", [10, 0.025, 0.025]), createAxis("#0f0", [0.025, 10, 0.025]));
    scene.add(graph);

    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 10000);
    const controls = new OrbitControls(camera, canvas);
    controls.minDistance = 0.5;
    controls.maxDistance = 5000;
    controls.screenSpacePanning = false;
    controls.keyRotateSpeed = 12;
    controls.listenToKeyEvents(canvas);
    controls.addEventListener("change", requestRender);

    canvas.addEventListener("keydown", (event) => {
        // With Ctrl or Cmd, these keys zoom the whole page.
        if (event.ctrlKey || event.metaKey) return;
        // On many keyboards + is on the same key as =.
        if (event.key === "+" || event.key === "=") controls.dollyIn(0.9);
        if (event.key === "-") controls.dollyOut(0.9);
    });

    let frame = 0;
    function requestRender() {
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(() => renderer.render(scene, camera));
    }
    // The browser can take the graphics card away for a while, for example when a laptop wakes up.
    canvas.addEventListener("webglcontextrestored", requestRender);

    function resize() {
        const { clientWidth, clientHeight } = container;
        if (clientWidth === 0 || clientHeight === 0) return;
        // Zooming the page changes the pixel ratio too.
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        renderer.setSize(clientWidth, clientHeight);
        camera.aspect = clientWidth / clientHeight;
        // Narrow screens need a wider view to fit the whole graph.
        const zoomOut = Math.max(1, 1.7 / camera.aspect);
        camera.fov = 2 * THREE.MathUtils.radToDeg(Math.atan(Math.tan(THREE.MathUtils.degToRad(15)) * zoomOut));
        camera.updateProjectionMatrix();
        // Setting the size clears the canvas, so draw now instead of on the next frame.
        renderer.render(scene, camera);
    }
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(container);

    const layers = new Map<Layer, THREE.Object3D>();

    /** Replaces what a layer shows. Leave out the object to empty the layer. */
    function setLayer(name: Layer, object?: THREE.Object3D) {
        const previous = layers.get(name);
        if (previous) {
            graph.remove(previous);
            disposeObject(previous);
            layers.delete(name);
        }
        if (object) {
            graph.add(object);
            layers.set(name, object);
        }
        requestRender();
    }

    /** Calls back with the point of the surface under the pointer. Returns a function that stops it. */
    function onPoint(callback: (point: Point) => void): () => void {
        const raycaster = new THREE.Raycaster();
        function handlePointer(event: PointerEvent) {
            const surface = layers.get("surface");
            if (!surface) return;
            const { left, top, width, height } = canvas.getBoundingClientRect();
            const x = ((event.clientX - left) / width) * 2 - 1;
            const y = 1 - ((event.clientY - top) / height) * 2;
            raycaster.setFromCamera(new THREE.Vector2(x, y), camera);
            const [hit] = raycaster.intersectObject(surface);
            if (hit) callback(graph.worldToLocal(hit.point).toArray());
        }
        // A tap on a touch screen has no movement, only pointerdown.
        canvas.addEventListener("pointerdown", handlePointer);
        canvas.addEventListener("pointermove", handlePointer);
        return () => {
            canvas.removeEventListener("pointerdown", handlePointer);
            canvas.removeEventListener("pointermove", handlePointer);
        };
    }

    function moveCamera({ x, y }: Bounds, offset: THREE.Vector3) {
        controls.target.set((x.min + x.max) / 2, 0, -(y.min + y.max) / 2);
        camera.position.copy(controls.target).add(offset);
        controls.update();
        requestRender();
    }

    function viewFromSide(bounds: Bounds) {
        const { x, y } = bounds;
        const size = Math.max(x.max - x.min, y.max - y.min);
        moveCamera(bounds, new THREE.Vector3(1, 0.5, 1.5).multiplyScalar(size));
    }

    function viewFromAbove(bounds: Bounds) {
        const { x, y } = bounds;
        const size = Math.max(y.max - y.min, (x.max - x.min) / camera.aspect);
        const distance = size / 2 / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
        // The extra space is for surfaces that rise above the grid, which look larger from above.
        moveCamera(bounds, new THREE.Vector3(0, distance * 1.25, 0));
    }

    function dispose() {
        cancelAnimationFrame(frame);
        resizeObserver.disconnect();
        controls.dispose();
        disposeObject(scene);
        renderer.dispose();
        canvas.remove();
    }

    resize();
    return { setLayer, onPoint, viewFromSide, viewFromAbove, dispose };
}

function createLights(): THREE.Light[] {
    // Older versions of three.js multiplied lights by pi. Doing it here keeps the original brightness.
    const above = new THREE.DirectionalLight("#666", Math.PI);
    above.position.set(50, 200, 100);
    const below = new THREE.DirectionalLight("#666", Math.PI);
    below.position.set(-50, -200, -100);
    return [new THREE.AmbientLight("#666", Math.PI), above, below];
}

function createGrid(): THREE.Object3D {
    const grid = new THREE.GridHelper(20, 20, "#a9a9a9", "#a9a9a9");
    grid.rotation.x = Math.PI / 2;
    return grid;
}

/** A thin bar that starts at the center and runs along its longest side. */
function createAxis(color: string, size: Point): THREE.Object3D {
    const geometry = new THREE.BoxGeometry(...size);
    const [x, y] = size;
    geometry.translate(x > y ? x / 2 : 0, y > x ? y / 2 : 0, 0);
    return new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color }));
}

/** Frees the memory that an object uses on the graphics card. */
function disposeObject(object: THREE.Object3D) {
    object.traverse((child) => {
        if (child instanceof THREE.InstancedMesh) child.dispose();
        if (child instanceof THREE.Mesh || child instanceof THREE.Line) {
            child.geometry.dispose();
            child.material.dispose();
        }
    });
}
