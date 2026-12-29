import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import type { RotatingCardConfig } from "../src/config";
import "../src/rotating-card";
import type { RotatingCard } from "../src/rotating-card";

/** A stand-in for Home Assistant's card wrapper: it counts the states it is given, and hides itself as a condition would. */
class FakeHuiCard extends HTMLElement {
    public config?: { type: string; hidden?: boolean };
    public preview = false;
    public received = 0;
    private _hass?: unknown;
    get hass(): unknown {
        return this._hass;
    }
    set hass(value: unknown) {
        this._hass = value;
        if (value) {
            this.received++;
        }
    }
    load(): void {}
    getCardSize(): number {
        return 3;
    }
    getGridOptions() {
        return { rows: 4, columns: 6 };
    }
}

beforeAll(() => customElements.define("hui-card", FakeHuiCard));

const cards = (count: number) => Array.from({ length: count }, (_, index) => ({ type: "markdown", content: String(index) }));

async function mount(config: Partial<RotatingCardConfig>): Promise<RotatingCard> {
    const element = document.createElement("rotating-card");
    element.setConfig({ type: "custom:rotating-card", cards: cards(3), ...config });
    element.hass = { language: "en" };
    document.body.append(element);
    await element.updateComplete;
    return element;
}

function active(element: RotatingCard): number {
    return [...element.shadowRoot!.querySelectorAll(".slide")].findIndex((slide) => slide.classList.contains("active"));
}

function huiCards(element: RotatingCard): FakeHuiCard[] {
    return [...element.shadowRoot!.querySelectorAll("hui-card")] as FakeHuiCard[];
}

async function tick(element: RotatingCard, ms: number): Promise<void> {
    vi.advanceTimersByTime(ms);
    await element.updateComplete;
}

/** Ends a slide's transition as a browser does, which happy-dom never does by itself. */
async function endTransition(element: RotatingCard, index: number, property: string): Promise<void> {
    const event = Object.assign(new Event("transitionend", { bubbles: true }), { propertyName: property });
    element.shadowRoot!.querySelectorAll(".slide")[index].dispatchEvent(event);
    await element.updateComplete;
}

