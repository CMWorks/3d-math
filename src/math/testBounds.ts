import { parseRange, type Bounds } from "./bounds";

/** Every axis has its own range, so that tests notice when two axes are mixed up. */
export const testBounds: Bounds = { x: parseRange("[-5, 5]"), y: parseRange("[-4, 8]"), z: parseRange("[-4, 7]") };
