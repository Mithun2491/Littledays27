# Little Days · design system V2

**Proposed specification.** These are design values for review. Existing CSS, theme identities, data and user preferences remain in place during the audit.

## Theme foundations

Use shared role names across modes. Every value below is hexadecimal. Retain each approved identity, including the cool cast of Cloud Slate and its lower-chroma distinction from the more saturated Blue Hour. Midnight Ink uses green-charcoal with warm ink and brass highlights. Olive Garden uses leafy neutrals. Rosewood uses muted rose rather than a global pink wash.

| Token | Cloud Slate | Midnight Ink | Olive Garden | Rosewood | Blue Hour |
|---|---|---|---|---|---|
| Canvas | #F4F7FB | #202624 | #EEF2E9 | #F5EBE9 | #E9EEF6 |
| Paper | #FFFFFF | #29322E | #FCFDF9 | #FFF9F7 | #F6F8FD |
| Secondary surface | #EEF3F9 | #34403A | #E4ECDD | #F1DEDB | #DDE6F1 |
| Ink | #172936 | #F4F2E9 | #243627 | #492D34 | #23334E |
| Secondary ink | #4B6073 | #C1CABD | #4D624E | #704E55 | #465C75 |
| Quiet rule | #D1DCE8 | #46564C | #CCD8C8 | #E4CAC8 | #C5D2E3 |
| Interactive outline | #71869A | #87958A | #6C846C | #947278 | #6E819B |
| Primary action | #285476 | #E0C58D | #33583D | #783C4E | #344F73 |
| Ink on primary action | #FFFFFF | #231C10 | #FFFFFF | #FFFFFF | #FFFFFF |
| Focus outline | #2D6695 | #F4CE86 | #406A4A | #8D485D | #416995 |
| Selected surface | #E0ECF8 | #3D4B3E | #DCEAD8 | #F2DCE3 | #D8E6F6 |

Pair primary and secondary ink with paper and the named secondary surfaces. Input labels and placeholders use secondary ink, with placeholders reserved for examples. Use Quiet rule for a divider; use Interactive outline where a boundary alone identifies a control. Focus uses a 2 px visible outline, offset 2–3 px, with a contrasting gap when adjacent to a filled surface. Selection has both a defined outline or marker and ink on Selected surface. The main theme maps to reading and chrome; use a separate paper token set for note templates and a print palette with dark ink on light paper. Store color and theme IDs semantically; preserve existing numeric theme indices during migration.

### Roles and states

| Role | Default | Hover | Pressed / selected | Disabled / readonly |
|---|---|---|---|---|
| Primary button | Primary action with its paired ink | Mix action toward ink-on-action by no more than 6%, with contrast checked | Mix action toward ink-on-action by no more than 12%, plus a pressed surface cue | Secondary surface with explicit disabled ink treatment and disabled semantics |
| Secondary button | Paper + Interactive outline + Ink | Secondary surface | Selected surface + Ink; pair toggle with a state marker | Quiet rule with secondary ink and aria/native disabled |
| Tertiary or link | Theme Ink or Primary action when it meets text contrast | Underline or secondary fill | Underline and pressed cue | Visibly unavailable; no clickable styling |
| Input | Paper + Interactive outline + persistent label | Outline toward Ink | Focus outline; selected text uses Selected surface/Ink | Readonly remains legible and selectable; disabled has separate semantics |
| Input error | Error outline with inline message and field association | Preserve error context | Keep distinct focus outline around error state | Explain why editing is unavailable |
| Selected list, filter, tab or date | Selected surface + Ink | Maintain shape or underline cue | Label/icon and keyboard state match the actual selection | Avoid color-only signaling |
| Overlay and modal | Paper over a 45% deep-slate scrim; retain scroll and return focus | n/a | Active actions use the roles above | Disabled actions stay explained when a dependency is unavailable |
| Read-only structural divider | Quiet rule or spacing | n/a | n/a | n/a |