describe("the rotation", () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => {
        vi.useRealTimers();
        document.body.replaceChildren();
    });

    it("moves to the next card at each interval, counted from the end of the fade, and goes round", async () => {
        const element = await mount({ interval: 5 });
        expect(active(element)).toBe(0);
        await tick(element, 4999);
        expect(active(element)).toBe(0);
        await tick(element, 1);
        expect(active(element)).toBe(1);
        // However late the browser ends the fade, the card gets its whole interval after it.
        await tick(element, 1200);
        await endTransition(element, 1, "opacity");
        await tick(element, 4999);
        expect(active(element)).toBe(1);
        await tick(element, 1);
        expect(active(element)).toBe(2);
        await endTransition(element, 2, "opacity");
        await tick(element, 5000);
        expect(active(element)).toBe(0);
    });

    it("waits only for the end of the incoming card's own fade", async () => {
        const element = await mount({ interval: 5 });
        await tick(element, 5000);
        await endTransition(element, 0, "opacity");
        await endTransition(element, 1, "transform");
        await tick(element, 5000);
        expect(active(element)).toBe(1);
    });

    it("stops waiting for a transition the browser drops, two seconds past its time", async () => {
        const element = await mount({ interval: 5 });
        await tick(element, 5000);
        await tick(element, 2499);
        await tick(element, 5000);
        expect(active(element)).toBe(1);
        await tick(element, 1);
        await tick(element, 5000);
        expect(active(element)).toBe(2);
    });

    it("counts the interval from the change itself when nothing moves", async () => {
        const element = await mount({ interval: 5, effect: "none" });
        await tick(element, 10000);
        expect(active(element)).toBe(2);
    });

    it("gives a card its own interval", async () => {
        const element = await mount({ interval: 5, effect: "none", cards: [{ type: "a", view_layout: { interval: 20 } }, { type: "b" }] });
        await tick(element, 19999);
        expect(active(element)).toBe(0);
        await tick(element, 1);
        expect(active(element)).toBe(1);
        await tick(element, 5000);
        expect(active(element)).toBe(0);
    });

    it("passes over a card its conditions hide, and leaves one that hides while shown", async () => {
        const element = await mount({ interval: 5 });
        huiCards(element)[1].setAttribute("hidden", "");
        await tick(element, 5000);
        expect(active(element)).toBe(2);
        huiCards(element)[2].setAttribute("hidden", "");
        huiCards(element)[2].dispatchEvent(new CustomEvent("card-visibility-changed", { bubbles: true, composed: true }));
        await element.updateComplete;
        expect(active(element)).toBe(0);
    });

    it("stands still with one card shown, and has no indicator then", async () => {
        const element = await mount({ interval: 5, cards: cards(1) });
        await tick(element, 60000);
        expect(active(element)).toBe(0);
        expect(element.shadowRoot!.querySelector(".dot")).toBeNull();
    });

    it("waits while the page is hidden, and goes on with what was left", async () => {
        const element = await mount({ interval: 10 });
        await tick(element, 4000);
        const visibility = vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
        document.dispatchEvent(new Event("visibilitychange"));
        await tick(element, 60000);
        expect(active(element)).toBe(0);
        visibility.mockRestore();
        document.dispatchEvent(new Event("visibilitychange"));
        await tick(element, 5999);
        expect(active(element)).toBe(0);
        await tick(element, 1);
        expect(active(element)).toBe(1);
    });

    it("updates hidden cards by default, and only the shown one when frozen", async () => {
        const live = await mount({});
        live.hass = { language: "en" };
        await live.updateComplete;
        expect(huiCards(live).map((card) => card.received)).toEqual([2, 2, 2]);
        document.body.replaceChildren();

        const frozen = await mount({ hidden_cards: "frozen" });
        const before = huiCards(frozen).map((card) => card.received);
        frozen.hass = { language: "en" };
        await frozen.updateComplete;
        expect(huiCards(frozen).map((card, index) => card.received - before[index])).toEqual([1, 0, 0]);
    });

    it("hands a new state on to its cards without drawing itself again, unless the language changed", async () => {
        const element = await mount({});
        let renders = 0;
        const render = (element as unknown as { render: () => unknown }).render.bind(element);
        (element as unknown as { render: () => unknown }).render = () => (renders++, render());
        const current = { language: "en" };
        element.hass = current;
        await element.updateComplete;
        expect(renders).toBe(0);
        expect(huiCards(element).map((card) => card.hass)).toEqual([current, current, current]);
        element.hass = { language: "fi" };
        await element.updateComplete;
        expect(renders).toBe(1);
    });

    it("gives a frozen card the current state when it takes the place of one that hides", async () => {
        const element = await mount({ hidden_cards: "frozen" });
        const current = { language: "en" };
        element.hass = current;
        await element.updateComplete;
        expect(huiCards(element)[1].hass).not.toBe(current);
        huiCards(element)[0].setAttribute("hidden", "");
        huiCards(element)[0].dispatchEvent(new Event("card-visibility-changed", { bubbles: true }));
        await element.updateComplete;
        expect(active(element)).toBe(1);
        expect(huiCards(element)[1].hass).toBe(current);
    });

    it("takes the arrow keys on a dot, moves the focus along and holds the rotation", async () => {
        const element = await mount({ interval: 5, swipe: true, resume_after: 30, effect: "none" });
        const root = element.shadowRoot!;
        const press = async (key: string) => {
            root.querySelector(".dot.on")!.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
            await element.updateComplete;
            await Promise.resolve();
        };
        await press("ArrowRight");
        expect(active(element)).toBe(1);
        expect(root.activeElement).toBe(root.querySelectorAll(".dot")[1]);
        await press("ArrowLeft");
        await press("ArrowLeft");
        expect(active(element)).toBe(2);
        await tick(element, 34999);
        expect(active(element)).toBe(2);
        await tick(element, 1);
        expect(active(element)).toBe(0);
    });

    it("jumps to a tapped dot when swiping is on, and holds the rotation for resume_after", async () => {
        const element = await mount({ interval: 5, swipe: true, resume_after: 30 });
        const dots = element.shadowRoot!.querySelectorAll<HTMLButtonElement>("button.dot");
        expect(dots).toHaveLength(3);
        dots[2].click();
        await element.updateComplete;
        expect(active(element)).toBe(2);
        endTransition(element, 2, "opacity");
        await tick(element, 34999);
        expect(active(element)).toBe(2);
        await tick(element, 1);
        expect(active(element)).toBe(0);
    });

    it("stays on a card whose wait is longer than a browser's timer can be set for", async () => {
        const element = await mount({ interval: 5, swipe: true, resume_after: 9_999_999 });
        element.shadowRoot!.querySelectorAll<HTMLButtonElement>("button.dot")[2].click();
        await element.updateComplete;
        await endTransition(element, 2, "opacity");
        await tick(element, 1000);
        expect(active(element)).toBe(2);
        await tick(element, 3600_000);
        expect(active(element)).toBe(2);
    });

    // "slide", "dots" and "timeline" are classes of parts of their own, so the stage and the overlay take a setting's name
    // only with a prefix. As bare classes they would hide the stage and let the overlay take the taps meant for the card.
    it.each(["fade", "slide", "none"] as const)("keeps the %s effect's class off the slides' and the dots' names", async (effect) => {
        for (const indicator of ["dots", "timeline"] as const) {
            const element = await mount({ effect, indicator });
            expect(element.shadowRoot!.querySelectorAll(".slide")).toHaveLength(3);
            expect(element.shadowRoot!.querySelector(".overlay")!.matches(".dots, .timeline, .slide")).toBe(false);
            document.body.replaceChildren();
        }
    });

    it("draws dots that can't be pressed while swiping is off", async () => {
        const element = await mount({});
        expect(element.shadowRoot!.querySelectorAll("span.dot")).toHaveLength(3);
        expect(element.shadowRoot!.querySelector("button.dot")).toBeNull();
    });
});

