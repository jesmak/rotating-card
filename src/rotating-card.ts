import { LitElement, css, html, nothing, type PropertyValues, type TemplateResult } from "lit";
import { property, state } from "lit/decorators.js";
import { classMap } from "lit/directives/class-map.js";
import { keyed } from "lit/directives/keyed.js";

import { cardInterval, settings, type ChildConfig, type RotatingCardConfig, type Settings } from "./config";
import { EDITOR_SELECT_EVENT } from "./editor";
import { browserLanguage, translate } from "./localize/localize";
import { lookMessage, problem } from "./look";
import { COMMIT_SHARE, DRAG_SLOP, claimsSideways, inSwipeArea, nextIndex } from "./navigation";

declare const __CARD_VERSION__: string;
const CARD_VERSION = __CARD_VERSION__;

/** How long the end of a swipe and the change of a dot take, in milliseconds. */
const SETTLE_MS = 250;
/** How long past its time a transition may run before the card stops waiting for the browser to end it. */
const TRANSITION_GRACE_MS = 2000;

/** Home Assistant's own card wrapper, the one its stacks use: it creates the card and handles its visibility. */
export interface HuiCard extends HTMLElement {
    hass?: unknown;
    preview: boolean;
    config?: ChildConfig;
    load(): void;
    getCardSize(): number | Promise<number>;
    getGridOptions(): GridOptions;
}

export interface GridOptions {
    columns?: number | "full";
    rows?: number | "auto";
    min_columns?: number;
    max_columns?: number;
    min_rows?: number;
    max_rows?: number;
}

// The countdown animates a number and shows a whole number worked out from it, which needs both properties registered.
// An @property rule in a shadow root does nothing, so they are registered for the page, once.
for (const [name, syntax] of [
    ["--rotating-card-progress", "<number>"],
    ["--rotating-card-seconds", "<integer>"],
]) {
    try {
        window.CSS?.registerProperty?.({ name, syntax, inherits: false, initialValue: "0" });
    } catch {
        // Already registered by another copy of the card.
    }
}

/**
 * The card the editor's chosen tab shows, kept here as well as sent, since the dialog may hand the preview its new
 * config before or after the editor tells which card is chosen. The cards are compared as JSON, so only the preview of
 * the card being edited follows it.
 */
let editorChoice: { cards: string; index: number } | undefined;
// Stored here rather than by a card, as the editor may choose while Home Assistant has no preview made yet.
window.addEventListener(EDITOR_SELECT_EVENT, (event) => {
    const detail = (event as CustomEvent<{ cards: ChildConfig[]; index: number }>).detail;
    editorChoice = { cards: JSON.stringify(detail.cards), index: detail.index };
});

interface CardHelpers {
    createCardElement(config: { type: string; cards: [] }): HTMLElement | Promise<HTMLElement>;
}

interface Hass {
    language?: string;
    locale?: { language?: string };
}

interface Drag {
    pointer: number;
    x: number;
    y: number;
    dx: number;
    sideways: boolean;
    neighbour: number;
}

export class RotatingCard extends LitElement {
    @property({ attribute: false }) public hass?: Hass;
    @property({ type: Boolean }) public preview = false;
    @property({ attribute: false }) public layout?: string;

    @state() private _settings?: Settings;
    @state() private _active = 0;
    /** Counts the changes, so the timeline starts again on each. */
    @state() private _cycle = 0;
    @state() private _paused = false;
    /** Counts the timer's starts and stops, so the timeline is drawn afresh at each with what is left. */
    @state() private _runs = 0;
    /** While cards fade, slide or follow a finger, the timeline is hidden, as its track would cross the gap between them. */
    @state() private _transitioning = false;
    private _stopListening?: () => void;

    private _cards: HuiCard[] = [];
    private _cardsJson = "";
    private _timer?: number;
    private _dueAt = 0;
    private _remaining?: number;
    /** The wait after a swipe or a tap, added to the shown card's run, so the countdown and the timeline count it too. */
    private _holdMs = 0;
    private _editorChoice?: number;
    private _drag?: Drag;
    private _settle?: number;
    private _clipObserver?: ResizeObserver;
    private _dragged = false;

    /** Loads Home Assistant's stack editor first, which brings the card editor and the card picker the editor uses. */
    public static async getConfigElement(): Promise<HTMLElement> {
        const helpers = await (window as unknown as { loadCardHelpers(): Promise<CardHelpers> }).loadCardHelpers();
        const stack = await helpers.createCardElement({ type: "vertical-stack", cards: [] });
        // The stack comes back before its class has loaded on a page that has shown no stack yet, so its own constructor
        // has nothing to ask until the class is defined.
        await customElements.whenDefined(stack.localName);
        const Stack = customElements.get(stack.localName) as unknown as { getConfigElement(): Promise<unknown> };
        await Stack.getConfigElement();
        return document.createElement("rotating-card-editor");
    }

    public static getStubConfig(): RotatingCardConfig {
        return { type: "custom:rotating-card", cards: [] };
    }

