/**
 * The card's visual editor, modelled on Home Assistant's own stack editor: the card's settings in Home Assistant's form,
 * then a tab for each card with Home Assistant's own card editor and card picker. Those are Home Assistant's elements,
 * loaded with its stack editor before this editor is created, so the card bundles none of them.
 */
import { LitElement, css, html, nothing, type TemplateResult } from "lit";
import { property, state } from "lit/decorators.js";
import { keyed } from "lit/directives/keyed.js";

import {
    DEFAULT_INTERVAL,
    DEFAULT_RESUME_AFTER,
    DEFAULT_TRANSITION_TIME,
    DIRECTIONS,
    EFFECTS,
    HIDDEN_CARDS,
    INDICATORS,
    MIN_INTERVAL,
    MIN_TRANSITION_TIME,
    PLACEMENTS,
    POSITIONS,
    SWIPE_AREAS,
    type ChildConfig,
    type RotatingCardConfig,
} from "./config";
import { browserLanguage, translate } from "./localize/localize";

/** The event the editor sends when a card's tab is chosen, so the preview shows that card. */
export const EDITOR_SELECT_EVENT = "rotating-card-editor-select";

interface Hass {
    language?: string;
    locale?: { language?: string };
    localize(key: string): string;
}

/** The settings left out of the config while they have their default value, so it stays short. */
export const DEFAULTS: Record<string, unknown> = {
    auto_rotate: true,
    interval: DEFAULT_INTERVAL,
    effect: "fade",
    transition_time: DEFAULT_TRANSITION_TIME,
    slide_direction: "left",
    hidden_cards: "live",
    indicator: "dots",
    indicator_position: "bottom",
    indicator_placement: "inside",
    countdown: false,
    countdown_position: "bottom",
    countdown_placement: "inside",
    swipe: false,
    swipe_area: "all",
    resume_after: DEFAULT_RESUME_AFTER,
};

type FormData = Record<string, unknown>;

function schema(viewer: string, data: FormData) {
    const select = (name: string, options: readonly string[], texts = name) => ({
        name,
        required: true,
        selector: {
            select: {
                mode: "dropdown",
                options: options.map((value) => ({ value, label: translate(viewer, `editor.options.${texts}.${value}`) })),
            },
        },
    });
    const seconds = (name: string, min: number) => ({
        name,
        required: true,
        selector: { number: { min, step: 1, mode: "box", unit_of_measurement: "s" } },
    });
    return [
        {
            type: "expandable",
            name: "rotation",
            flatten: true,
            expanded: true,
            schema: [
                { name: "auto_rotate", selector: { boolean: {} } },
                ...(data.auto_rotate !== false ? [seconds("interval", MIN_INTERVAL)] : []),
                select("hidden_cards", HIDDEN_CARDS),
            ],
        },
        {
            type: "expandable",
            name: "indicator_section",
            flatten: true,
            schema: [
                select("indicator", INDICATORS),
                ...(data.indicator !== "none" ? [select("indicator_position", POSITIONS), select("indicator_placement", PLACEMENTS)] : []),
            ],
        },
        // Without automatic changes, only a tapped dot or an arrow key on one uses the transition, as a drag always slides.
        ...(data.auto_rotate !== false || (data.swipe && data.indicator === "dots")
            ? [
                  {
                      type: "expandable",
                      name: "transition_section",
                      flatten: true,
                      schema: [
                          select("effect", EFFECTS),
                          ...(data.effect !== "none"
                              ? [
                                    {
                                        name: "transition_time",
                                        required: true,
                                        selector: {
                                            number: { min: MIN_TRANSITION_TIME, step: 0.1, mode: "box", unit_of_measurement: "s" },
                                        },
                                    },
                                ]
                              : []),
                          ...(data.effect === "slide" ? [select("slide_direction", DIRECTIONS)] : []),
                      ],
                  },
              ]
            : []),
        ...(data.auto_rotate !== false
            ? [
                  {
                      type: "expandable",
                      name: "countdown_section",
                      flatten: true,
                      schema: [
                          { name: "countdown", selector: { boolean: {} } },
                          ...(data.countdown
                              ? [
                                    select("countdown_position", POSITIONS, "indicator_position"),
                                    select("countdown_placement", PLACEMENTS, "indicator_placement"),
                                ]
                              : []),
                      ],
                  },
              ]
            : []),
        {
            type: "expandable",
            name: "swipe_section",
            flatten: true,
            schema: [
                { name: "swipe", selector: { boolean: {} } },
                ...(data.swipe ? [select("swipe_area", SWIPE_AREAS)] : []),
                ...(data.swipe && data.auto_rotate !== false ? [seconds("resume_after", 0)] : []),
            ],
        },
    ];
}