describe("the size", () => {
    afterEach(() => document.body.replaceChildren());

    it("asks a sections view for the largest of its cards' rows, and a row more for an indicator outside", async () => {
        expect((await mount({})).getGridOptions()).toEqual({ rows: 4, columns: 6 });
        expect((await mount({ indicator_placement: "outside" })).getGridOptions()).toMatchObject({ rows: 5 });
        expect((await mount({ indicator: "none", indicator_placement: "outside" })).getGridOptions()).toMatchObject({ rows: 4 });
        expect((await mount({ height: 330 })).getGridOptions()).toMatchObject({ rows: 6 });
        expect((await mount({ height: 330, indicator_placement: "outside" })).getGridOptions()).toMatchObject({ rows: 7 });
    });

    it("is never fewer rows than one of its cards needs, unless a height in pixels says so", async () => {
        const needs = async (config: Partial<RotatingCardConfig>, ...options: object[]) => {
            const element = await mount({ cards: cards(options.length), ...config });
            huiCards(element).forEach((child, index) => (child.getGridOptions = () => options[index] as never));
            return element.getGridOptions();
        };
        expect(await needs({}, { rows: 4, min_rows: 4 }, { rows: 5, min_rows: 2 })).toEqual({ rows: 5, min_rows: 4 });
        expect(await needs({ indicator_placement: "outside" }, { rows: 4, min_rows: 4 })).toEqual({ rows: 5, min_rows: 5 });
        expect(await needs({}, { min_rows: 3 })).toEqual({ rows: "auto", min_rows: 3 });
        expect(await needs({ height: 120 }, { rows: 4, min_rows: 4 })).toEqual({ rows: 2, min_rows: 2 });
    });

    it("follows its tallest card when one of them asks for no number of rows", async () => {
        const options = [{ rows: 4, min_rows: 4 }, { min_rows: 2 }, { rows: "auto" }];
        for (const other of options.slice(1)) {
            const element = await mount({ cards: cards(2), indicator_placement: "outside" });
            huiCards(element).forEach((child, index) => (child.getGridOptions = () => [options[0], other][index] as never));
            expect(element.getGridOptions()).toEqual({ rows: "auto", min_rows: 5 });
        }
    });

    it("is the height it is given outside a sections view, and its cards' own in one", async () => {
        const element = await mount({ height: 230 });
        expect(element.shadowRoot!.querySelector<HTMLElement>(".frame")!.style.height).toBe("230px");
        element.layout = "grid";
        await element.updateComplete;
        expect(element.shadowRoot!.querySelector<HTMLElement>(".frame")!.style.height).toBe("");
    });
});

describe("the transition", () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => {
        vi.useRealTimers();
        document.body.replaceChildren();
    });

    const transforms = (element: RotatingCard) =>
        [...element.shadowRoot!.querySelectorAll<HTMLElement>(".slide")].map((slide) => slide.style.transform);

    it("slides the cards the configured way for the time it is given", async () => {
        const element = await mount({ interval: 5, effect: "slide", slide_direction: "up", transition_time: 2 });
        await tick(element, 5000);
        expect(transforms(element)).toEqual(["translateY(calc(-100% - 8px))", "translateY(0)", ""]);
        expect(element.shadowRoot!.querySelectorAll<HTMLElement>(".slide")[1].style.transition).toContain("transform 2000ms");
        await tick(element, 3000);
        expect(transforms(element)[0]).toBe("translateY(calc(-100% - 8px))");
        await endTransition(element, 1, "transform");
        expect(transforms(element)).toEqual(["", "", ""]);
    });

    it.each([
        ["left", "translateX(calc(-100% - 8px))", "translateX(calc(100% + 8px))"],
        ["right", "translateX(calc(100% + 8px))", "translateX(calc(-100% - 8px))"],
        ["up", "translateY(calc(-100% - 8px))", "translateY(calc(100% + 8px))"],
        ["down", "translateY(calc(100% + 8px))", "translateY(calc(-100% - 8px))"],
    ] as const)("moves the cards %s going forward, and the other way going back", async (slide_direction, forward, back) => {
        const element = await mount({ interval: 5, effect: "slide", slide_direction, swipe: true });
        await tick(element, 5000);
        expect(transforms(element)[0]).toBe(forward);
        element.shadowRoot!.querySelectorAll<HTMLElement>(".dot")[0].click();
        await element.updateComplete;
        expect(transforms(element)[1]).toBe(back);
    });

    it("starts the timeline afresh only once the card has come in", async () => {
        const element = await mount({ interval: 5, indicator: "timeline", transition_time: 2 });
        await tick(element, 5000);
        const before = element.shadowRoot!.querySelector<HTMLElement>(".fill")!;
        await tick(element, 2600);
        await endTransition(element, 1, "opacity");
        const fill = element.shadowRoot!.querySelector<HTMLElement>(".fill")!;
        expect(fill).not.toBe(before);
        expect(fill.style.animationDuration).toBe("5000ms");
        expect(fill.style.animationDelay).toBe("0ms");
    });

    it("changes the card only when the timeline has run out, if a busy page started it late", async () => {
        const element = await mount({ interval: 5, indicator: "timeline" });
        let asked = 0;
        const late = { playState: "running", effect: { getComputedTiming: () => ({ endTime: 5000, localTime: 4000 }) } };
        element.shadowRoot!.querySelector<HTMLElement>(".fill")!.getAnimations = () => (asked++ === 0 ? [late as never] : []);
        await tick(element, 5000);
        expect(active(element)).toBe(0);
        await tick(element, 999);
        expect(active(element)).toBe(0);
        await tick(element, 1);
        expect(active(element)).toBe(1);
    });

    it("hides the timeline while the cards move, and while a finger drags them", async () => {
        const element = await mount({ interval: 5, indicator: "timeline", effect: "slide", transition_time: 2, swipe: true });
        const hidden = () => element.shadowRoot!.querySelector(".timeline")!.classList.contains("hidden");
        expect(hidden()).toBe(false);
        await tick(element, 5000);
        expect(hidden()).toBe(true);
        await tick(element, 3000);
        expect(hidden()).toBe(true);
        await endTransition(element, 1, "transform");
        expect(hidden()).toBe(false);
        const stage = element.shadowRoot!.querySelector<HTMLElement>(".stage")!;
        Object.defineProperty(stage, "clientWidth", { value: 400 });
        stage.getBoundingClientRect = () => ({ top: 0, height: 300, left: 0, width: 400 }) as DOMRect;
        const on = huiCards(element)[1];
        const event = (type: string, x: number) =>
            new PointerEvent(type, { pointerId: 1, pointerType: "touch", clientX: x, clientY: 150, bubbles: true, composed: true });
        on.dispatchEvent(event("pointerdown", 300));
        on.dispatchEvent(event("pointermove", 250));
        await element.updateComplete;
        expect(hidden()).toBe(true);
        on.dispatchEvent(event("pointercancel", 250));
        await element.updateComplete;
        expect(hidden()).toBe(false);
    });

    it("fades for the time it is given", async () => {
        const element = await mount({ transition_time: 1.5 });
        expect(element.shadowRoot!.querySelector<HTMLElement>(".stage")!.style.getPropertyValue("--rotating-card-transition")).toBe(
            "1500ms",
        );
    });
});

