import type { SwipeArea } from "./config";

/** How far a pointer moves before a press counts as a drag, and the drag's direction is decided. */
export const DRAG_SLOP = 8;
/** The share of the card's width a swipe has to travel to change the card. */
export const COMMIT_SHARE = 0.2;

/**
 * Whether an element under the pointer handles sideways gestures itself, so a swipe starting there is left to it: one
 * that really scrolls sideways, or one whose touch-action leaves out panning sideways (a map, a chart that pans). The
 * path is the event's `composedPath()`, which reaches into the children's shadow roots. It stops at the host.
 */
export function claimsSideways(path: readonly EventTarget[], host: Element): boolean {
    for (const target of path) {
        if (target === host) {
            return false;
        }
        if (!(target instanceof Element)) {
            continue;
        }
        const style = getComputedStyle(target);
        const overflow = style.overflowX;
        if ((overflow === "auto" || overflow === "scroll") && target.scrollWidth > target.clientWidth) {
            return true;
        }
        const touch = style.touchAction;
        if (touch && touch !== "auto" && touch !== "manipulation" && !touch.includes("pan-x")) {
            return true;
        }
    }
    return false;
}

/** Whether a press at `y` is in the area swipes may start from, in a card from `top` that is `height` tall. */
export function inSwipeArea(area: SwipeArea, y: number, top: number, height: number): boolean {
    const share = height > 0 ? (y - top) / height : 0;
    switch (area) {
        case "all":
            return true;
        case "top_half":
            return share < 1 / 2;
        case "bottom_half":
            return share >= 1 / 2;
        case "top_third":
            return share < 1 / 3;
        case "middle_third":
            return share >= 1 / 3 && share < 2 / 3;
        case "bottom_third":
            return share >= 2 / 3;
    }
}

/** The card shown after `current`, `step` cards on (1 forward, -1 back), skipping the hidden ones. */
export function nextIndex(visible: readonly boolean[], current: number, step: 1 | -1): number {
    const count = visible.length;
    for (let moved = 1; moved <= count; moved++) {
        const index = (((current + step * moved) % count) + count) % count;
        if (visible[index]) {
            return index;
        }
    }
    return current;
}