Apply themed UI colors consistently to the calendar, chart annotations, drawing toolbar and chrome. A user's custom accent is a decoration token until tested against the intended active background. If it fails, keep the approved theme action, selection and focus colors and show the accent only on ornamental marks. Preserve existing user-selected colors without applying them to functional text by default.

### Status, calendar, and charts

| Role | Light ink / surface | Midnight Ink ink / surface | Use |
|---|---|---|---|
| Information | #1C547B / #E2EFF9 | #C8E7FF / #263D4C | Information, neutral notices and service states |
| Success | #285A40 / #E6F2E9 | #C7EACC / #2A4134 | Saved, done, achieved; check icon |
| Warning | #684715 / #FFF0D4 | #F8DEA9 / #4B3D28 | Upcoming, skip, review needed; calendar or flag icon |
| Error | #842F45 / #FBE7EB | #FFC8D1 / #4A3038 | Validation, failed save and destructive confirmation; error icon |

Calendar weekday ink uses Ink. Weekend tint uses Secondary surface with a weekend header label. Selection uses Selected surface and a focusable date outline. Holiday uses Warning, bank closure uses neutral Information with a bank marker, cultural observance uses Warning with a distinct cultural/event glyph, birthday uses Rosewood-toned Error-pair colors with a cake marker and a plain birthday label (no error icon), task uses Success/outline check, timed event uses Information/dot, reminder uses Warning/bell. Overlapping items retain separate labels in the agenda. Month accents may decorate a header or small region while preserving marks and text identity. Dark mode uses the dark pairs above in calendar tint recipes.

Charts use the theme's Primary action for the primary series, Information for comparison, Warning for future/budget, Success for income or reached targets, and Error for expenses over budget where labeled. Accent colors can fill bars with Ink labels in an adjacent neutral surface. Use the Interactive outline on any necessary axis line, marker or boundary; distinguish multiple series with position, signs, dash/pattern or direct labels. Provide the data table or a text summary and retain precision. Notifications share status roles, a descriptive icon, persistent message when action is required and an accessible polite/assertive announcement selected by urgency. Transient success should never steal focus.

### Contrast checks

Proposed values were checked with relative luminance math for named pairs. These are token calculations, with rendered backgrounds, state compositing, focus and disabled behavior to be checked on the real screens. Normal text targets at least 4.5:1, large text at least 3:1, and necessary non-text controls and markers target at least 3:1 against adjacent colors. Main touch hit areas target 44×44 CSS px. WCAG 2.2 AA target-size minimum is a separate 24×24 CSS px criterion with exceptions; do not equate an under-44 count with a conformance failure. [W3C text contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) · [W3C non-text contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html) · [W3C target size](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html)

| Theme | Ink / paper | Secondary ink / secondary surface | Button foreground / action | Interactive outline / canvas | Focus / canvas | Ink / selected |
|---|---:|---:|---:|---:|---:|---:|
| Cloud Slate | 14.93 | 5.85 | 8.02 | 3.50 | 5.67 | 12.46 |
| Midnight Ink | 11.78 | 6.42 | 10.07 | 4.91 | 10.28 | 8.23 |
| Olive Garden | 12.60 | 5.47 | 8.06 | 3.59 | 5.48 | 10.30 |
| Rosewood | 11.79 | 5.57 | 8.22 | 3.63 | 5.58 | 9.44 |
| Blue Hour | 11.94 | 5.47 | 8.36 | 3.42 | 4.90 | 10.01 |

Status-pair ratios are 6.89/8.81 for info, 6.94/8.44 for success, 7.46/8.02 for warning, and 7.17/8.15 for error (light/dark). Verify hover and pressed mixing in code and chart colors against rendered surfaces before approval to ship.

## Exactly nine families