describe("without automatic changes", () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => {
        vi.useRealTimers();
        document.body.replaceChildren();
    });

    it("stays on its card, and leaves out what would count the time", async () => {
        const element = await mount({ auto_rotate: false, countdown: true });
        await tick(element, 60000);
        expect(active(element)).toBe(0);
        expect(element.shadowRoot!.querySelector(".countdown")).toBeNull();
        expect(element.shadowRoot!.querySelector(".dots")).not.toBeNull();
        const timeline = await mount({ auto_rotate: false, indicator: "timeline", indicator_placement: "outside" });
        expect(timeline.shadowRoot!.querySelector(".timeline")).toBeNull();
        expect(timeline.getGridOptions()).toMatchObject({ rows: 4 });
    });

    it("still changes the card at a tapped dot, and stays there", async () => {
        const element = await mount({ auto_rotate: false, swipe: true, resume_after: 0 });
        element.shadowRoot!.querySelectorAll<HTMLElement>(".dot")[2].click();
        await element.updateComplete;
        expect(active(element)).toBe(2);
        await endTransition(element, 2, "opacity");
        await tick(element, 60000);
        expect(active(element)).toBe(2);
    });
});

describe("the countdown", () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => {
        vi.useRealTimers();
        document.body.replaceChildren();
    });

    const countdown = (element: RotatingCard) => element.shadowRoot!.querySelector(".countdown");

    const text = (element: RotatingCard) => countdown(element)!.textContent!.trim();

    const hidePage = async (element: RotatingCard) => {
        const visibility = vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
        document.dispatchEvent(new Event("visibilitychange"));
        await element.updateComplete;
        return async () => {
            visibility.mockRestore();
            document.dispatchEvent(new Event("visibilitychange"));
            await element.updateComplete;
        };
    };

    it("counts the whole seconds down to 0, and shows 0 while the cards change", async () => {
        const element = await mount({ interval: 5, countdown: true });
        expect(text(element)).toBe("5 s");
        await tick(element, 999);
        expect(text(element)).toBe("5 s");
        await tick(element, 1);
        expect(text(element)).toBe("4 s");
        await tick(element, 3000);
        expect(text(element)).toBe("1 s");
        await tick(element, 1000);
        expect(text(element)).toBe("0 s");
        await tick(element, 500);
        expect(text(element)).toBe("0 s");
        await endTransition(element, 1, "opacity");
        expect(text(element)).toBe("5 s");
    });

    it("is drawn once a second, and not at all while the rotation is held", async () => {
        const element = await mount({ interval: 60, countdown: true });
        const drawn = vi.spyOn(element as unknown as { render(): unknown }, "render");
        for (let i = 0; i < 100; i++) await tick(element, 100);
        expect(drawn).toHaveBeenCalledTimes(10);
        const showPage = await hidePage(element);
        drawn.mockClear();
        for (let i = 0; i < 50; i++) await tick(element, 100);
        expect(drawn).not.toHaveBeenCalled();
        await showPage();
        expect(text(element)).toBe("50 s");
    });

    it("draws nothing by the second without a countdown", async () => {
        const element = await mount({ interval: 60 });
        const drawn = vi.spyOn(element as unknown as { render(): unknown }, "render");
        for (let i = 0; i < 50; i++) await tick(element, 100);
        expect(drawn).not.toHaveBeenCalled();
    });

    it("keeps to the run's end when a busy page is late with a second", async () => {
        const element = await mount({ interval: 5, countdown: true });
        // The timers go off 700 ms late.
        const now = performance.now.bind(performance);
        const late = vi.spyOn(performance, "now").mockImplementation(() => now() + 700);
        await tick(element, 1000);
        expect(text(element)).toBe("4 s");
        await tick(element, 299);
        expect(text(element)).toBe("4 s");
        await tick(element, 1);
        expect(text(element)).toBe("3 s");
        late.mockRestore();
    });

    it("counts on when the device's clock is set, as the rotation does", async () => {
        const element = await mount({ interval: 30, countdown: true });
        await tick(element, 1000);
        vi.setSystemTime(Date.now() + 3600_000);
        await tick(element, 1000);
        expect(text(element)).toBe("28 s");
        vi.setSystemTime(Date.now() - 7200_000);
        await tick(element, 1000);
        expect(text(element)).toBe("27 s");
        expect(active(element)).toBe(0);
    });

    it("starts an interval of part seconds with a short first second, so it still ends on 0 with the card", async () => {
        const element = await mount({ interval: 2.5, countdown: true });
        expect(text(element)).toBe("3 s");
        await tick(element, 500);
        expect(text(element)).toBe("2 s");
        await tick(element, 2000);
        expect(text(element)).toBe("0 s");
        expect(active(element)).toBe(1);
    });

    it("stops counting while the rotation is held, and goes on from where it was", async () => {
        const element = await mount({ interval: 5, countdown: true });
        await tick(element, 2400);
        const showPage = await hidePage(element);
        await tick(element, 60000);
        expect(text(element)).toBe("3 s");
        await showPage();
        await tick(element, 599);
        expect(text(element)).toBe("3 s");
        await tick(element, 1);
        expect(text(element)).toBe("2 s");
    });

    it("counts the wait after a tap on a dot with the card's interval, without stopping", async () => {
        const element = await mount({ interval: 5, countdown: true, swipe: true, resume_after: 10 });
        await tick(element, 2000);
        element.shadowRoot!.querySelectorAll<HTMLButtonElement>("button.dot")[2].click();
        await element.updateComplete;
        endTransition(element, 2, "opacity");
        await element.updateComplete;
        expect(text(element)).toBe("15 s");
        await tick(element, 14999);
        expect(text(element)).toBe("1 s");
        expect(active(element)).toBe(2);
        await tick(element, 1);
        expect(active(element)).toBe(0);
    });

    it("counts on with the timeline, if a busy page started it late", async () => {
        const element = await mount({ interval: 5, countdown: true, indicator: "timeline" });
        let asked = 0;
        const late = { playState: "running", effect: { getComputedTiming: () => ({ endTime: 5000, localTime: 3400 }) } };
        element.shadowRoot!.querySelector<HTMLElement>(".fill")!.getAnimations = () => (asked++ === 0 ? [late as never] : []);
        for (let second = 0; second < 5; second++) await tick(element, 1000);
        expect(text(element)).toBe("2 s");
        await tick(element, 600);
        expect(text(element)).toBe("1 s");
        expect(active(element)).toBe(0);
        await tick(element, 1000);
        expect(active(element)).toBe(1);
    });

    it("is not drawn unless asked for, nor while the card stands still", async () => {
        expect(countdown(await mount({}))).toBeNull();
        expect(countdown(await mount({ countdown: true, cards: cards(1) }))).toBeNull();
    });

    it("shares one group with the dots in the same spot, and has its own elsewhere", async () => {
        const together = await mount({ countdown: true });
        const groups = together.shadowRoot!.querySelectorAll(".overlay .group");
        expect(groups).toHaveLength(1);
        expect(groups[0].querySelector(".dots")).not.toBeNull();
        expect(groups[0].querySelector(".countdown")).not.toBeNull();
        const apart = await mount({ countdown: true, countdown_position: "top", countdown_placement: "outside" });
        expect(apart.shadowRoot!.querySelector(".overlay.at-bottom .dots")).not.toBeNull();
        expect(apart.shadowRoot!.querySelector(".overlay.at-bottom .countdown")).toBeNull();
        expect(apart.shadowRoot!.querySelector(".strip.top .countdown")).not.toBeNull();
        expect(apart.shadowRoot!.querySelector(".strip.top .dots")).toBeNull();
    });

    it("keeps off the timeline's edge in a spot they share", async () => {
        const element = await mount({ countdown: true, indicator: "timeline" });
        const overlay = element.shadowRoot!.querySelector(".overlay")!;
        expect(overlay.classList.contains("with-timeline")).toBe(true);
        expect(overlay.querySelector(".group.with-timeline .countdown")).not.toBeNull();
    });

    it("asks a sections view for a row more when it is outside", async () => {
        expect((await mount({ countdown: true, countdown_placement: "outside" })).getGridOptions()).toMatchObject({ rows: 5 });
        expect((await mount({ countdown: true, indicator: "none" })).getGridOptions()).toMatchObject({ rows: 4 });
    });
});

