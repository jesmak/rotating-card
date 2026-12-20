# Rotating card

Home Assistant dashboard card that shows its cards one at a time in the same space, changing on a timer, so two or more
cards of the same size take the room of one.

[![GitHub Release][releases-shield]][releases] [![GitHub Release Date][release-date-shield]][releases] [![Downloads][downloads-shield]][releases] [![Marketplace][marketplace-shield]][marketplace] [![License][license-shield]](LICENSE)

<p>
<img src="https://raw.githubusercontent.com/jesmak/rotating-card/main/docs/images/daily-light.png#gh-light-mode-only" width="400" alt="A bar chart of the electricity cost of each of the last 14 days, with two dots at the bottom of the card, the first one long, as the first of two cards is showing">
<img src="https://raw.githubusercontent.com/jesmak/rotating-card/main/docs/images/daily-dark.png#gh-dark-mode-only" width="400" alt="A bar chart of the electricity cost of each of the last 14 days, with two dots at the bottom of the card, the first one long, as the first of two cards is showing">
<img src="https://raw.githubusercontent.com/jesmak/rotating-card/main/docs/images/monthly-light.png#gh-light-mode-only" width="400" alt="The same card showing its second card, a bar chart of the electricity cost of each month since July, with the two dots under the card this time">
<img src="https://raw.githubusercontent.com/jesmak/rotating-card/main/docs/images/monthly-dark.png#gh-dark-mode-only" width="400" alt="The same card showing its second card, a bar chart of the electricity cost of each month since July, with the two dots under the card this time">
</p>

## What is it?

A dashboard fills up with cards that are nearly alike, such as the cost of today and the cost of this month, the weather
now and the forecast, or the same chart over a day and over a year. Side by side they take twice the room, and on a wall display
there is seldom room to spare.

This card holds such cards in one place and shows one at a time. Every few seconds it fades to the next one, or slides,
or simply switches. It is a stack whose cards share the same space instead of sitting under or beside each other.

It is made for a display nobody touches, so it rotates by itself and swiping is off unless you turn it on. It keeps out
of its cards' way. They are created by Home Assistant just as a vertical or horizontal stack creates them, so each card
works as it does anywhere else, its visibility conditions included.

## Installation

### With the Marketplace

1. Open Settings › Marketplace, choose Add from link and paste `https://github.com/jesmak/rotating-card`
2. Open Rotating card in the Marketplace and choose Install
3. Refresh your browser

### Manual

1. Take `dist/rotating-card.js` from the source code of the [latest release][releases] and copy it to the `config/www`
   folder of your Home Assistant installation
2. In Home Assistant settings, open dashboards, click the three dots at the top right and open resources
3. Add a new resource with the path `/local/rotating-card.js` and type JavaScript
4. Refresh your browser

## Options

Every option but `height` is in the visual editor.

| Name                  | Type    | Description                                                                                                                           | Default  |
| --------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| `cards`               | list    | The cards to rotate, each as you would write it in a stack                                                                            | required |
| `auto_rotate`         | boolean | Change the cards on a timer. Off, they change only by swiping, a dot or an arrow key, and the timeline and the countdown are left out | `true`   |
| `interval`            | number  | Seconds each card is shown, at least 1                                                                                                | `10`     |
| `effect`              | string  | How one card changes to the next, `fade`, `slide` or `none`                                                                           | `fade`   |
| `transition_time`     | number  | Seconds a fade or a slide takes, at least 0.1                                                                                         | `0.5`    |
| `slide_direction`     | string  | Which way the cards move as the next one slides in, `left`, `right`, `up` or `down`. Going back moves them the other way              | `left`   |
| `hidden_cards`        | string  | `live` keeps every card up to date while it is hidden, `frozen` updates a card only while it shows                                    | `live`   |
| `indicator`           | string  | What shows which card is on, `dots`, `timeline` (a line that fills until the next change) or `none`                                   | `dots`   |
| `indicator_position`  | string  | `bottom` or `top`                                                                                                                     | `bottom` |
| `indicator_placement` | string  | `inside` draws the indicator over the card, `outside` in a strip of its own under or above it                                         | `inside` |
| `countdown`           | boolean | Show the seconds until the next card                                                                                                  | `false`  |
| `countdown_position`  | string  | `bottom` or `top`                                                                                                                     | `bottom` |
| `countdown_placement` | string  | `inside` draws the countdown over the card, `outside` in a strip of its own under or above it                                         | `inside` |
| `swipe`               | boolean | Change cards by swiping, and by tapping a dot                                                                                         | `false`  |
| `swipe_area`          | string  | Where on the card a swipe may start, `all`, `top_half`, `bottom_half`, `top_third`, `middle_third` or `bottom_third`                  | `all`    |
| `resume_after`        | number  | Seconds the rotation waits after a swipe or a tap on a dot before it goes on                                                          | `30`     |
| `height`              | number  | The card's height in pixels. A sections view gives it the whole rows this rounds up to. YAML only                                     |          |