    public setConfig(config: RotatingCardConfig): void {
        const next = settings(config);
        this._settings = next;
        const json = JSON.stringify(next.cards);
        if (json !== this._cardsJson) {
            this._cardsJson = json;
            this._buildCards(next.cards);
        }
        this._schedule(true);
    }

    public async getCardSize(): Promise<number> {
        if (this._settings?.height) {
            return Math.ceil(this._settings.height / 50);
        }
        const sizes = await Promise.all(this._cards.map((card) => card.getCardSize()));
        return Math.max(1, ...sizes);
    }

    /**
     * The largest of the children's own rows and columns, so a sections view gives the card the room its biggest card
     * asks for. The layout tab sets the card's own size over it, though never under the rows one of them needs. With a card
     * that asks for no number of rows, the rows are automatic. With no cards at all, it has room for saying so.
     */
    public getGridOptions(): GridOptions {
        if (this._settings && !this._settings.cards.length) {
            return { rows: 2, min_rows: 2 };
        }
        const options = this._cards.map((card) => card.getGridOptions?.() ?? {});
        const most = (key: "rows" | "min_rows" | "columns" | "min_columns"): number | undefined => {
            const numbers = options.map((option) => option[key]).filter((value): value is number => typeof value === "number");
            return numbers.length ? Math.max(...numbers) : undefined;
        };
        const height = this._settings?.height;
        // A card that asks for no number of rows is as tall as what it holds, so the frame follows its tallest card.
        const numbered = options.every((option) => typeof option.rows === "number");
        // A sections view's row is 56 px, with 8 px between rows.
        const asked = height ? Math.ceil((height + 8) / 64) : numbered ? most("rows") : undefined;
        const least = most("min_rows");
        const strip = this._outside() ? 1 : 0;
        const grid: GridOptions = { rows: "auto" };
        if (asked !== undefined) {
            grid.rows = (height ? asked : Math.max(asked, least ?? 0)) + strip;
        }
        if (least !== undefined) {
            // A height given in pixels is kept, even one too low for a card.
            grid.min_rows = (height ? Math.min(asked!, least) : least) + strip;
        }
        const columns = options.some((option) => option.columns === "full") ? "full" : most("columns");
        if (columns !== undefined) {
            grid.columns = columns;
        }
        const minColumns = most("min_columns");
        if (minColumns !== undefined) {
            grid.min_columns = minColumns;
        }
        return grid;
    }

    public connectedCallback(): void {
        super.connectedCallback();
        document.addEventListener("visibilitychange", this._onPageVisibility);
        window.addEventListener(EDITOR_SELECT_EVENT, this._onEditorSelect);
        this._schedule();
    }

    public disconnectedCallback(): void {
        super.disconnectedCallback();
        document.removeEventListener("visibilitychange", this._onPageVisibility);
        window.removeEventListener(EDITOR_SELECT_EVENT, this._onEditorSelect);
        this._clipObserver?.disconnect();
        this._clipObserver = undefined;
        // A drag cut off by the card leaving the page gets no pointerup, and would hold the rotation for good.
        this._drag = undefined;
        this._finishSlide();
        this._pause();
    }

    private _buildCards(configs: ChildConfig[]): void {
        const create = (): void => {
            this._cards = configs.map((config) => {
                const card = document.createElement("hui-card") as HuiCard;
                card.hass = this.hass;
                card.preview = this.preview;
                card.config = config;
                card.load();
                return card;
            });
            this._active = Math.min(this._active, Math.max(0, this._cards.length - 1));
            this._editorChoice = undefined;
            this._followEditor();
            this._schedule(true);
            this.requestUpdate();
        };
        // Home Assistant defines its card wrapper with the dashboard, before any card is configured. Waiting covers a
        // page that configures the card earlier than that.
        if (customElements.get("hui-card")) {
            create();
        } else {
            customElements.whenDefined("hui-card").then(create);
        }
    }

    /**
     * Home Assistant hands the card every state change in the house. It goes on to the cards, and the card itself, which
     * reads only the language, is drawn again only for another one.
     */
    protected shouldUpdate(changed: PropertyValues<this>): boolean {
        const previous = changed.get("hass") as Hass | undefined;
        if (changed.size !== 1 || !previous || this._language(previous) !== this._language(this.hass)) {
            return true;
        }
        this._giveHass();
        return false;
    }

    protected willUpdate(changed: PropertyValues<this>): void {
        // Home Assistant creates a preview's card anew on every change, and sets preview only after the config.
        if (changed.has("preview")) {
            this._followEditor();
            this._cards.forEach((card) => (card.preview = this.preview));
        }
        if (changed.has("hass")) {
            this._giveHass();
        }
    }

    private _giveHass(): void {
        this._cards.forEach((card, index) => {
            if (this._receives(index)) {
                card.hass = this.hass;
            }
        });
    }

    /** Whether a card gets every update of Home Assistant's state, or only when it is shown. */
    private _receives(index: number): boolean {
        return this._settings?.hiddenCards !== "frozen" || index === this._active || this.preview;
    }

    private _visible(): boolean[] {
        return this._cards.map((card) => !card.hasAttribute("hidden"));
    }

