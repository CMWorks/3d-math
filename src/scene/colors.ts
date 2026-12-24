import { Color } from "three";

/** From blue for 0 to red for 1. */
export function rainbow(share: number, lightness: number): Color {
    return new Color().setHSL(((1 - share) * 240) / 360, 0.75, lightness);
}