A card in `cards` can have an interval of its own, in seconds, under `view_layout`. It is the one key Home Assistant
lets every card carry for whatever holds it, so the card's own options and its visual editor are left alone.

```yaml
cards:
  - type: markdown
    content: Shown for 30 seconds
    view_layout:
      interval: 30
```

## What it shows

One of its cards at a time, in the order they are listed, starting again from the first after the last. A card whose
visibility conditions hide it is passed over, and a card that hides while it is showing gives way to the next one at
once. With only one card left to show, the card stands still and draws no indicator. Without any cards, it asks for them
to be added.

A card's interval starts once it has come in, so a long transition doesn't eat into the time it is shown. Sliding cards
keep a stack's gap between them, the theme's `--stack-card-gap` or 8 px.

The rotation waits while the browser tab is in the background and goes on from where it was. In the editor, the preview
shows the card whose tab is open and waits there, and goes on rotating once the tab for adding a card is open.

The indicator's dots, or its timeline, are in the theme's primary colour. Inside the card, the dots sit on a small
background of the card's own colour 4 px from its edge, which keeps them readable over whatever the card has there.
The timeline runs along the edge itself, within its corners. Both still cover that part of the card, so `outside` is
the choice for a card with something it needs at that edge. Outside, the indicator takes a strip of 14 px (dots) or
12 px (timeline).

The countdown shows the whole seconds left, in the theme's secondary text colour. It reaches 0 as the cards change,
and shows 0 until the next card has come in. In the same place as the dots, the two share one background, the dots
first. With the timeline, the seconds sit on a background of their own on the timeline's inner side. Outside, the
countdown alone takes a strip of 22 px, and with the timeline 30 px.

Where the system asks for reduced motion, the cards change without a transition and the timeline moves once a second.

## Size

The rotating card decides its size, and its cards live with it, like the cards of a stack in a fixed space.

- **In a sections view** its size is the layout tab's rows and columns. Until you set them, it asks for the largest
  rows and columns of its cards, and one row more for an indicator or a countdown outside. When one
  of its cards asks for no number of rows, such as a list that grows with what it holds, it is as tall as its tallest
  card instead. The layout tab doesn't go under the rows one of its cards needs. A `height` given for another view
  counts here as the whole rows it rounds up to.
- **Elsewhere** it is `height` pixels tall when you give one. Without it, it is as tall as its tallest card.

Each card gets a box of that size. A card that fills the room it is given fills the whole box, and one that doesn't sits
at the top at its own size, with empty space under it. A card larger than the box is cut off at its edge, as it would
otherwise draw over the cards around it. Cards of the same size work best, and nothing else on the dashboard moves when
one card changes to the next, whatever their sizes.

`hidden_cards: frozen` saves the work of updating cards nobody sees, which a slow wall display may notice with many
charts. A frozen card is brought up to date as it comes in, and its visibility conditions are checked with the current
state before it is passed over.

## Swiping

With `swipe` on, a swipe sideways changes the card, the tapped dots jump to their card, and the arrow keys change it
while a dot has focus, or the card itself when it has no dots. The card follows the finger and slides sideways whatever
`effect` and `slide_direction` say. After a swipe, a tap or an arrow key, the card on show stays for `resume_after`
seconds plus its full interval, and the timeline and the countdown count both.

Swipes up and down are left to the page, so a phone still scrolls. A tap that isn't a swipe goes to the card under it.

Some cards swipe sideways themselves, such as a row of chips that scrolls, a map or a chart that pans. A swipe that
starts on such a part is left to that card. A part counts as one when it really scrolls sideways (`overflow-x` of
`auto` or `scroll` with more than fits), or when its `touch-action` leaves out panning sideways (`none` or `pan-y`). A
card that handles swipes some other way can't be told apart, and for it `swipe_area` keeps swipes to a part of the card
that has nothing of its own to swipe. A strip outside the card, with the indicator in it, can always be swiped.

## Examples