    private _outside(): boolean {
        const s = this._settings;
        if (!s) {
            return false;
        }
        const indicator = s.indicator === "dots" || (s.indicator === "timeline" && s.autoRotate);
        return (indicator && s.placement === "outside") || (s.countdown && s.autoRotate && s.countdownPlacement === "outside");
    }

    protected render(): TemplateResult | typeof nothing {
        const s = this._settings;
        if (!s) {
            return nothing;
        }
        if (!s.cards.length) {
            return html`<ha-card class="empty">${problem("setup", this._text("common.empty"))}</ha-card>`;
        }
        // The cards are made once Home Assistant's wrapper for them is there.
        if (!this._cards.length) {
            return nothing;
        }
        const visible = this._visible();
        const shown = visible.filter(Boolean).length;
        const spot = (placement: Settings["placement"], position: Settings["position"]) =>
            shown > 1 ? this._spot(visible, placement, position) : undefined;
        const strip = (position: Settings["position"]) => {
            const content = spot("outside", position);
            return content ? html`<div class=${`strip ${position}`}>${content.html}</div>` : nothing;
        };
        const overlay = (position: Settings["position"]) => {
            const content = spot("inside", position);
            return content
                ? html`<div class=${classMap({ overlay: true, [`at-${position}`]: true, [`with-${content.kind}`]: true })}>
                      ${content.html}
                  </div>`
                : nothing;
        };
        // Without dots to focus, the arrow keys work on the card itself.
        const keys = s.swipe && shown > 1 && s.indicator !== "dots";
        const height = s.height && this.layout !== "grid" ? `${s.height}px` : "";
        return html`
            <div
                class=${classMap({ frame: true, swipe: s.swipe && shown > 1 })}
                style=${height ? `height:${height}` : ""}
                tabindex=${keys ? "0" : nothing}
                role=${keys ? "group" : nothing}
                aria-label=${keys ? this._cardOf(visible.slice(0, this._active).filter(Boolean).length, shown) : nothing}
                @keydown=${keys ? this._onFrameKey : nothing}
                @pointerdown=${this._onPointerDown}
                @pointermove=${this._onPointerMove}
                @pointerup=${this._onPointerUp}
                @pointercancel=${this._onPointerCancel}
                @touchmove=${s.swipe ? this._touchMove : nothing}
                @click=${this._swallowDragClick}
            >
                ${strip("top")}
                <div
                    class=${classMap({ stage: true, [`effect-${s.effect}`]: true })}
                    style=${`--rotating-card-transition: ${s.transitionTime * 1000}ms`}
                    @card-visibility-changed=${this._onCardVisibility}
                >
                    ${this._cards.map(
                        (card, index) =>
                            html`<div
                                class=${classMap({ slide: true, active: index === this._active })}
                                aria-hidden=${index === this._active ? "false" : "true"}
                            >
                                ${card}
                            </div>`,
                    )}
                    ${overlay("top")} ${overlay("bottom")}
                </div>
                ${strip("bottom")}
            </div>
        `;
    }

    /**
     * What goes in one spot by the card's edge, the indicator, the countdown or both. Its kind names the timeline when
     * the spot has one, as the timeline runs along the very edge where the rest keeps off it.
     */
    private _spot(
        visible: boolean[],
        placement: Settings["placement"],
        position: Settings["position"],
    ): { html: TemplateResult; kind: "timeline" | "marks" } | undefined {
        const s = this._settings!;
        // Without a rotation there is nothing to count, so the timeline and the countdown are left out.
        const indicator =
            s.indicator !== "none" && (s.indicator === "dots" || s.autoRotate) && s.placement === placement && s.position === position;
        const countdown = s.countdown && s.autoRotate && s.countdownPlacement === placement && s.countdownPosition === position;
        if (!indicator && !countdown) {
            return undefined;
        }
        const seconds = countdown ? this._countdown() : nothing;
        const timeline = indicator && s.indicator === "timeline";
        return {
            kind: timeline ? "timeline" : "marks",
            html: html`<div class=${classMap({ group: true, [`at-${position}`]: true, "with-timeline": timeline })}>
                ${indicator ? this._indicator(visible) : nothing}${seconds}
            </div>`,
        };
    }

    /**
     * The seconds left, counted by a stepped animation on the browser's own clock, the timeline's, as a timer of the
     * card's own drifts on a busy page. It ends on 0, which shows until the next card has come in.
     */
    private _countdown(): TemplateResult {
        const [before, after] = this._text("common.seconds_left").split("{n}");
        if (this._transitioning) {
            return html`<span class="countdown" aria-hidden="true">${before}0${after}</span>`;
        }
        const duration = this._runLength();
        const elapsed = duration - (this._remaining ?? duration);
        const from = Math.ceil(duration / 1000);
        return html`<span class="countdown" aria-hidden="true"
            >${before}${keyed(
                `${this._cycle}-${this._runs}`,
                html`<span
                    class=${classMap({ "countdown-value": true, paused: this._paused })}
                    style=${`--rotating-card-from:${from};${bySeconds(duration, elapsed)}`}
                ></span>`,
            )}${after}</span
        >`;
    }

