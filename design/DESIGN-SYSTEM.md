# Tea Farm Manager

The design system for the tea farm management app: a field mode for the people recording on the farm phone, and an owner mode for checking records, pay and profit. It's built on **Material Design 3** behaviour (Android-native components), with a modern look: Manrope type, soft lifted cards, a hero card per screen and a floating navigation bar. Light theme is **teal green and aqua**; dark theme is **night emerald**. *Tea Farm Manager* is a working name.

## Principles

1. **Field first.** Farm users have little phone experience and work outdoors. Each field screen does one task, with big targets, photos instead of lists, and as little typing as possible.
2. **Numbers first.** On every owner screen, the figure comes before the explanation: kg, KES, days since plucking, the gap with KTDA.
3. **Nothing hidden.** Every entry shows whether it's saved offline or synced. Locked entries look locked. Corrections are shown, not erased.
4. **Status never by colour alone.** Sunlight washes out colour, so every status carries an icon and a word as well as `status-ok`, `status-warn` or `status-danger`.

## Two modes

| | Field mode (farm phone) | Owner mode |
|---|---|---|
| Users | Manager, recorder | Owner, backup viewer |
| Tap targets | `touch-field` (64px) | `touch-owner` (48px) |
| Text | `body-large`; titles in `headline` | `body`; titles in `title` |
| Margins and gaps | `space-6` | `space-4` |
| Key figure | `figure-entry` while typing kg | `figure-display` for the screen's one big number |
| Language | Kiswahili first, English toggle | English first, Kiswahili toggle |
| Density | One task per screen | Cards and small charts, alerts at the top |

## Content fundamentals

- **Plain and short.** "Pima mfuko" / "Weigh the bag", not "Initiate weigh-in procedure".
- **Always give the unit:** `42.5 kg`, `KES 13/kg`, `9 days`. Thousands use commas: `31,370 kg`. Money is written `KES 1,250`.
- **Dates** are written `Mon 21 Dec`, and weeks run Monday to Saturday, as they do for payroll.
- **Name people,** not IDs: "Stella & Isaac", with their photo.
- **Alerts say what to do:** "Block E: 12 days since plucking. Send day workers."

## Visual foundations

- **Colour roles.** `primary` (teal green) for main actions and key figures; `hero` for the one deep card per screen that holds the key figure, with `on-hero` and `on-hero-muted` text; `accent` (aqua, or mint in dark) for highlights: the active nav tab, highlighted bars, progress fills and worker photo tiles, always with `on-accent`; `surface` for the page and `card` / `surface-container` for white cards lifted with `shadow-card`; `nav` for the floating bottom bar; `tertiary` (blue) for info and KTDA figures. All text pairs reach 4.5:1 in both themes.
- **Status.** Soft tinted chips and banners: `ok-container`, `warn-container`, `danger-container` with their `on-` text colours. Solid `status-ok`, `status-warn`, `status-danger` only for icons, rings and chart marks. Always pair status with an icon and a word.
- **Type.** Manrope (Google Fonts), weights 500–800, with tabular numerals and slightly tight letter-spacing (-0.02em) on figures. Big numbers are 800 weight.
- **Shape.** `radius-full` buttons and pills, `radius-md` (20px) cards and fields, `radius-lg` (28px) hero cards and the nav, `radius-sm` (12px) small tiles.
- **Depth.** White cards sit on the tinted surface with `shadow-card`; the main button uses `shadow-button`; the floating nav uses `shadow-nav`. No borders around cards.
- **Navigation.** A floating dark bar 16px from the edges and bottom, 68px tall: the active tab is an `accent` pill with icon and label, the others are icons only in `on-nav`.
- **Dark theme** (night emerald) uses the same roles.

## Iconography

Material Symbols (Rounded, filled when active) from Google Fonts: one icon per action, always with a label in field mode. Core icons: `scale` (weigh-in), `photo_camera` (slip photo), `inventory_2` (store), `payments` (payroll), `warning` / `error` / `check_circle` (status), `cloud_done` / `cloud_off` (sync). There's no logo yet, so the name is set in plain type for now.

## Components

Seven components, available as `window.TeaFarmManager` from `components/bundle.js`. They need React 18, tokens.css and the Roboto font.

- **Actions:** `Button` (filled, tonal, outlined, text; field or owner size)
- **Status:** `StatusPill` (ok, warn, danger, info, always with an icon), `SyncBadge` (synced, pending, offline; Kiswahili by default)
- **Field:** `WorkerCard` (photo, pay type, kg today, selected state), `NumberPad` (big keys for kg entry, with save)
- **Owner:** `StatCard` (one big figure with a status), `AlertCard` (what happened, what to do, one action)
