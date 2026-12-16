import { afterEach, describe, expect, it } from "vitest";

import { cardInterval, settings } from "../src/config";
import { DEFAULTS, configFromForm, schema, withCardInterval } from "../src/editor";
import { claimsSideways, inSwipeArea, nextIndex } from "../src/navigation";

const card = { type: "markdown", content: "A" };

describe("settings", () => {
    it("fill in every default", () => {
        expect(settings({ type: "custom:rotating-card", cards: [card] })).toEqual({
            cards: [card],
            autoRotate: true,
            interval: 10,
            effect: "fade",
            transitionTime: 0.5,
            direction: "left",
            indicator: "dots",
            position: "bottom",
            placement: "inside",
            countdown: false,
            countdownPosition: "bottom",
            countdownPlacement: "inside",
            hiddenCards: "live",
            swipe: false,
            swipeArea: "all",
            resumeAfter: 30,
            height: undefined,
        });
    });

    it("refuse what can't be meant, naming the option", () => {
        expect(() => settings({ type: "x" } as never)).toThrow("cards");
        expect(() => settings({ type: "x", cards: [{} as never] })).toThrow("Card 1 needs a type");
        expect(() => settings({ type: "x", cards: [], interval: 0 })).toThrow("interval");
        expect(() => settings({ type: "x", cards: [], effect: "spin" as never })).toThrow("effect must be one of fade, slide, none");
        expect(() => settings({ type: "x", cards: [], resume_after: -1 })).toThrow("resume_after");
        expect(() => settings({ type: "x", cards: [], countdown_position: "middle" as never })).toThrow("countdown_position");
        expect(() => settings({ type: "x", cards: [], countdown_placement: "beside" as never })).toThrow("countdown_placement");
        expect(() => settings({ type: "x", cards: [], transition_time: 0 })).toThrow("transition_time must be a number of at least 0.1");
        expect(() => settings({ type: "x", cards: [], slide_direction: "back" as never })).toThrow(
            "slide_direction must be one of left, right, up, down",
        );
        expect(settings({ type: "x", cards: [], resume_after: 0 }).resumeAfter).toBe(0);
    });

    it("refuse in the page's language", () => {
        document.documentElement.lang = "fi";
        try {
            expect(() => settings({ type: "x", cards: [], interval: 0 })).toThrow("Asetuksen interval on oltava luku, vähintään 1");
        } finally {
            document.documentElement.lang = "";
        }
    });

    it("take a card's own interval over the shared one, no shorter than a second", () => {
        expect(cardInterval(card, 10)).toBe(10);
        expect(cardInterval({ ...card, view_layout: { interval: 25 } }, 10)).toBe(25);
        expect(cardInterval({ ...card, view_layout: { interval: 0 } }, 10)).toBe(1);
        expect(cardInterval({ ...card, view_layout: { interval: "5" } as never }, 10)).toBe(10);
    });
});

describe("nextIndex", () => {
    it("goes round, skipping hidden cards both ways", () => {
        expect(nextIndex([true, true, true], 2, 1)).toBe(0);
        expect(nextIndex([true, false, true], 0, 1)).toBe(2);
        expect(nextIndex([true, false, true], 0, -1)).toBe(2);
        expect(nextIndex([true, true, false], 0, -1)).toBe(1);
    });

    it("stays when no other card is shown, and leaves a hidden current card for a shown one", () => {
        expect(nextIndex([false, true, false], 1, 1)).toBe(1);
        expect(nextIndex([false, false, true], 2, 1)).toBe(2);
        expect(nextIndex([false, true, false], 0, 1)).toBe(1);
    });
});

describe("inSwipeArea", () => {
    // A card from y 100 to 400: thirds end at 200 and 300, the half at 250.
    it.each([
        ["all", 399, true],
        ["top_half", 249, true],
        ["top_half", 250, false],
        ["bottom_half", 250, true],
        ["top_third", 199, true],
        ["top_third", 200, false],
        ["middle_third", 200, true],
        ["middle_third", 300, false],
        ["bottom_third", 300, true],
        ["bottom_third", 299, false],
    ] as const)("%s at %i is %s", (area, y, inside) => {
        expect(inSwipeArea(area, y, 100, 300)).toBe(inside);
    });
});