    /** What a screen reader calls the card at a place among those shown. */
    private _cardOf(position: number, count: number): string {
        return this._text("common.card_of")
            .replace("{n}", String(position + 1))
            .replace("{count}", String(count));
    }

    private _indicator(visible: boolean[]): TemplateResult {
        const s = this._settings!;
        if (s.indicator === "timeline") {
            const duration = this._runLength();
            const elapsed = duration - (this._remaining ?? duration);
            return html`<div class=${classMap({ timeline: true, hidden: this._transitioning })}>
                ${keyed(
                    `${this._cycle}-${this._runs}`,
                    html`<div
                        class=${classMap({ fill: true, paused: this._paused })}
                        style=${reducedMotion() ? bySeconds(duration, elapsed) : `animation-duration:${duration}ms;animation-delay:${-elapsed}ms`}
                    ></div>`,
                )}
            </div>`;
        }
        const indexes = visible.flatMap((shown, index) => (shown ? [index] : []));
        return html`<div class="dots" role="group" @keydown=${this._onDotKey}>
            ${indexes.map((index, position) =>
                s.swipe
                    ? html`<button
                          class=${classMap({ dot: true, on: index === this._active })}
                          aria-label=${this._cardOf(position, indexes.length)}
                          aria-current=${index === this._active ? "true" : "false"}
                          @click=${() => this._jump(index)}
                      ></button>`
                    : html`<span class=${classMap({ dot: true, on: index === this._active })}></span>`,
            )}
        </div>`;
    }

    protected updated(): void {
        this._watchClipping();
    }

    /**
     * A card taller or wider than the room the card holds is cut at its edge. Only those are clipped, as clipping every
     * card would cut off the shadows themes give the cards.
     */
    private _watchClipping(): void {
        this._clipObserver ??= new ResizeObserver(() => this._updateClipping());
        this.renderRoot.querySelectorAll<HTMLElement>(".slide").forEach((slide) => {
            this._clipObserver!.observe(slide);
            // A card can keep its own box and let what it draws spill out of it, so what is in its shadow root is watched too.
            const content = slide.querySelector("hui-card > *");
            const drawn = content?.shadowRoot?.firstElementChild;
            for (const element of [content, drawn]) {
                if (element) {
                    this._clipObserver!.observe(element);
                }
            }
        });
    }

    private _updateClipping(): void {
        this.renderRoot.querySelectorAll<HTMLElement>(".slide").forEach((slide) => {
            const content = slide.querySelector<HTMLElement>("hui-card > *");
            const height = content ? Math.max(content.offsetHeight, content.scrollHeight) : 0;
            const width = content ? Math.max(content.offsetWidth, content.scrollWidth) : 0;
            const over = height > slide.clientHeight + 1 || width > slide.clientWidth + 1;
            slide.classList.toggle("clipped", over);
        });
    }

    private _language(hass: Hass | undefined): string {
        return hass?.locale?.language ?? hass?.language ?? browserLanguage();
    }

    private _text(key: string): string {
        return translate(this._language(this.hass), key);
    }

    // The rotation. One timer runs while the card is on screen and nothing holds it, and a pause keeps what was left.

    /** Starts or stops the timer for what holds the rotation now. `restart` gives the current card its full interval. */
    private _schedule(restart = false): void {
        if (restart) {
            this._remaining = undefined;
        }
        const held =
            !this.isConnected ||
            document.visibilityState === "hidden" ||
            !!this._drag?.sideways ||
            this._transitioning ||
            !this._settings?.autoRotate ||
            this._editorChoice !== undefined ||
            this._visible().filter(Boolean).length < 2;
        if (held) {
            this._pause();
            return;
        }
        // A running timer goes on as it is: starting it again would give the card its whole interval anew.
        if (this._timer !== undefined && !restart) {
            return;
        }
        window.clearTimeout(this._timer);
        const delay = this._remaining ?? this._runLength();
        this._remaining = delay;
        this._dueAt = Date.now() + delay;
        this._timer = window.setTimeout(() => this._advance(), delay);
        this._paused = false;
        this._runs++;
    }

    /** How long the shown card stays, in milliseconds: its interval, and the wait after a swipe or a tap. */
    private _runLength(): number {
        const s = this._settings!;
        return cardInterval(s.cards[this._active], s.interval) * 1000 + this._holdMs;
    }

    private _pause(): void {
        if (this._timer !== undefined) {
            window.clearTimeout(this._timer);
            this._timer = undefined;
            this._remaining = Math.max(0, this._dueAt - Date.now());
            this._runs++;
        }
        this._paused = true;
    }

    private _advance(): void {
        this._timer = undefined;
        const s = this._settings;
        if (!s) {
            return;
        }
        // The change waits for the timeline to end, which a busy page may have started later than the timer.
        const left = this._timelineLeft();
        if (left > 0) {
            this._dueAt = Date.now() + left;
            this._timer = window.setTimeout(() => this._advance(), left);
            return;
        }
        // A frozen card's visibility conditions are checked with the current state before it is passed over.
        if (s.hiddenCards === "frozen") {
            this._cards.forEach((card) => (card.hass = this.hass));
        }
        const target = nextIndex(this._visible(), this._active, 1);
        this._show(target, 1, s.effect);
        this._schedule(true);
    }