/** The config the form's values make, with the settings at their default left out and the cards last. */
export function configFromForm(config: RotatingCardConfig, values: FormData): RotatingCardConfig {
    const next: Record<string, unknown> = { type: config.type };
    for (const [key, value] of Object.entries({ ...config, ...values })) {
        if (key === "type" || key === "cards" || value === undefined || value === "" || DEFAULTS[key] === value) {
            continue;
        }
        next[key] = value;
    }
    next.cards = config.cards;
    return next as unknown as RotatingCardConfig;
}

/** A card's config with its own interval set, or removed when it is emptied. */
export function withCardInterval(card: ChildConfig, interval: unknown): ChildConfig {
    const layout = { ...(card.view_layout ?? {}) };
    if (typeof interval === "number" && Number.isFinite(interval)) {
        layout.interval = interval;
    } else {
        delete layout.interval;
    }
    const next: ChildConfig = { ...card, view_layout: layout };
    if (!Object.keys(layout).length) {
        delete next.view_layout;
    }
    return next;
}

interface CardElementEditor extends HTMLElement {
    toggleMode(): void;
}

export class RotatingCardEditor extends LitElement {
    @property({ attribute: false }) public hass?: Hass;
    @property({ attribute: false }) public lovelace?: unknown;

    @state() private _config?: RotatingCardConfig;
    @state() private _selected = 0;
    @state() private _guiMode = true;
    @state() private _guiModeAvailable = true;

    /** Keys for the card editors, so one is created anew when the cards move under it. */
    private _keys = new Map<string, string>();

    public setConfig(config: RotatingCardConfig): void {
        this._config = { ...config, cards: Array.isArray(config.cards) ? config.cards : [] };
    }

    private get _viewer(): string {
        return this.hass?.locale?.language ?? this.hass?.language ?? browserLanguage();
    }

    protected render(): TemplateResult | typeof nothing {
        if (!this.hass || !this._config) {
            return nothing;
        }
        const viewer = this._viewer;
        const data = { ...DEFAULTS, ...this._config };
        const cards = this._config.cards;
        const selected = this._selected;
        const localize = (key: string) => this.hass!.localize(`ui.panel.lovelace.editor.edit_card.${key}`);
        return html`
            <ha-form
                .hass=${this.hass}
                .data=${data}
                .schema=${schema(viewer, data)}
                .computeLabel=${(entry: { name: string }) => translate(viewer, `editor.${entry.name}`)}
                .computeHelper=${(entry: { name: string }) => {
                    const key = `editor.${entry.name}_helper`;
                    const text = translate(viewer, key);
                    return text === key ? undefined : text;
                }}
                @value-changed=${this._formChanged}
            ></ha-form>
            <div class="toolbar">
                <ha-tab-group @wa-tab-show=${this._tabChosen}>
                    ${cards.map(
                        (_card, index) =>
                            html`<ha-tab-group-tab slot="nav" .panel=${String(index)} .active=${index === selected}
                                >${index + 1}</ha-tab-group-tab
                            >`,
                    )}
                </ha-tab-group>
                <ha-icon-button .label=${localize("add")} @click=${this._addCard}><ha-icon icon="mdi:plus"></ha-icon></ha-icon-button>
            </div>
            <div class="editor">
                ${
                    selected < cards.length
                        ? html`
                              <div class="options">
                                  <ha-icon-button
                                      class="mode"
                                      .label=${localize(this._guiMode ? "show_code_editor" : "show_visual_editor")}
                                      .disabled=${!this._guiModeAvailable}
                                      @click=${this._toggleMode}
                                  >
                                      <ha-icon icon=${this._guiMode ? "mdi:code-braces" : "mdi:list-box-outline"}></ha-icon>
                                  </ha-icon-button>
                                  <ha-icon-button
                                      .label=${localize("move_before")}
                                      .disabled=${selected === 0}
                                      @click=${() => this._move(-1)}
                                  >
                                      <ha-icon icon="mdi:arrow-left"></ha-icon>
                                  </ha-icon-button>
                                  <ha-icon-button
                                      .label=${localize("move_after")}
                                      .disabled=${selected === cards.length - 1}
                                      @click=${() => this._move(1)}
                                  >
                                      <ha-icon icon="mdi:arrow-right"></ha-icon>
                                  </ha-icon-button>
                                  <ha-icon-button .label=${localize("delete")} @click=${this._deleteCard}>
                                      <ha-icon icon="mdi:delete"></ha-icon>
                                  </ha-icon-button>
                              </div>
                              ${
                                  this._config.auto_rotate === false
                                      ? nothing
                                      : html`<ha-form
                                            class="card-interval"
                                            .hass=${this.hass}
                                            .data=${{ interval: cards[selected].view_layout?.interval }}
                                            .schema=${[{ name: "interval", selector: { number: { min: MIN_INTERVAL, step: 1, mode: "box", unit_of_measurement: "s" } } }]}
                                            .computeLabel=${() => translate(viewer, "editor.card_interval")}
                                            .computeHelper=${() => translate(viewer, "editor.card_interval_helper")}
                                            @value-changed=${this._cardIntervalChanged}
                                        ></ha-form>`
                              }
                              ${keyed(
                                  this._key(selected),
                                  html`<hui-card-element-editor
                                      .hass=${this.hass}
                                      .lovelace=${this.lovelace}
                                      .value=${cards[selected]}
                                      @config-changed=${this._cardChanged}
                                      @GUImode-changed=${this._guiModeChanged}
                                  ></hui-card-element-editor>`,
                              )}
                          `
                        : html`<hui-card-picker
                              .hass=${this.hass}
                              .lovelace=${this.lovelace}
                              @config-changed=${this._cardPicked}
                          ></hui-card-picker>`
                }
            </div>
        `;
    }

