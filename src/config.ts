import { browserLanguage, translate } from "./localize/localize";

export const EFFECTS = ["fade", "slide", "none"] as const;
export const DIRECTIONS = ["left", "right", "up", "down"] as const;
export const INDICATORS = ["dots", "timeline", "none"] as const;
export const POSITIONS = ["bottom", "top"] as const;
export const PLACEMENTS = ["inside", "outside"] as const;
export const HIDDEN_CARDS = ["live", "frozen"] as const;
export const SWIPE_AREAS = ["all", "top_half", "bottom_half", "top_third", "middle_third", "bottom_third"] as const;

type Effect = (typeof EFFECTS)[number];
type Direction = (typeof DIRECTIONS)[number];
type Indicator = (typeof INDICATORS)[number];
type Position = (typeof POSITIONS)[number];
type Placement = (typeof PLACEMENTS)[number];
type HiddenCards = (typeof HIDDEN_CARDS)[number];
export type SwipeArea = (typeof SWIPE_AREAS)[number];

/** A child card's config, as Home Assistant's own stacks take it. */
export interface ChildConfig {
    type: string;
    /** Options for whatever holds the card, the one key Home Assistant's strict card configs allow for it. */
    view_layout?: { interval?: number; [key: string]: unknown };
    [key: string]: unknown;
}

export interface RotatingCardConfig {
    type: string;
    cards: ChildConfig[];
    /** Off, the cards change only when someone swipes, taps a dot or presses an arrow key. */
    auto_rotate?: boolean;
    interval?: number;
    effect?: Effect;
    /** Seconds a fade or a slide takes. */
    transition_time?: number;
    /** Which way the cards move as the next one slides in. */
    slide_direction?: Direction;
    indicator?: Indicator;
    indicator_position?: Position;
    indicator_placement?: Placement;
    /** The seconds left until the next card. */
    countdown?: boolean;
    countdown_position?: Position;
    countdown_placement?: Placement;
    hidden_cards?: HiddenCards;
    swipe?: boolean;
    swipe_area?: SwipeArea;
    resume_after?: number;
    /** Pixels, for a dashboard fitted by the pixel. A sections view sizes the card by its rows instead. */
    height?: number;
}

/** The config with every default filled in. */
export interface Settings {
    cards: ChildConfig[];
    autoRotate: boolean;
    interval: number;
    effect: Effect;
    transitionTime: number;
    direction: Direction;
    indicator: Indicator;
    position: Position;
    placement: Placement;
    countdown: boolean;
    countdownPosition: Position;
    countdownPlacement: Placement;
    hiddenCards: HiddenCards;
    swipe: boolean;
    swipeArea: SwipeArea;
    resumeAfter: number;
    height?: number;
}

export const DEFAULT_INTERVAL = 10;
export const DEFAULT_RESUME_AFTER = 30;
export const DEFAULT_TRANSITION_TIME = 0.5;
/** The shortest transition, as anything quicker is no transition at all, which `effect: none` already is. */
export const MIN_TRANSITION_TIME = 0.1;
/** The shortest interval, so a typo of 0 or 0.1 doesn't spin the card and the browser with it. */
export const MIN_INTERVAL = 1;

/** The card has no language of its own yet when Home Assistant gives it a config, so the page's is used. */
function refuse(key: string, values: Record<string, string> = {}): never {
    throw new Error(translate(browserLanguage(), `common.${key}`).replace(/\{(\w+)\}/g, (_, name: string) => values[name] ?? ""));
}

/** Reads a config the way the card uses it. Throws on what can't be meant, so Home Assistant shows the error. */
export function settings(config: RotatingCardConfig): Settings {
    if (!config || !Array.isArray(config.cards)) {
        refuse("invalid_cards");
    }
    config.cards.forEach((card, index) => {
        if (!card || typeof card !== "object" || typeof card.type !== "string") {
            refuse("invalid_card", { n: String(index + 1) });
        }
    });
    return {
        cards: config.cards,
        autoRotate: config.auto_rotate !== false,
        interval: atLeast(config.interval, "interval", DEFAULT_INTERVAL, MIN_INTERVAL),
        effect: choice(config.effect, "effect", EFFECTS, "fade"),
        transitionTime: atLeast(config.transition_time, "transition_time", DEFAULT_TRANSITION_TIME, MIN_TRANSITION_TIME),
        direction: choice(config.slide_direction, "slide_direction", DIRECTIONS, "left"),
        indicator: choice(config.indicator, "indicator", INDICATORS, "dots"),
        position: choice(config.indicator_position, "indicator_position", POSITIONS, "bottom"),
        placement: choice(config.indicator_placement, "indicator_placement", PLACEMENTS, "inside"),
        countdown: config.countdown === true,
        countdownPosition: choice(config.countdown_position, "countdown_position", POSITIONS, "bottom"),
        countdownPlacement: choice(config.countdown_placement, "countdown_placement", PLACEMENTS, "inside"),
        hiddenCards: choice(config.hidden_cards, "hidden_cards", HIDDEN_CARDS, "live"),
        swipe: config.swipe === true,
        swipeArea: choice(config.swipe_area, "swipe_area", SWIPE_AREAS, "all"),
        resumeAfter: atLeast(config.resume_after, "resume_after", DEFAULT_RESUME_AFTER, 0),
        height: config.height === undefined ? undefined : atLeast(config.height, "height", 0, 1),
    };
}

/** A card's own interval in seconds, or the shared one. */
export function cardInterval(card: ChildConfig, shared: number): number {
    const own = card.view_layout?.interval;
    return typeof own === "number" && Number.isFinite(own) ? Math.max(MIN_INTERVAL, own) : shared;
}

function atLeast(value: unknown, name: string, fallback: number, least: number): number {
    if (value === undefined || value === null) {
        return fallback;
    }
    if (typeof value !== "number" || !Number.isFinite(value) || value < least) {
        refuse("invalid_number", { name, least: String(least) });
    }
    return value;
}

function choice<T extends string>(value: unknown, name: string, options: readonly T[], fallback: T): T {
    if (value === undefined || value === null) {
        return fallback;
    }
    if (!options.includes(value as T)) {
        refuse("invalid_choice", { name, options: options.join(", ") });
    }
    return value as T;
}