| Family | Approved role |
|---|---|
| Instrument Serif | Default editorial cover, date masthead and chosen major headings; regular face |
| Fraunces | Optional expressive display and journal heading; use true variable weights |
| Manrope | Default UI, body, labels, captions, controls and tabular numerals where supported |
| DM Sans | Alternative UI or long-form reading; pair with either serif at equivalent metrics |
| Space Grotesk | Optional numeric/date or concise heading voice; use tabular features only after checking the face and glyphs |
| Caveat | Default optional personal annotation and one-line accent |
| Kalam | Optional alternate handwriting for a brief personal annotation |
| Noto Sans KR | Korean UI or content; fallback for Korean glyphs, including in headings |
| Noto Sans Tamil | Tamil UI/content and calendar labels, including multilingual headings |

Keep independent heading, body and handwriting roles. Use the same committed preferences on entry and after refresh. Numeric role inherits a suitable approved sans with tabular CSS when supported and aligned columns when unsupported. Handwriting gets a separate, optional annotation slot and does not carry critical labels. Restrict selectable weights based on loaded faces: Instrument Serif regular, Kalam 400/700, variable families within the installed axes. Indicate unavailable values clearly rather than synthesizing them silently. Assign language tags and spell out fallback order after the selected family; prefer locale-appropriate font in a multilingual span. Tamil/Korean labels need at least 13–14 px, generous 1.4–1.6 line-height and normal tracking. Check shaping, glyph fallback, extended data, line wraps, loaded subsets and print/export.

| Type role | Desktop | Tablet | Mobile | Use |
|---|---|---|---|---|
| Display | 52/56 | 44/50 | 38/43 | Cover and date focal point |
| Page title | 38/43 | 34/40 | 30/36 | One title per route |
| Section | 28/34 | 26/32 | 24/30 | Top-level group |
| Local heading | 22/29 | 21/28 | 20/27 | Active work surface |
| Body | 15–16 / 23–26 | 15–16 / 23–26 | 15–16 / 23–26 | UI content and prose |
| Meta | 13/18 | 13/18 | 12–13 / 17–19 | Caption, secondary info |
| Data | 14–16 / 20–24 | 14–16 / 20–24 | 14–16 / 20–24 | Strong units, signs and time |
| Handwriting | 20–26 / 1.3 | 20–24 / 1.3 | 18–22 / 1.35 | Optional personal accent |

Sizes and line heights are CSS pixels except where expressed as a ratio. Let browser zoom and user type size reflow labels and fields. Keep 52–68 characters for regular reading and 42–60 for writing previews. Avoid tracked all-caps for functional metadata.

## Spacing, shape and composition

Use 4, 8, 12, 16, 20, 24, 32, 40, 48, 64 px. Use 4–8 inside a control cluster, 8–12 within a row, 16–24 between related groups, and 32–48 between editorial sections. Margins go from 16 px on phone to 24 px on tablet and 32–48 px on desktop. Content max around 1320 px and editorial prose independently constrained. Radius scale 0, 4, 6, 10, 16; sharp rules for ledgers, 4–6 for controls, 10 for sheets and raised paper, 16 for an intentional image or movable panel. Use at most one restrained tinted elevation under a floating sheet; idle lists and the calendar should rely on rules and spacing. No fixed-height hero reservation on Today.

## Components and interaction contracts