    /** Shows a card, coming in from `step`'s side when it slides. */
    private _show(target: number, step: 1 | -1, effect: Settings["effect"]): void {
        if (target === this._active) {
            return;
        }
        const from = this._active;
        this._holdMs = 0;
        this._cards[target].hass = this.hass;
        this._finishSlide();
        if (effect !== "none" && !reducedMotion()) {
            if (effect === "slide") {
                this._slide(from, target, step, this._settings!);
            } else {
                const incoming = this.renderRoot.querySelectorAll<HTMLElement>(".slide")[target];
                this._awaitTransition(incoming, "opacity", this._settings!.transitionTime * 1000);
            }
        }
        this._active = target;
        this._cycle++;
    }

    /** Slides `target` in. A step forward moves the cards the configured way, a step back the other way. */
    private _slide(from: number, target: number, step: 1 | -1, s: Settings): void {
        const slides = this.renderRoot.querySelectorAll<HTMLElement>(".slide");
        const incoming = slides[target];
        const outgoing = slides[from];
        const stage = incoming?.parentElement;
        if (!incoming || !outgoing || !stage) {
            return;
        }
        stage.classList.add("moving");
        for (const slide of [incoming, outgoing]) {
            slide.style.transition = "none";
            slide.style.visibility = "visible";
            slide.style.opacity = "1";
        }
        const axis = s.direction === "left" || s.direction === "right" ? "X" : "Y";
        const fromSide = (s.direction === "left" || s.direction === "up" ? 1 : -1) * step;
        const ms = s.transitionTime * 1000;
        const gap = this._gap();
        const away = (side: number) => `translate${axis}(calc(${side * 100}% ${side < 0 ? "-" : "+"} ${gap}px))`;
        incoming.style.transform = away(fromSide);
        incoming.getBoundingClientRect();
        for (const slide of [incoming, outgoing]) {
            slide.style.transition = `transform ${ms}ms cubic-bezier(0.4, 0, 0.2, 1)`;
        }
        incoming.style.transform = `translate${axis}(0)`;
        outgoing.style.transform = away(-fromSide);
        this._awaitTransition(incoming, "transform", ms);
    }

    /**
     * Holds the rotation and hides the timeline until the browser ends the transition of `property` on `slide`. A timer of
     * its own would drift from the transition on a busy page, which starts the transition late and fires the timer late.
     */
    private _awaitTransition(slide: HTMLElement | undefined, property: string, ms: number): void {
        this._transitioning = true;
        const done = (): void => {
            this._finishSlide();
            this._schedule();
        };
        const listener = (event: TransitionEvent): void => {
            if (event.target === slide && event.propertyName === property) {
                done();
            }
        };
        slide?.addEventListener("transitionend", listener);
        this._stopListening = () => slide?.removeEventListener("transitionend", listener);
        // A transition the browser drops, as it does for one that hides meanwhile, never ends otherwise.
        this._settle = window.setTimeout(done, ms + TRANSITION_GRACE_MS);
    }

    /** What is left of the timeline's or the countdown's run, in milliseconds, or 0 when neither is running. */
    private _timelineLeft(): number {
        const runs = [...this.renderRoot.querySelectorAll<HTMLElement>(".fill, .countdown-value")].map((element) => {
            const animation = element.getAnimations?.()[0];
            if (!animation || animation.playState !== "running") {
                return 0;
            }
            const timing = animation.effect?.getComputedTiming();
            return Number(timing?.endTime ?? 0) - Number(timing?.localTime ?? 0);
        });
        const left = Math.max(0, ...runs);
        return left > 16 ? left : 0;
    }

    /** The space between sliding cards, the theme's gap between a stack's cards. */
    private _gap(): number {
        const stage = this._stage();
        return (stage && parseFloat(getComputedStyle(stage).getPropertyValue("--stack-card-gap"))) || 8;
    }

    /** Ends a slide or a swipe at once, leaving the slides to their classes. */
    private _finishSlide(): void {
        window.clearTimeout(this._settle);
        this._settle = undefined;
        this._stopListening?.();
        this._stopListening = undefined;
        this._transitioning = false;
        // The slides take their classes' look at once: a fade would otherwise replay from where the slide left off.
        const slides = [...this.renderRoot.querySelectorAll<HTMLElement>(".slide")];
        slides.forEach((slide) => {
            slide.style.transition = "none";
            slide.style.removeProperty("transform");
            slide.style.removeProperty("visibility");
            slide.style.removeProperty("opacity");
        });
        this._stage()?.classList.remove("moving");
        slides[0]?.getBoundingClientRect();
        slides.forEach((slide) => slide.style.removeProperty("transition"));
    }

    private _stage(): HTMLElement | null {
        return this.renderRoot.querySelector<HTMLElement>(".stage");
    }

