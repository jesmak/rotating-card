import { LitElement, css, html, nothing, type PropertyValues, type TemplateResult } from "lit";
import { property, state } from "lit/decorators.js";
import { classMap } from "lit/directives/class-map.js";
import { keyed } from "lit/directives/keyed.js";

import { cardInterval, settings, type ChildConfig, type RotatingCardConfig, type Settings } from "./config";
import { EDITOR_SELECT_EVENT } from "./editor";
import { browserLanguage, translate } from "./localize/localize";
import { COMMIT_SHARE, DRAG_SLOP, claimsSideways, inSwipeArea, nextIndex } from "./navigation";

declare const __CARD_VERSION__: string;
const CARD_VERSION = __CARD_VERSION__;

/** How long a timed change and the end of a swipe take, in milliseconds. */
const TRANSITION_MS = 500;
const SETTLE_MS = 250;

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

    private _cards: HuiCard[] = [];
    private _cardsJson = "";
    private _timer?: number;
    private _dueAt = 0;
    private _remaining?: number;
    private _resumeAt = 0;
    private _resumeTimer?: number;
    private _editorChoice?: number;
    private _drag?: Drag;
    private _settle?: number;
    private _clipObserver?: ResizeObserver;
    private _dragged = false;

    /** Loads Home Assistant's stack editor first, which brings the card editor and the card picker the editor uses. */
    public static async getConfigElement(): Promise<HTMLElement> {
        const helpers = await (window as unknown as { loadCardHelpers(): Promise<CardHelpers> }).loadCardHelpers();
        const stack = await helpers.createCardElement({ type: "vertical-stack", cards: [] });
        await (stack.constructor as unknown as { getConfigElement(): Promise<unknown> }).getConfigElement();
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
     * asks for. The layout tab sets the card's own size over it.
     */
    public getGridOptions(): GridOptions {
        const options = this._cards.map((card) => card.getGridOptions?.() ?? {});
        const most = (key: "rows" | "columns" | "min_columns"): number | undefined => {
            const numbers = options.map((option) => option[key]).filter((value): value is number => typeof value === "number");
            return numbers.length ? Math.max(...numbers) : undefined;
        };
        const height = this._settings?.height;
        // A sections view's row is 56 px, with 8 px between rows.
        let rows: number | "auto" | undefined = height ? Math.ceil((height + 8) / 64) : most("rows");
        if (typeof rows === "number" && this._outside()) {
            rows += 1;
        }
        const grid: GridOptions = { rows: rows ?? "auto" };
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

    protected willUpdate(changed: PropertyValues<this>): void {
        // Home Assistant creates a preview's card anew on every change, and sets preview only after the config.
        if (changed.has("preview")) {
            this._followEditor();
        }
        if (changed.has("hass") || changed.has("preview")) {
            this._cards.forEach((card, index) => {
                if (changed.has("preview")) {
                    card.preview = this.preview;
                }
                if (changed.has("hass") && this._receives(index)) {
                    card.hass = this.hass;
                }
            });
        }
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
        return !!s && s.indicator !== "none" && s.placement === "outside";
    }

    protected render(): TemplateResult | typeof nothing {
        const s = this._settings;
        if (!s) {
            return nothing;
        }
        if (!this._cards.length) {
            return this.preview ? html`<ha-card class="empty">${this._text("common.empty")}</ha-card>` : nothing;
        }
        const visible = this._visible();
        const shown = visible.filter(Boolean).length;
        const indicator = s.indicator !== "none" && shown > 1 ? this._indicator(visible) : nothing;
        const outside = s.placement === "outside";
        const height = s.height && this.layout !== "grid" ? `${s.height}px` : "";
        return html`
            <div
                class=${classMap({ frame: true, swipe: s.swipe && shown > 1 })}
                style=${height ? `height:${height}` : ""}
                @pointerdown=${this._onPointerDown}
                @pointermove=${this._onPointerMove}
                @pointerup=${this._onPointerUp}
                @pointercancel=${this._onPointerCancel}
                @click=${this._swallowDragClick}
            >
                ${outside && s.position === "top" ? html`<div class="strip top">${indicator}</div>` : nothing}
                <div class=${classMap({ stage: true, [`effect-${s.effect}`]: true })} @card-visibility-changed=${this._onCardVisibility}>
                    ${this._cards.map(
                        (card, index) =>
                            html`<div
                                class=${classMap({ slide: true, active: index === this._active })}
                                aria-hidden=${index === this._active ? "false" : "true"}
                            >
                                ${card}
                            </div>`,
                    )}
                    ${outside ? nothing : html`<div class=${classMap({ overlay: true, [`at-${s.position}`]: true, [`with-${s.indicator}`]: true })}>${indicator}</div>`}
                </div>
                ${outside && s.position === "bottom" ? html`<div class="strip bottom">${indicator}</div>` : nothing}
            </div>
        `;
    }

    private _indicator(visible: boolean[]): TemplateResult {
        const s = this._settings!;
        if (s.indicator === "timeline") {
            const duration = cardInterval(s.cards[this._active], s.interval) * 1000;
            const elapsed = duration - (this._remaining ?? duration);
            return html`<div class="timeline">
                ${keyed(
                    `${this._cycle}-${this._runs}`,
                    html`<div
                        class=${classMap({ fill: true, paused: this._paused })}
                        style=${`animation-duration:${duration}ms;animation-delay:${-elapsed}ms`}
                    ></div>`,
                )}
            </div>`;
        }
        const indexes = visible.flatMap((shown, index) => (shown ? [index] : []));
        const count = indexes.length;
        const label = (position: number): string =>
            this._text("common.card_of")
                .replace("{n}", String(position + 1))
                .replace("{count}", String(count));
        return html`<div class="dots" role="group" @keydown=${this._onDotKey}>
            ${indexes.map((index, position) =>
                s.swipe
                    ? html`<button
                          class=${classMap({ dot: true, on: index === this._active })}
                          aria-label=${label(position)}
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

    private _text(key: string): string {
        return translate(this.hass?.locale?.language ?? this.hass?.language ?? browserLanguage(), key);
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
            Date.now() < this._resumeAt ||
            !!this._drag?.sideways ||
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
        const s = this._settings!;
        const delay = this._remaining ?? cardInterval(s.cards[this._active], s.interval) * 1000;
        this._remaining = delay;
        this._dueAt = Date.now() + delay;
        this._timer = window.setTimeout(() => this._advance(), delay);
        this._paused = false;
        this._runs++;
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
        this._cards[target].hass = this.hass;
        this._finishSlide();
        if (effect === "slide" && !reducedMotion()) {
            this._slide(from, target, step);
        }
        this._active = target;
        this._cycle++;
    }

    private _slide(from: number, target: number, step: 1 | -1): void {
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
        incoming.style.transform = `translateX(${step * 100}%)`;
        incoming.getBoundingClientRect();
        for (const slide of [incoming, outgoing]) {
            slide.style.transition = `transform ${TRANSITION_MS}ms cubic-bezier(0.4, 0, 0.2, 1)`;
        }
        incoming.style.transform = "translateX(0)";
        outgoing.style.transform = `translateX(${-step * 100}%)`;
        this._settle = window.setTimeout(() => this._finishSlide(), TRANSITION_MS);
    }

    /** Ends a slide or a swipe at once, leaving the slides to their classes. */
    private _finishSlide(): void {
        window.clearTimeout(this._settle);
        this._settle = undefined;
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

    /** A swipe or a tap on a dot holds the rotation for the time the config gives, then the shown card starts afresh. */
    private _holdAfterTouch(): void {
        const s = this._settings!;
        this._resumeAt = Date.now() + s.resumeAfter * 1000;
        window.clearTimeout(this._resumeTimer);
        this._resumeTimer = window.setTimeout(() => this._schedule(true), s.resumeAfter * 1000);
        this._remaining = undefined;
        this._schedule();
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

    private _onPageVisibility = (): void => this._schedule();

    private _onCardVisibility = (event: Event): void => {
        event.stopPropagation();
        const visible = this._visible();
        if (!visible[this._active]) {
            const target = nextIndex(visible, this._active, 1);
            this._finishSlide();
            this._active = target;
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
        next.style.transform = `translateX(${dx + step * width}px)`;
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
        const slides = this.renderRoot.querySelectorAll<HTMLElement>(".slide");
        const current = slides[this._active];
        const next = slides[drag.neighbour];
        for (const slide of [current, next]) {
            slide.style.transition = `transform ${SETTLE_MS}ms cubic-bezier(0.4, 0, 0.2, 1)`;
        }
        current.style.transform = commit ? `translateX(${-step * width}px)` : "translateX(0)";
        next.style.transform = commit ? "translateX(0)" : `translateX(${step * width}px)`;
        // The new card is the active one at once, so the rotation goes on with its interval. The slides' inline styles
        // hold them where the drag left them until the settle ends.
        if (commit) {
            this._active = drag.neighbour;
            this._cycle++;
        }
        this._settle = window.setTimeout(() => this._finishSlide(), SETTLE_MS);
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

    /** The click that ends a drag is swallowed, so a swipe over a button doesn't also press it. */
    private _swallowDragClick = (event: Event): void => {
        if (this._dragged) {
            this._dragged = false;
            event.preventDefault();
            event.stopPropagation();
        }
    };

    static styles = css`
        :host {
            display: block;
            height: 100%;
        }
        .frame {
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
                opacity ${TRANSITION_MS}ms ease,
                visibility 0s linear ${TRANSITION_MS}ms;
        }
        .effect-fade .slide.active {
            transition:
                opacity ${TRANSITION_MS}ms ease,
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
        .overlay.with-dots.at-bottom {
            padding-bottom: 8px;
        }
        .overlay.with-dots.at-top {
            padding-top: 8px;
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
        .strip:empty {
            display: none;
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
            outline-offset: 2px;
        }

        .timeline {
            position: relative;
            width: 100%;
            height: 3px;
            background: color-mix(in srgb, var(--secondary-text-color) 15%, transparent);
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
            display: block;
            padding: 16px;
            font-size: 13px;
            color: var(--secondary-text-color);
        }

        @media (prefers-reduced-motion: reduce) {
            .effect-fade .slide,
            .effect-fade .slide.active,
            .dot {
                transition: none;
            }
        }
    `;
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
