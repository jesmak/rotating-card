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

describe("the rotation", () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => {
        vi.useRealTimers();
        document.body.replaceChildren();
    });

    it("moves to the next card at each interval and goes round", async () => {
        const element = await mount({ interval: 5 });
        expect(active(element)).toBe(0);
        await tick(element, 4999);
        expect(active(element)).toBe(0);
        await tick(element, 1);
        expect(active(element)).toBe(1);
        await tick(element, 10000);
        expect(active(element)).toBe(0);
    });

    it("gives a card its own interval", async () => {
        const element = await mount({ interval: 5, cards: [{ type: "a", view_layout: { interval: 20 } }, { type: "b" }] });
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
        visibility.mockReturnValue("visible");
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

    it("jumps to a tapped dot when swiping is on, and holds the rotation for resume_after", async () => {
        const element = await mount({ interval: 5, swipe: true, resume_after: 30 });
        const dots = element.shadowRoot!.querySelectorAll<HTMLButtonElement>("button.dot");
        expect(dots).toHaveLength(3);
        dots[2].click();
        await element.updateComplete;
        expect(active(element)).toBe(2);
        await tick(element, 29999);
        expect(active(element)).toBe(2);
        await tick(element, 1 + 5000);
        expect(active(element)).toBe(0);
    });

    // An effect's or an indicator's name given as a bare class once made the stage a slide and the overlay a dot group,
    // which hid the stage and let the overlay take every tap meant for the card under it.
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
        expect((await mount({ height: 230 })).getGridOptions()).toMatchObject({ rows: 4 });
        expect((await mount({ height: 230, indicator_placement: "outside" })).getGridOptions()).toMatchObject({ rows: 5 });
    });

    it("is the height it is given outside a sections view, and its cards' own in one", async () => {
        const element = await mount({ height: 230 });
        expect(element.shadowRoot!.querySelector<HTMLElement>(".frame")!.style.height).toBe("230px");
        element.layout = "grid";
        await element.updateComplete;
        expect(element.shadowRoot!.querySelector<HTMLElement>(".frame")!.style.height).toBe("");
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

    it("leaves a drag that goes more up or down than sideways to the page", async () => {
        const element = await swipeable({});
        drag(huiCards(element)[0], [300, 100], [200, 250]);
        await element.updateComplete;
        expect(active(element)).toBe(0);
        await tick(element, 10000);
        expect(active(element)).toBe(1);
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
        await tick(element, 10000);
        expect(active(element)).toBe(1);
        await tick(element, 20000);
        expect(active(element)).toBe(2);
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
