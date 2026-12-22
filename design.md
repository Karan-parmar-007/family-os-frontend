# Design: Family OS

The locked system. Every screen reads this first and shares it. Change it on purpose; the file is the rule.

## System
- Genre: modern-minimal
- Shape: app screen (a tool people work in; no hero, no marketing rhythm)
- Theme: Coral. Warm paper, ink text, one coral signal.
- Axes: light / grotesk-sans / warm. Posture: restrained.

## Tokens
`src/styles.css` is the source of truth. Never write a literal colour or `font-family` in a component; use the Tailwind names below, which map to the tokens.

| Role | Tailwind name | Use |
| --- | --- | --- |
| Page | `bg-background` | the paper behind everything |
| Sheet | `bg-card` (also `bg-cotton`) | panels, tables, dialogs, inputs |
| Sidebar | `bg-desk` | the navigation rail only |
| Quiet fill | `bg-secondary`, `bg-paper-3` | hover, selected rows, chips |
| Text | `text-foreground` | everything by default |
| Secondary text | `text-muted-foreground` | labels, meta, help |
| Hairline | `border-border` (controls: `border-input`) | every divider and edge |
| Primary action | `bg-primary text-primary-foreground` | the ink board; one per view |
| Signal | `text-brand`, `bg-brand` | links, the current nav item's icon, unread count |
| Money in | `text-positive` | amounts received, positive net |
| Problem | `text-negative`, `bg-destructive` | overdue, errors, destructive actions |
| Caution | `text-warning` | due soon, pending |
| Focus | automatic | 2px coral outline on `:focus-visible`; do not remove it |

Coral is a signal, not decoration. It never colours an amount: money in is green with a plus sign, money out is plain ink with a minus sign (`<Money signed />`).

## Type
- Text: General Sans (400, 500, 600). Headings are 600 with tight tracking, set in the base layer; do not add `font-bold` or `tracking-*` to them.
- Figures: `.fig` (Geist, tabular numerals) for every amount in a row, column or stat. `.fig-hero` for the one large standalone amount on a screen. `font-mono` resolves to the same face; prefer `.fig`.
- Codes (join codes, policy numbers, tokens): `.code`.
- Sizes: page title 26/30px, section title 18px, body 14-16px, meta 12px. Inputs are 16px on phones so the browser does not zoom.
- Labels, table heads, tags and nav items are sentence case, never tracked capitals, never an eyebrow above a heading.
- No emoji as icons. No middle-dot-joined meta strings; use a comma or separate elements.

## Shape
- Radius: 8px sheets and buttons, 6px inputs and chips, 12px dialogs, full for avatars and pills.
- One surface level. A `Panel` never sits inside another `Panel` or `Card`. Separate with space or a hairline, not a nested box.
- Shadow: `shadow-card` on sheets, `shadow-xl` on dialogs. No coloured or glow shadows, no gradients, no `backdrop-blur` on large areas (it is slow on phones).
- Motion: 150-220ms on colour, opacity and transform only. Never `transition-all`. Nothing animates on load.

## Shell (`src/components/layout`)
- `AppShell` wraps every signed-in screen and places children in the shared page column (`.app-page`, max 76rem). Screens do not add their own outer padding or max-width.
- Desktop (1024px and up): fixed 15rem sidebar, slim sticky top bar.
- Phone and tablet: top bar, bottom tab bar (Home, Income, Expenses, Debts, More), full menu in a drawer.
- The assistant opens from "Ask" in the top bar.

## Building blocks (`src/components/app`)
Use these before writing new markup.

| Component | For |
| --- | --- |
| `PageHeader` | the screen's title, one line of help, its actions (primary action last) |
| `Section` | a titled block; optional description and action |
| `Panel` | the sheet. `padded={false}` when it holds a table or list |
| `StatRow` + `Stat` | two to four figures on one sheet, hairline divided |
| `ListPanel` + `ListRow` | ledger-like records: title, meta, amount, row actions |
| `.tbl` inside `Panel padded={false}` | true tables; wrap in `.tbl-wrap` when columns may overflow; hide secondary columns under `sm` and fold them into the first cell |
| `Money` | any amount; `signed` for direction |
| `FilterBar` | filters above a list |
| `EmptyState`, `ErrorState`, `SkeletonRows`, `SkeletonStats`, `SkeletonBlock` | the other three states |
| `FosModalOverlay` + `FosModalPanel` (`src/components/ui/fos-modal`) | form dialogs: bottom sheet on a phone, centred panel above |

Every region that loads data draws four states: loading (a skeleton in the shape of what is coming), empty (what belongs here and the one action that fills it), error (what failed and a retry), and full.

## Controls
- Primary: ink board, 36px (44px on touch). One per view; the rest are `outline` or `ghost`.
- Row actions: icon buttons with an `aria-label`; more than two collapse into a menu.
- Destructive actions confirm first and use the `destructive` variant only in the confirmation.
- Forms: label above field, help under it, one column on phones, at most two columns from `sm`. Footers use `.form-actions` (stacked full-width on phones, right-aligned above).

## Responsive
- Design at 390px first, then 768px, then 1280px. Nothing scrolls sideways except a table inside `.tbl-wrap`.
- Grids use `minmax(0, 1fr)` tracks; text blocks carry `min-w-0` and truncate rather than push the layout.
- Touch targets are at least 44px on touch screens (the `Button` sizes already handle this).

## Charts (`src/components/charts`)
- Palette: `--chart-1` to `--chart-6` in fixed order, `--chart-other` for the folded remainder; income is `--chart-in`, expenses `--chart-out`. Validated for colour-blind separation and contrast on the sheet.
- Thin bars with a rounded top and a square foot, hairline grid, a legend whenever there are two series, a hover and focus readout, and a table view of the same figures. Labels wear text colours, never the series colour.

## Copy
- Plain words, sentence case. Say what the thing is ("Add expense", "Record payment"), not what it feels like.
- Real figures only: a number, a trend or a name that the data does not hold is not shown.