describe("claimsSideways", () => {
    afterEach(() => document.body.replaceChildren());

    function tree(style: string, scrollWidth = 0, clientWidth = 0) {
        const host = document.createElement("div");
        const child = document.createElement("div");
        child.setAttribute("style", style);
        Object.defineProperty(child, "scrollWidth", { value: scrollWidth });
        Object.defineProperty(child, "clientWidth", { value: clientWidth });
        const leaf = document.createElement("span");
        child.append(leaf);
        host.append(child);
        document.body.append(host);
        return { host, path: [leaf, child, host, document.body] };
    }

    it("is true for a part that scrolls sideways, only while it has more than it shows", () => {
        const scrolling = tree("overflow-x: auto", 500, 300);
        expect(claimsSideways(scrolling.path, scrolling.host)).toBe(true);
        const fitting = tree("overflow-x: auto", 300, 300);
        expect(claimsSideways(fitting.path, fitting.host)).toBe(false);
    });

    it("is true for a touch-action that leaves sideways panning out, as a map's or a chart's", () => {
        for (const [value, claims] of [
            ["none", true],
            ["pan-y", true],
            ["pan-x", false],
            ["pan-x pan-y", false],
            ["manipulation", false],
            ["auto", false],
        ] as const) {
            const { host, path } = tree(`touch-action: ${value}`);
            expect(claimsSideways(path, host), value).toBe(claims);
        }
    });

    it("stops at the host, so the card's own touch-action doesn't count", () => {
        const { host, path } = tree("");
        host.style.touchAction = "pan-y";
        expect(claimsSideways(path, host)).toBe(false);
    });
});

describe("the editor", () => {
    const config = { type: "custom:rotating-card", cards: [card] };

    it("has a text for every choice", () => {
        const all = { indicator: "dots", countdown: true, swipe: true, effect: "slide" };
        const labels = JSON.stringify(schema("fi", all)).match(/"label":"[^"]*"/g)!;
        expect(labels).toHaveLength(26);
        for (const label of labels) expect(label).not.toContain("editor.");
    });

    it("has the card's own defaults", () => {
        const bare = { type: "x", cards: [] };
        expect(settings({ ...bare, ...DEFAULTS })).toEqual(settings(bare));
        expect(configFromForm(bare, DEFAULTS)).toEqual(bare);
    });

    it("offers the indicator's place only for one that is drawn", () => {
        const fields = (data: Record<string, unknown>) => {
            const section = schema("en", data).find((field) => field.name === "indicator_section") as { schema: { name: string }[] };
            return section.schema.map((field) => field.name);
        };
        const all = ["indicator", "indicator_position", "indicator_placement"];
        expect(fields({ auto_rotate: false, indicator: "dots" })).toEqual(all);
        expect(fields({ auto_rotate: true, indicator: "timeline" })).toEqual(all);
        expect(fields({ auto_rotate: false, indicator: "timeline" })).toEqual(["indicator"]);
        expect(fields({ auto_rotate: true, indicator: "none" })).toEqual(["indicator"]);
    });

    it("offers the transition whenever something uses it", () => {
        const sections = (data: object) => schema("en", data as never).map((field) => field.name);
        expect(sections({ auto_rotate: true, indicator: "none" })).toContain("transition_section");
        expect(sections({ auto_rotate: false, swipe: true, indicator: "none" })).toContain("transition_section");
        expect(sections({ auto_rotate: false, swipe: false, indicator: "dots" })).not.toContain("transition_section");
    });

    it("leaves defaults out of the config and keeps the cards last", () => {
        const next = configFromForm(config, { interval: 10, effect: "slide", swipe: false, indicator: "dots" });
        expect(next).toEqual({ type: "custom:rotating-card", effect: "slide", cards: [card] });
        expect(Object.keys(next).at(-1)).toBe("cards");
    });

    it("keeps a YAML-only option such as height", () => {
        expect(configFromForm({ ...config, height: 230 }, { effect: "fade" })).toEqual({ ...config, height: 230 });
    });

    it("sets a card's own interval in view_layout and removes it when emptied, keeping what else is there", () => {
        const timed = withCardInterval(card, 20);
        expect(timed).toEqual({ ...card, view_layout: { interval: 20 } });
        expect(withCardInterval(timed, undefined)).toEqual(card);
        const laid = { ...card, view_layout: { grid_column: "span 2" } };
        expect(withCardInterval(withCardInterval(laid, 5), undefined)).toEqual(laid);
    });
});