    /** A swipe or a tap on a dot gives the shown card a fresh run, longer by the wait the config gives. */
    private _holdAfterTouch(): void {
        this._holdMs = this._settings!.resumeAfter * 1000;
        // The running timer is dropped first, as a pause would keep what was left of it.
        window.clearTimeout(this._timer);
        this._timer = undefined;
        this._schedule(true);
    }

    private _jump(index: number): void {
        this._show(index, index > this._active ? 1 : -1, this._settings!.effect);
        this._holdAfterTouch();
    }

    private _onDotKey = (event: KeyboardEvent): void => {
        const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
        if (!step) {
            return;
        }
        event.preventDefault();
        const target = nextIndex(this._visible(), this._active, step);
        this._show(target, step, this._settings!.effect);
        this._holdAfterTouch();
        this.updateComplete.then(() => this.renderRoot.querySelector<HTMLElement>(".dot.on")?.focus());
    };

    /** A key pressed in a card inside is that card's own. */
    private _onFrameKey = (event: KeyboardEvent): void => {
        if (event.target === event.currentTarget) {
            this._onDotKey(event);
        }
    };

    private _onPageVisibility = (): void => this._schedule();

    private _onCardVisibility = (event: Event): void => {
        event.stopPropagation();
        const visible = this._visible();
        if (!visible[this._active]) {
            const target = nextIndex(visible, this._active, 1);
            this._finishSlide();
            // A frozen card has not had the current state yet, or any state if it was never shown.
            this._cards[target].hass = this.hass;
            this._active = target;
            this._holdMs = 0;
            this._cycle++;
            this._schedule(true);
        } else {
            this._schedule();
        }
        this.requestUpdate();
    };

    private _onEditorSelect = (): void => this._followEditor();

    /** In the editor's preview, shows the card whose tab is chosen and holds the rotation while one is. */
    private _followEditor(): void {
        if (!this.preview || !editorChoice || editorChoice.cards !== this._cardsJson) {
            return;
        }
        const index = editorChoice.index;
        if (index >= 0 && index < this._cards.length) {
            if (index !== this._active) {
                this._finishSlide();
                this._active = index;
                this._cycle++;
            }
            this._editorChoice = index;
        } else {
            this._editorChoice = undefined;
        }
        this._schedule(true);
    }

    // Swiping. A drag follows the pointer and slides whatever the transition, as a fading card under a finger feels broken.

    private _onPointerDown = (event: PointerEvent): void => {
        this._dragged = false;
        const s = this._settings;
        if (!s?.swipe || this._drag || (event.pointerType === "mouse" && event.button !== 0)) {
            return;
        }
        if (this._visible().filter(Boolean).length < 2) {
            return;
        }
        const stage = this._stage();
        if (!stage) {
            return;
        }
        // The strip of an indicator outside the card can always be swiped, as nothing else lives there.
        if (stage.contains(event.target as Node)) {
            const box = stage.getBoundingClientRect();
            if (!inSwipeArea(s.swipeArea, event.clientY, box.top, box.height) || claimsSideways(event.composedPath(), stage)) {
                return;
            }
        }
        this._drag = { pointer: event.pointerId, x: event.clientX, y: event.clientY, dx: 0, sideways: false, neighbour: -1 };
    };

    private _onPointerMove = (event: PointerEvent): void => {
        const drag = this._drag;
        if (!drag || drag.pointer !== event.pointerId) {
            return;
        }
        const dx = event.clientX - drag.x;
        const dy = event.clientY - drag.y;
        if (!drag.sideways) {
            if (Math.hypot(dx, dy) < DRAG_SLOP) {
                return;
            }
            if (Math.abs(dy) >= Math.abs(dx)) {
                this._drag = undefined;
                return;
            }
            drag.sideways = true;
            this._finishSlide();
            (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);
            this._stage()?.classList.add("moving", "dragging");
            this._transitioning = true;
            this._schedule();
        }
        drag.dx = dx;
        const step = dx < 0 ? 1 : -1;
        const neighbour = nextIndex(this._visible(), this._active, step);
        const slides = this.renderRoot.querySelectorAll<HTMLElement>(".slide");
        if (drag.neighbour !== neighbour && drag.neighbour >= 0) {
            slides[drag.neighbour]?.style.removeProperty("transform");
            slides[drag.neighbour]?.style.removeProperty("visibility");
            slides[drag.neighbour]?.style.removeProperty("opacity");
        }
        drag.neighbour = neighbour;
        this._cards[neighbour].hass = this.hass;
        const width = this._stage()?.clientWidth ?? 0;
        const current = slides[this._active];
        const next = slides[neighbour];
        for (const slide of [current, next]) {
            slide.style.transition = "none";
            slide.style.visibility = "visible";
            slide.style.opacity = "1";
        }
        current.style.transform = `translateX(${dx}px)`;
        next.style.transform = `translateX(${dx + step * (width + this._gap())}px)`;
    };