describe("the timer", () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => {
        vi.useRealTimers();
        document.body.replaceChildren();
    });

    it("goes on as it was when a card that isn't shown hides or shows", async () => {
        const element = await mount({ interval: 5 });
        await tick(element, 3000);
        huiCards(element)[2].setAttribute("hidden", "");
        huiCards(element)[2].dispatchEvent(new CustomEvent("card-visibility-changed", { bubbles: true, composed: true }));
        await tick(element, 1999);
        expect(active(element)).toBe(0);
        await tick(element, 1);
        expect(active(element)).toBe(1);
    });

    it("goes on as it was when the page shows again without having been hidden", async () => {
        const element = await mount({ interval: 5 });
        await tick(element, 3000);
        document.dispatchEvent(new Event("visibilitychange"));
        await tick(element, 1999);
        expect(active(element)).toBe(0);
        await tick(element, 1);
        expect(active(element)).toBe(1);
    });
});

describe("swiping", () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => {
        vi.useRealTimers();
        document.body.replaceChildren();
    });

    /** A card 400 px wide and 300 px tall from the top of the page, as happy-dom lays nothing out. */
    async function swipeable(config: Partial<RotatingCardConfig>): Promise<RotatingCard> {
        const element = await mount({ interval: 10, swipe: true, ...config });
        const root = element.shadowRoot!;
        const stage = root.querySelector<HTMLElement>(".stage")!;
        Object.defineProperty(stage, "clientWidth", { value: 400 });
        stage.getBoundingClientRect = () => ({ top: 0, height: 300, left: 0, width: 400 }) as DOMRect;
        return element;
    }

    function drag(on: Element, from: [number, number], to: [number, number]): void {
        const event = (type: string, [x, y]: [number, number]) =>
            new PointerEvent(type, { pointerId: 1, pointerType: "touch", clientX: x, clientY: y, bubbles: true, composed: true });
        on.dispatchEvent(event("pointerdown", from));
        on.dispatchEvent(event("pointermove", [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2]));
        on.dispatchEvent(event("pointermove", to));
        on.dispatchEvent(event("pointerup", to));
    }

    it("changes the card past a fifth of its width, either way, and not before", async () => {
        const element = await swipeable({});
        drag(huiCards(element)[0], [300, 150], [250, 150]);
        await element.updateComplete;
        expect(active(element)).toBe(0);
        drag(huiCards(element)[0], [300, 150], [190, 150]);
        await element.updateComplete;
        expect(active(element)).toBe(1);
        drag(huiCards(element)[1], [100, 150], [300, 150]);
        await element.updateComplete;
        expect(active(element)).toBe(0);
    });

    it("takes the arrow keys on the card itself when there are no dots to focus, but not from a card inside", async () => {
        const press = (on: Element, key: string) => on.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, composed: true }));
        const element = await swipeable({ indicator: "none", auto_rotate: false });
        const frame = element.shadowRoot!.querySelector<HTMLElement>(".frame")!;
        expect(frame.getAttribute("tabindex")).toBe("0");
        expect(frame.getAttribute("aria-label")).toBe("Card 1 of 3");
        press(frame, "ArrowRight");
        await element.updateComplete;
        expect(active(element)).toBe(1);
        expect(frame.getAttribute("aria-label")).toBe("Card 2 of 3");
        press(huiCards(element)[1], "ArrowRight");
        await element.updateComplete;
        expect(active(element)).toBe(1);
        press(frame, "ArrowLeft");
        await element.updateComplete;
        expect(active(element)).toBe(0);
        for (const config of [{}, { swipe: false, indicator: "none" as const }]) {
            const plain = (await swipeable(config)).shadowRoot!.querySelector(".frame")!;
            expect(plain.hasAttribute("tabindex")).toBe(false);
            expect(plain.hasAttribute("role")).toBe(false);
        }
    });

    it("leaves a drag that goes more up or down than sideways to the page", async () => {
        const element = await swipeable({});
        drag(huiCards(element)[0], [300, 100], [200, 250]);
        await element.updateComplete;
        expect(active(element)).toBe(0);
        await tick(element, 10000);
        expect(active(element)).toBe(1);
    });

    it("takes the touch from the browser only for a sideways drag", async () => {
        for (const [x, y, taken] of [
            [100, 160, true],
            [190, 250, false],
        ] as const) {
            const stage = (await swipeable({})).shadowRoot!.querySelector(".stage")!;
            const pointer = (type: string, clientX: number, clientY: number) =>
                new PointerEvent(type, { pointerId: 1, pointerType: "touch", clientX, clientY, bubbles: true, composed: true });
            stage.dispatchEvent(pointer("pointerdown", 200, 150));
            stage.dispatchEvent(pointer("pointermove", x, y));
            const touch = new Event("touchmove", { bubbles: true, cancelable: true });
            stage.dispatchEvent(touch);
            expect(touch.defaultPrevented).toBe(taken);
        }
    });

    it("starts a swipe only in its area, except on the strip of an indicator outside", async () => {
        const element = await swipeable({ swipe_area: "bottom_half", indicator_placement: "outside" });
        drag(huiCards(element)[0], [300, 100], [100, 100]);
        await element.updateComplete;
        expect(active(element)).toBe(0);
        drag(huiCards(element)[0], [300, 200], [100, 200]);
        await element.updateComplete;
        expect(active(element)).toBe(1);
        drag(element.shadowRoot!.querySelector(".strip")!, [300, 310], [100, 310]);
        await element.updateComplete;
        expect(active(element)).toBe(2);
    });

    // The click that ends a mouse's drag is swallowed at the card. A finger's drag ends without one, so the swallowing
    // must not wait for the next tap, which would lose it on its way up and lose its default action.
    const click = () => new MouseEvent("click", { bubbles: true, composed: true, cancelable: true });
    const press = (on: Element, type: string) =>
        on.dispatchEvent(
            new PointerEvent(type, { pointerId: 2, pointerType: "touch", clientX: 200, clientY: 150, bubbles: true, composed: true }),
        );

    it("swallows the click that ends a mouse's swipe, however late it comes", async () => {
        const element = await swipeable({});
        drag(huiCards(element)[0], [300, 150], [100, 150]);
        await tick(element, 100);
        const late = click();
        huiCards(element)[1].dispatchEvent(late);
        expect(late.defaultPrevented).toBe(true);
    });

    it("lets the next tap through after a finger's swipe, which ends without a click", async () => {
        const element = await swipeable({});
        const taps = vi.fn();
        document.addEventListener("click", taps);
        drag(huiCards(element)[0], [300, 150], [100, 150]);
        await tick(element, 1000);
        press(huiCards(element)[1], "pointerdown");
        press(huiCards(element)[1], "pointerup");
        const tap = click();
        huiCards(element)[1].dispatchEvent(tap);
        document.removeEventListener("click", taps);
        expect(taps).toHaveBeenCalledTimes(1);
        expect(tap.defaultPrevented).toBe(false);
    });

    it("rotates again after the card leaves the page in the middle of a swipe", async () => {
        const element = await swipeable({});
        const on = huiCards(element)[0];
        const event = (type: string, x: number) =>
            new PointerEvent(type, { pointerId: 1, pointerType: "touch", clientX: x, clientY: 150, bubbles: true, composed: true });
        on.dispatchEvent(event("pointerdown", 300));
        on.dispatchEvent(event("pointermove", 250));
        on.dispatchEvent(event("pointermove", 200));
        element.remove();
        document.body.append(element);
        await tick(element, 10000);
        expect(active(element)).toBe(1);
    });

    it("gives the card swiped to its own interval when the rotation goes on at once", async () => {
        const element = await swipeable({
            resume_after: 0,
            cards: [{ type: "a" }, { type: "b", view_layout: { interval: 30 } }, { type: "c" }],
        });
        drag(huiCards(element)[0], [300, 150], [100, 150]);
        await tick(element, 400);
        await endTransition(element, 1, "transform");
        await tick(element, 29999);
        expect(active(element)).toBe(1);
        await tick(element, 1);
        expect(active(element)).toBe(2);
    });
});