- **Navigation** uses a labeled current route, focus restoration, one announcement on actual view change and a consistent back-to-context affordance. Keep the skip link. A mobile modal drawer contains keyboard focus, prevents background interaction, closes on Escape, and returns to its trigger.
- **Button and field** each use a persistent accessible name, visible focus, error association and predictable loading. Icon controls pair with visible labels where intent is unclear; support keyboard and touch without relying on hover.
- **Rows and cards** use headings, labels and actions in that order. A list row can open detail, while its nested buttons retain separate names and actions. Use a card when it actually defines a raised object or photo, not for every section. In table-like expense data use meaningful row/column headers or an equally accessible stacked ledger.
- **Dialog and inline editor** share Save/Cancel/Close semantics. Use an inline editor for a short action and an accessible modal or full-screen sheet for a bounded complex form. Preserve drafts across responsive presentation changes. Keyboard path and backdrop behavior must match the type of overlay.
- **Date, chart or toggle** uses one data owner. Selection, pressed state, current date, holiday, event, done and skipped have distinct programmatic and visual representations. Calendar keyboard can traverse the date matrix without a separate Tab stop for each date; retain direct access to dates and expanded labels.
- **Toolbar** groups actions by task and keeps Mode, Undo/Redo and the currently relevant action visible. Offer explicit overflow that is discoverable and keyboard reachable. Keep focus and selection stable when formatting or adjusting artwork. Use alternate keyboard/number controls for canvases and placement.
- **Empty, loading and problems** give a short explanation and the next available action, visual loading reserves structure, and errors retain input and announced status. Never replace private user data with fabricated filled states.

## Responsive contracts

| Range | Navigation | Content | Controls |
|---|---|---|---|
| 320–479 px | Four labeled bottom destinations, contextual top actions, full-screen sheets | One content column, phone calendar matrix plus agenda, contacts and ledger as stacked entries, editor paper primary | 44 px target for primary interactions, wrap or contextualize controls; avoid horizontal page scroll. The software keyboard must not cover Save/Close |
| 480–767 px | Same destinations; responsive local chooser | One main surface plus occasional two-up media or short fields | Optional details in separate sheet or in-flow section; no global sticky obstruction |
| 768–1023 px | Group rail or compact drawer | One or two columns only after min sizing is met | Calendar agenda may flow below; inspector becomes overlay; retain explicit drag alternatives |
| 1024–1279 px | Group rail with local navigator where relevant | 8–12 column grid; page widths adjusted for two-pane work | Use room for one persistent secondary pane; other tools contextual |
| 1280 px and up | Full navigation hierarchy with optional local depth | 12-column editorial grid, max canvas; keyboard-friendly split views | Desktop contextual actions, fixed reading measure and generous gutters |

Validate at 320/375/430/768/1024/1280/1440, browser zoom, 200% text, safe areas and visible focus below any sticky areas. Diagrams and date matrices may require their inherent spatial form; provide a readable alternate agenda or details surface and avoid horizontal page scrolling. [W3C reflow guidance](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html) · [W3C visible focus guidance](https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html)

## Motion

Use 80–120 ms press or checkbox acknowledgement, 140–200 ms selection/calendar change, and 180–240 ms navigation or sheet entry. Use transform/opacity with no layout jolt. Calendar transitions preserve day focus and avoid animating every cell. Draw/drag follows input with minimal latency; snap hints and selection handles explain placement. Change the timer ring on elapsed steps without pulse or countdown audio unless explicitly enabled. Use static skeletons by default or a restrained shimmer only when motion is allowed. Honor system reduced motion and an app override; disable nonessential displacement, smooth scrolling and parallax, retain instant visual confirmations, and keep keyboard and screen-reader feedback identical.

## Future sound design

Audio is optional and off by default. No autostart on route change, app launch, focus completion, or restored preferences. An explicit user gesture starts any preview or ambient sound. Typing options are mechanical keyboard, soft keyboard, typewriter, touchscreen taps and pencil. Ambient options are rain, forest, birds, ocean, flowing water and wind. Interaction cues cover page turn, task completion, primary button feedback, focus timer and notifications. Keep the current explicit brown-noise control as a separate existing behavior until a migration is approved.

Offer one master mute, per-category enable/disable and volume, a named profile and an individual cue preview. Persist local settings and the profile choice, and keep playback itself stopped on reload. Sound may reinforce an action, never be the only signal. Suspend or stop when visibility changes according to platform behavior and user choice; lazy-load compressed clips on demand, use a bounded concurrent voice budget, cap typing triggers, avoid constant work on mobile and verify silent mode behavior. Future sound assets and implementation require separate approval.