Today's and this month's electricity cost in the room of one card, as in the pictures above:

```yaml
type: custom:rotating-card
interval: 15
cards:
  - type: statistics-graph
    title: Electricity cost per day
    entities:
      - sensor.example_electricity_cost
    stat_types:
      - change
    chart_type: bar
    period: day
    days_to_show: 14
  - type: statistics-graph
    title: Electricity cost per month
    entities:
      - sensor.example_electricity_cost
    stat_types:
      - change
    chart_type: bar
    period: month
    days_to_show: 160
```

On a wall display fitted by the pixel, sliding, with a timeline under the cards:

```yaml
type: custom:rotating-card
height: 230
effect: slide
indicator: timeline
indicator_placement: outside
cards:
  - type: weather-forecast
    entity: weather.example_home
    forecast_type: hourly
  - type: weather-forecast
    entity: weather.example_home
    forecast_type: daily
```

A warning that joins the rotation only while there is one, and for longer than the rest:

```yaml
type: custom:rotating-card
swipe: true
cards:
  - type: tile
    entity: sensor.example_outdoor_temperature
  - type: tile
    entity: binary_sensor.example_water_leak
    visibility:
      - condition: state
        entity: binary_sensor.example_water_leak
        state: "on"
    view_layout:
      interval: 30
```

## Translating

The card's texts are in `src/localize/languages/`, one JSON file per language, named by its language code, such as
`en.json` and `fi.json`. To add a language, copy `en.json` to the new language's code, such as `sv.json`, and translate
the values. A file may name a region, such as `pt-br.json`. It is used for `pt-BR`, falling back to a file for the
language alone (`pt.json`), and then to English. Nothing else needs changing. The card finds the file by itself and uses
it when Home Assistant is set to that language. A text left out falls back to English. The texts of the card editor's
tabs and buttons are Home Assistant's own.

| Language | State      |
| -------- | ---------- |
| English  | Up to date |
| Finnish  | Up to date |

A language that is up to date has every text of the latest release. One that matches an older version was complete
for that version, and shows the texts added or changed since then in English, or as they were. A translation is
accepted when it has every text `en.json` has, and it brings its language up to date. The table is updated at each
release, so leave it as it is in a pull request.

## Development

Requires Node 22.13 or newer.

```
npm install
npm run check
```

`npm run check` typechecks, lints, checks formatting, runs the tests and builds `dist/rotating-card.js`, which is the
file the Marketplace installs and is committed to the repository.

| Path                      | What it contains                                                                 |
| ------------------------- | -------------------------------------------------------------------------------- |
| `src/rotating-card.ts`    | The card itself, its rotation, indicator and swiping                             |
| `src/config.ts`           | Reading the config, its defaults and each card's own interval                    |
| `src/navigation.ts`       | The next card to show, the swipe area, and telling a card's own sideways gesture |
| `src/editor.ts`           | The visual editor, built on Home Assistant's own stack editor parts              |
| `src/localize/languages/` | The card's texts, one JSON file per language                                     |
| `docs/screenshots.json`   | The made-up data the README's screenshots are taken from                         |
| `tests/`                  | Tests, run with vitest                                                           |

The cards are Home Assistant's own `hui-card` elements, the ones its stacks use, so the tests stand one in for it.

## Contributing

Pull requests are welcome. Open them against the `dev` branch, where the work for the next release is collected.
`main` holds the latest release and moves only when a new one is made, so this README always describes the released
version.

## Support

Hey dude! Help me out for a couple of :beers: or a :coffee:!

<a href="https://www.buymeacoffee.com/jesmak"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-black.png" height="40" alt="Buy me a coffee"></a>

## License

MIT, see [LICENSE](LICENSE).

[releases-shield]: https://img.shields.io/github/release/jesmak/rotating-card.svg?style=for-the-badge
[release-date-shield]: https://img.shields.io/github/release-date/jesmak/rotating-card?style=for-the-badge
[releases]: https://github.com/jesmak/rotating-card/releases
[downloads-shield]: https://img.shields.io/github/downloads/jesmak/rotating-card/total.svg?style=for-the-badge
[marketplace-shield]: https://img.shields.io/badge/Marketplace-Custom-orange.svg?style=for-the-badge
[marketplace]: https://my.home-assistant.io/redirect/marketplace_repository/?owner=jesmak&repository=rotating-card&category=plugin
[license-shield]: https://img.shields.io/github/license/jesmak/rotating-card.svg?style=for-the-badge