describe("without cards", () => {
    afterEach(() => document.body.replaceChildren());

    it("asks for them on a dashboard too, in two rows of a sections view", async () => {
        const element = await mount({ cards: [] });
        expect(element.shadowRoot!.querySelector(".look-message-words")!.textContent).toBe(
            "Add the cards to rotate in the card's settings",
        );
        expect(element.getGridOptions()).toEqual({ rows: 2, min_rows: 2 });
    });
});

describe("the editor's preview", () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => {
        vi.useRealTimers();
        // The editor's choice is kept for the whole page, so a test that fails halfway must not leave one to the next.
        window.dispatchEvent(new CustomEvent("rotating-card-editor-select", { detail: { cards: [], index: -1 } }));
        document.body.replaceChildren();
    });

    const select = (cards: unknown[], index: number) =>
        window.dispatchEvent(new CustomEvent("rotating-card-editor-select", { detail: { cards, index } }));

    it("shows the card whose tab is chosen and holds there, until the tab for adding a card is chosen", async () => {
        const element = await mount({ interval: 5 });
        element.preview = true;
        await element.updateComplete;
        select(cards(3), 2);
        await element.updateComplete;
        expect(active(element)).toBe(2);
        await tick(element, 60000);
        expect(active(element)).toBe(2);
        select(cards(3), -1);
        await tick(element, 5000);
        expect(active(element)).toBe(0);
    });

    it("gives the card whose tab is chosen its whole time on the countdown", async () => {
        const element = await mount({ interval: 10, countdown: true });
        element.preview = true;
        await tick(element, 7000);
        const seconds = () => element.shadowRoot!.querySelector(".countdown")!.textContent!.trim();
        expect(seconds()).toBe("3 s");
        select(cards(3), 1);
        await element.updateComplete;
        expect(seconds()).toBe("10 s");
    });

    it("leaves the wait after a tap out of the time of the card whose tab is chosen next", async () => {
        const element = await mount({ interval: 10, countdown: true, swipe: true, resume_after: 30, effect: "none" });
        element.preview = true;
        await element.updateComplete;
        const seconds = () => element.shadowRoot!.querySelector(".countdown")!.textContent!.trim();
        element.shadowRoot!.querySelectorAll<HTMLButtonElement>("button.dot")[2].click();
        await element.updateComplete;
        await endTransition(element, 2, "opacity");
        expect(seconds()).toBe("40 s");
        select(cards(3), 1);
        await element.updateComplete;
        expect(seconds()).toBe("10 s");
    });

    // Home Assistant makes a new preview on every change in the editor, and tells it that it is one only after its config.
    it("shows the chosen tab's card in a new preview, made after the tab was chosen", async () => {
        select(cards(3), 1);
        const element = document.createElement("rotating-card");
        element.setConfig({ type: "custom:rotating-card", cards: cards(3), interval: 5 });
        element.hass = { language: "en" };
        document.body.append(element);
        element.preview = true;
        await element.updateComplete;
        expect(active(element)).toBe(1);
        await tick(element, 60000);
        expect(active(element)).toBe(1);
    });

    it("follows only the editor of the same cards, and never on a dashboard", async () => {
        const preview = await mount({ interval: 5 });
        preview.preview = true;
        const dashboard = document.createElement("rotating-card");
        dashboard.setConfig({ type: "custom:rotating-card", cards: cards(3), interval: 5 });
        dashboard.hass = { language: "en" };
        document.body.append(dashboard);
        await preview.updateComplete;
        select(cards(4), 2);
        await preview.updateComplete;
        expect(active(preview)).toBe(0);
        select(cards(3), 2);
        await preview.updateComplete;
        await dashboard.updateComplete;
        expect(active(preview)).toBe(2);
        expect(active(dashboard)).toBe(0);
    });
});