    protected updated(changed: Map<string, unknown>): void {
        if (changed.has("_selected") || changed.has("_config")) {
            window.dispatchEvent(
                new CustomEvent(EDITOR_SELECT_EVENT, {
                    detail: {
                        cards: this._config?.cards ?? [],
                        index: this._selected < (this._config?.cards.length ?? 0) ? this._selected : -1,
                    },
                }),
            );
        }
    }

    private _key(index: number): string {
        const key = `${index}-${this._config!.cards.length}`;
        if (!this._keys.has(key)) {
            this._keys.set(key, Math.random().toString());
        }
        return this._keys.get(key)!;
    }

    private _emit(config: RotatingCardConfig): void {
        this._config = config;
        this.dispatchEvent(new CustomEvent("config-changed", { detail: { config }, bubbles: true, composed: true }));
    }

    private _withCards(cards: ChildConfig[]): RotatingCardConfig {
        return { ...this._config!, cards };
    }

    private _formChanged(event: CustomEvent<{ value: FormData }>): void {
        event.stopPropagation();
        this._emit(configFromForm(this._config!, event.detail.value));
    }

    private _tabChosen(event: CustomEvent<{ name: string }>): void {
        this._guiMode = true;
        this._guiModeAvailable = true;
        this._selected = Number.parseInt(event.detail.name, 10);
    }

    private _addCard(): void {
        this._selected = this._config!.cards.length;
    }

    private _cardPicked(event: CustomEvent<{ config: ChildConfig }>): void {
        event.stopPropagation();
        this._keys.clear();
        this._emit(this._withCards([...this._config!.cards, event.detail.config]));
    }

    private _cardChanged(event: CustomEvent<{ config: ChildConfig; guiModeAvailable?: boolean }>): void {
        event.stopPropagation();
        const cards = [...this._config!.cards];
        cards[this._selected] = event.detail.config;
        this._guiModeAvailable = event.detail.guiModeAvailable ?? true;
        this._emit(this._withCards(cards));
    }

    private _cardIntervalChanged(event: CustomEvent<{ value: { interval?: unknown } }>): void {
        event.stopPropagation();
        const cards = [...this._config!.cards];
        cards[this._selected] = withCardInterval(cards[this._selected], event.detail.value.interval);
        this._emit(this._withCards(cards));
    }

    private _move(step: -1 | 1): void {
        const cards = [...this._config!.cards];
        const [card] = cards.splice(this._selected, 1);
        cards.splice(this._selected + step, 0, card);
        this._keys.clear();
        this._selected += step;
        this._emit(this._withCards(cards));
    }

    private _deleteCard(): void {
        const cards = [...this._config!.cards];
        cards.splice(this._selected, 1);
        this._keys.clear();
        this._selected = Math.max(0, this._selected - 1);
        this._emit(this._withCards(cards));
    }

    private _guiModeChanged(event: CustomEvent<{ guiMode: boolean; guiModeAvailable: boolean }>): void {
        event.stopPropagation();
        this._guiMode = event.detail.guiMode;
        this._guiModeAvailable = event.detail.guiModeAvailable;
    }

    private _toggleMode(): void {
        this.renderRoot.querySelector<CardElementEditor>("hui-card-element-editor")?.toggleMode();
    }

    static styles = css`
        .toolbar {
            display: flex;
            align-items: center;
            margin-top: 16px;
        }
        ha-tab-group {
            flex-grow: 1;
            min-width: 0;
            --ha-tab-track-color: var(--card-background-color);
        }
        .editor {
            border: 1px solid var(--divider-color);
            padding: 12px;
        }
        @media (max-width: 450px) {
            .editor {
                margin: 0 -12px;
            }
        }
        .options {
            display: flex;
            justify-content: flex-end;
        }
        .options .mode {
            margin-inline-end: auto;
        }
        .card-interval {
            display: block;
            margin-bottom: 16px;
        }
    `;
}

if (!customElements.get("rotating-card-editor")) {
    customElements.define("rotating-card-editor", RotatingCardEditor);
}

declare global {
    interface HTMLElementTagNameMap {
        "rotating-card-editor": RotatingCardEditor;
    }
}