    private _onPointerUp = (event: PointerEvent): void => {
        const drag = this._drag;
        if (!drag || drag.pointer !== event.pointerId) {
            return;
        }
        this._drag = undefined;
        if (!drag.sideways) {
            return;
        }
        // The click that may end the drag is swallowed. A finger's drag usually ends without one, so the next press clears this.
        this._dragged = true;
        this._stage()?.classList.remove("dragging");
        const width = this._stage()?.clientWidth ?? 0;
        const step = drag.dx < 0 ? 1 : -1;
        const commit = Math.abs(drag.dx) > width * COMMIT_SHARE && drag.neighbour !== this._active;
        if (reducedMotion()) {
            this._finishSlide();
            if (commit) {
                this._active = drag.neighbour;
                this._cycle++;
            }
            this._holdAfterTouch();
            return;
        }
        const slides = this.renderRoot.querySelectorAll<HTMLElement>(".slide");
        const current = slides[this._active];
        const next = slides[drag.neighbour];
        for (const slide of [current, next]) {
            slide.style.transition = `transform ${SETTLE_MS}ms cubic-bezier(0.4, 0, 0.2, 1)`;
        }
        const span = width + this._gap();
        current.style.transform = commit ? `translateX(${-step * span}px)` : "translateX(0)";
        next.style.transform = commit ? "translateX(0)" : `translateX(${step * span}px)`;
        // The new card is the active one at once, so the rotation goes on with its interval. The slides' inline styles
        // hold them where the drag left them until the settle ends.
        if (commit) {
            this._active = drag.neighbour;
            this._cycle++;
        }
        this._awaitTransition(commit ? next : current, "transform", SETTLE_MS);
        this._holdAfterTouch();
    };

    private _onPointerCancel = (event: PointerEvent): void => {
        if (this._drag?.pointer !== event.pointerId) {
            return;
        }
        this._drag = undefined;
        this._stage()?.classList.remove("dragging");
        this._finishSlide();
        this._schedule();
    };

    /**
     * Keeps a sideways drag from the browser. The frame's touch-action doesn't reach into a card that is a scroll container
     * of its own, as the markdown card is, and there the browser would take the drag for panning and cancel it.
     */
    private _touchMove = {
        handleEvent: (event: TouchEvent): void => {
            if (this._drag?.sideways && event.cancelable) {
                event.preventDefault();
            }
        },
        passive: false,
    };

    /** The click that ends a drag is swallowed, so a swipe over a button doesn't also press it. */
    private _swallowDragClick = (event: Event): void => {
        if (this._dragged) {
            this._dragged = false;
            event.preventDefault();
            event.stopPropagation();
        }
    };