describe("the editor", () => {
    it("waits for Home Assistant's stack to load before asking it for its editor parts", async () => {
        const parts = vi.fn(async () => undefined);
        (window as unknown as { loadCardHelpers: unknown }).loadCardHelpers = async () => ({
            createCardElement: async () => document.createElement("late-stack-card"),
        });
        const pending = (customElements.get("rotating-card") as unknown as { getConfigElement(): Promise<HTMLElement> }).getConfigElement();
        await new Promise((resolve) => setTimeout(resolve, 10));
        customElements.define(
            "late-stack-card",
            class extends HTMLElement {
                static getConfigElement = parts;
            },
        );
        expect((await pending).localName).toBe("rotating-card-editor");
        expect(parts).toHaveBeenCalledOnce();
    });
});

describe("under reduced motion", () => {
    beforeEach(() => {
        vi.useFakeTimers();
        vi.spyOn(window, "matchMedia").mockReturnValue({ matches: true } as MediaQueryList);
    });
    afterEach(() => {
        vi.restoreAllMocks();
        vi.useRealTimers();
        document.body.replaceChildren();
    });

    it("moves the timeline once a second, still ending with the card", async () => {
        const element = await mount({ indicator: "timeline", interval: 4.5 });
        const style = element.shadowRoot!.querySelector<HTMLElement>(".fill")!.getAttribute("style")!;
        expect(style).toContain("animation-duration:5000ms");
        expect(style).toContain("animation-delay:-500ms");
        expect(style).toContain("steps(5)");
    });

    it.each(["fade", "slide"] as const)("changes the card at once instead of a %s", async (effect) => {
        const element = await mount({ effect, indicator: "timeline", interval: 5 });
        await tick(element, 5000);
        expect(active(element)).toBe(1);
        expect(element.shadowRoot!.querySelector(".timeline")!.classList.contains("hidden")).toBe(false);
        // The next card's interval starts at the change itself, with no transition to wait for.
        await tick(element, 5000);
        expect(active(element)).toBe(2);
    });

    it("ends a swipe without a slide", async () => {
        const element = await mount({ swipe: true });
        const stage = element.shadowRoot!.querySelector<HTMLElement>(".stage")!;
        Object.defineProperty(stage, "clientWidth", { value: 400 });
        stage.getBoundingClientRect = () => ({ top: 0, height: 300, left: 0, width: 400 }) as DOMRect;
        const on = huiCards(element)[0];
        for (const [type, x] of [
            ["pointerdown", 300],
            ["pointermove", 200],
            ["pointerup", 100],
        ] as const) {
            on.dispatchEvent(new PointerEvent(type, { pointerId: 1, clientX: x, clientY: 150, bubbles: true, composed: true }));
        }
        await element.updateComplete;
        expect(active(element)).toBe(1);
        expect(stage.classList.contains("moving")).toBe(false);
        for (const slide of element.shadowRoot!.querySelectorAll<HTMLElement>(".slide")) {
            expect(slide.style.transform).toBe("");
        }
    });
});