    static styles = [
        lookMessage,
        css`
            :host {
                display: block;
                height: 100%;
            }
            .frame {
                position: relative;
                display: flex;
                flex-direction: column;
                height: 100%;
            }
            .stage {
                position: relative;
                flex: 1 1 auto;
                min-height: 0;
                display: grid;
                grid-template: minmax(0, 1fr) / minmax(0, 1fr);
            }
            .frame.swipe {
                touch-action: pan-y;
            }
            .frame:focus {
                outline: none;
            }
            /* Drawn over the cards, which would cover the frame's own outline. */
            .frame:focus-visible::after {
                content: "";
                position: absolute;
                inset: 0;
                border-radius: var(--ha-card-border-radius, 12px);
                outline: 2px solid var(--primary-color);
                outline-offset: -2px;
                pointer-events: none;
            }
            .stage.moving {
                overflow: clip;
            }
            .stage.dragging {
                user-select: none;
                cursor: grabbing;
            }
            .slide {
                grid-area: 1 / 1;
                min-width: 0;
                min-height: 0;
                visibility: hidden;
                opacity: 0;
            }
            .slide.active {
                visibility: visible;
                opacity: 1;
            }
            .slide.clipped {
                overflow: clip;
            }
            .slide > hui-card {
                display: block;
                height: 100%;
            }
            .effect-fade .slide {
                transition:
                    opacity var(--rotating-card-transition) ease,
                    visibility 0s linear var(--rotating-card-transition);
            }
            .effect-fade .slide.active {
                transition:
                    opacity var(--rotating-card-transition) ease,
                    visibility 0s;
            }

            .overlay {
                position: absolute;
                inset: 0;
                pointer-events: none;
                display: flex;
                justify-content: center;
            }
            .overlay.at-bottom {
                align-items: flex-end;
            }
            .overlay.at-top {
                align-items: flex-start;
            }
            .overlay.with-marks.at-bottom {
                padding-bottom: 4px;
            }
            .overlay.with-marks.at-top {
                padding-top: 4px;
            }
            /* Over the card, the dots and the countdown sit on its own background, so they read over whatever is there. */
            .overlay .group:not(.with-timeline),
            .overlay .group.with-timeline .countdown {
                padding: 4px 8px;
                border-radius: 11px;
                background: color-mix(in srgb, var(--ha-card-background, var(--card-background-color, #fff)) 85%, transparent);
            }
            /* The timeline runs along the card's own edge, inside its corners. */
            .overlay.with-timeline {
                border-radius: var(--ha-card-border-radius, 12px);
                overflow: hidden;
            }
            .strip {
                display: flex;
                justify-content: center;
                flex: none;
            }
            .strip.bottom {
                padding-top: 8px;
            }
            .strip.top {
                padding-bottom: 8px;
            }

            /* The indicator and the countdown in one spot. The timeline keeps to the edge, and the seconds keep off it. */
            .group {
                display: flex;
                align-items: center;
                justify-content: center;
                gap: 10px;
            }
            .group.with-timeline {
                width: 100%;
                flex-direction: column;
                gap: 4px;
            }
            .group.with-timeline.at-bottom {
                flex-direction: column-reverse;
            }
            .countdown {
                font-size: 12px;
                line-height: 14px;
                color: var(--secondary-text-color);
                font-variant-numeric: tabular-nums;
                white-space: nowrap;
                pointer-events: none;
            }
            /* The animation runs a progress from 0 to 1 in whole-second steps, and the seconds are worked out from it. Firefox
           doesn't animate a value given in keyframes with var(), so the keyframes hold only plain numbers. */
            .countdown-value {
                animation-name: rotating-card-count;
                animation-fill-mode: both;
                --rotating-card-seconds: calc(var(--rotating-card-from) * (1 - var(--rotating-card-progress)));
                counter-reset: rotating-card-seconds var(--rotating-card-seconds);
            }
            .countdown-value::after {
                content: counter(rotating-card-seconds);
            }
            .countdown-value.paused {
                animation-play-state: paused;
            }
            @keyframes rotating-card-count {
                from {
                    --rotating-card-progress: 0;
                }
                to {
                    --rotating-card-progress: 1;
                }
            }

            .dots {
                display: flex;
                gap: 6px;
                pointer-events: auto;
            }
            .dot {
                display: block;
                box-sizing: border-box;
                width: 6px;
                height: 6px;
                padding: 0;
                border: 0;
                border-radius: 3px;
                background: color-mix(in srgb, var(--secondary-text-color) 45%, transparent);
                transition:
                    width ${SETTLE_MS}ms ease,
                    background-color ${SETTLE_MS}ms ease;
            }
            span.dot {
                pointer-events: none;
            }
            button.dot {
                cursor: pointer;
                position: relative;
            }
            /* A larger target for a finger than the dot it draws. */
            button.dot::after {
                content: "";
                position: absolute;
                inset: -8px -3px;
            }
            .dot.on {
                width: 16px;
                background: var(--primary-color);
            }
            @media (hover: hover) {
                button.dot:not(.on):hover {
                    background: var(--primary-text-color);
                }
            }
            button.dot:focus-visible {
                outline: 2px solid var(--primary-color);
                outline-offset: 1px;
            }

            .timeline {
                position: relative;
                width: 100%;
                height: 4px;
                background: color-mix(in srgb, var(--secondary-text-color) 14%, transparent);
            }
            .timeline.hidden {
                visibility: hidden;
            }
            .strip .timeline {
                border-radius: 2px;
                overflow: hidden;
            }
            .fill {
                height: 100%;
                background: var(--primary-color);
                transform-origin: left;
                animation-name: fill;
                animation-timing-function: linear;
                animation-fill-mode: both;
            }
            .fill.paused {
                animation-play-state: paused;
            }
            @keyframes fill {
                from {
                    transform: scaleX(0);
                }
                to {
                    transform: scaleX(1);
                }
            }

            .empty {
                box-sizing: border-box;
                display: flex;
                height: 100%;
                min-height: 120px;
                padding: 16px;
            }

            @media (prefers-reduced-motion: reduce) {
                .effect-fade .slide,
                .effect-fade .slide.active,
                .dot {
                    transition: none;
                }
            }
        `,
    ];
}

/**
 * An animation that moves once a second, already `elapsed` along. It lasts whole seconds, so a run that doesn't has a
 * short first second and still ends with the card.
 */
function bySeconds(duration: number, elapsed: number): string {
    const seconds = Math.ceil(duration / 1000);
    const delay = duration - seconds * 1000 - elapsed;
    return `animation-duration:${seconds * 1000}ms;animation-delay:${delay}ms;animation-timing-function:steps(${seconds})`;
}

function reducedMotion(): boolean {
    return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
}

// Defined only once, as a copy loaded some other way may already have done it.
if (!customElements.get("rotating-card")) {
    customElements.define("rotating-card", RotatingCard);

    console.info(
        `%c  ROTATING-CARD \n%c  ${CARD_VERSION}    `,
        "color: orange; font-weight: bold; background: black",
        "color: white; font-weight: bold; background: dimgray",
    );

    interface CardRegistration {
        type: string;
        name: string;
        description: string;
        preview: boolean;
        documentationURL: string;
    }
    const registry = window as unknown as { customCards?: CardRegistration[] };
    registry.customCards = registry.customCards ?? [];
    registry.customCards.push({
        type: "rotating-card",
        name: translate(browserLanguage(), "common.name"),
        description: translate(browserLanguage(), "common.description"),
        preview: false,
        documentationURL: "https://github.com/jesmak/rotating-card",
    });
}

declare global {
    interface HTMLElementTagNameMap {
        "rotating-card": RotatingCard;
    }
}
