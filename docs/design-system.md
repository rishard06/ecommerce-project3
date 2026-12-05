# Design System — Direction C Canonical (v1)

> Binding. Dark + lime is canonical whole-site.
> `app/globals.css` is law, this doc is the readable index.
> If they conflict, `globals.css` + `theme-tokens.test.tsx` win.

## 0. Art direction in one line

Dark botanical atelier — near-black green canvas, cream specimen paper, lime as only CTA, Fraunces italic emphasis.

Dark-first `:root` `#0c1311`, sage light fallback `#f5faf8` via OS preference only. No theme toggle.

## 1. Tokens — use only these, never raw hex in components

Source: `app/globals.css` `:root` + `.dark` + `:root:not(.dark)` + `@theme inline`.

### Canvas / surfaces
- `--background`: `#0c1311` dark / `#f5faf8` light
- `--foreground`: `#f1f7f3` dark / `#101a17` light
- `--panel`: `#121c18` dark / `#ffffff` light
- `--panel-2`: `#16221d` dark / `#eef4f1` light
- `--card -> var(--panel)`, `--popover #121c18 / #ffffff`, `--muted #16221d / #e9f0ed`, `--secondary #16221d / #e6efeb`
- `--line`: `rgba(255,255,255,0.09)` dark / `rgba(23,53,42,0.12)` light
- `--line-strong`: `rgba(255,255,255,0.16)` dark / `rgba(23,53,42,0.18)` light
- `--border -> var(--line)`, `--input -> var(--line-strong)`

Tailwind aliases: `bg-background text-foreground bg-card bg-panel bg-panel-2 border-border` etc. Never `bg-white text-black bg-black`.

### Ink scale
- `--ink-2 #c2d1c9` dark / `#34433d` light
- `--font-color-primary #f1f7f3 / #17231f`, `--font-color-secondary #c2d1c9 / #34433d`, `--font-color-tertiary #93a79d / #56655f`, `--font-color-quaternary #7e8d87 / #626f6a`
- `--muted-foreground #93a79d / #56655f`
- Aliases: `text-gray-primary/secondary/tertiary/quaternary`, `text-muted-foreground`, `text-ink-2`

### Brand / action — one accent only
- Lime ramp dark steps: `--primary-50 #16210f` through `--primary-700 #ccf381` (accent), `--primary-800 #d8fa9a`, `--primary-900 #e9ffc0`
- Lime ramp light steps: `--primary-50 #f2f8e7` through `--primary-700 #58731c`, `--primary-800 #47600f`, `--primary-900 #3a4f0a`
- `--accent-500 #ccf381`, `--accent-600 #beeb6b`, `--accent-700 #98c447`
- `--action #ccf381` both themes, `--action-hover #d8fa9a`, `--action-foreground #0c1311 dark / #101a17 light`
- `--accent-text #ccf381 dark / #58731c light`, `--accent rgba(204,243,129,0.12/0.18)`, `--accent-foreground #ccf381 / #58731c`
- `--ring #ccf381 dark / #58731c light`
- `--destructive #ff6b6b / #d64545`

Rule: lime CTA fill = primary button only. Secondary/ghost = neutral. One display `em`, active chip, prices may use `accent-text`. No second hue (no blue/yellow/slate/zinc/indigo/violet/purple — enforced by `theme-consistency.test.ts`).

### Specimen paper — controlled lightness
- `--specimen #f7f2e8` both themes. For media plates, field notes, `ticker-specimen`.
- Use this instead of flipping a page light.

### Backdrop / mesh
- `--scrim rgba(4,10,8,0.6)`, `--scrim-strong rgba(4,10,8,0.72)` (dialogs, 70% modal focus)
- `--mesh-deep #12402f`, `--mesh-mid #2f6b52`, `--mesh-lime #ccf381`, `--hero-glow #1b3a2c`
- `--surface-light rgba(255,255,255,0.06)`, `--surface-dark rgba(0,0,0,0.24)`

### Shape / elevation / motion
- `--radius 1rem`, `--radius-panel 1.5rem`, `--radius-control 999px`
- `--elevation-soft/panel/lift/hover/glass/glow` -> `--shadow-soft/panel/lift/hover/glass/glow`
- `--ease-out-quart cubic(0.25,1,0.5,1)`, `--ease-spring cubic(0.22,1.2,0.36,1)`
- Hover lift `translateY(-3px)`, media `scale 1.035`, `160-300ms`. Press `scale(0.975)`.

### Sizing
- `--announcement-h 2.25rem`, `--nav-h 3.5rem (3.75rem md)`, `--atelier-head-h 4.5rem (4rem <=680px)`

### Type faces
- `--font-sans Geist`, `--font-mono Geist Mono`, `--font-display Fraunces, Georgia, serif`

## 2. Type rules

- `font-display` only for `.display`, `.wordmark`, `.masthead-outline`, `.ticker-track`. All UI body = Geist.
- `.display: clamp(3.5rem,8.4vw,8.1rem)/0.88/-0.05em`, `em` = lime italic, balanced.
- `.masthead-outline`: lime stroke `clamp(1px,0.11vw,1.75px)`, transparent fill. Fallback solid lime where `text-stroke` unsupported. Forced-colors: `CanvasText`.
- Meta caps: `10px / 0.2em / uppercase / 600-650`, `accent-text` or specimen ink on cream. Cream micro-caps use darker specimen ink, never 55% black.

## 3. Layout shell

- `.shell: min(1240px, 100%-48px)` centered, `scrollbar-gutter: stable`, `overflow-x: clip` at root.
- `.hero 100dvh` + radial wash `hero-glow -> background 58%`. `.hero-compact` content-height for interiors (products).
- `.bento: 4col / 196px rows / 13px gap` -> `2col <=980px` -> `1col <=540px`. No `grid-auto-flow: dense` on interactive cards (tab order = DOM order). `.bento-card container-type: inline-size`.
- `.media-slot 4/3`, reserve space to avoid CLS.
- `.rail-fade 48px` trailing fade for filter rails. `.catalogue-sort ul` nowrap + scroll mobile, wrap from `md`.
- Sticky filter offset uses `--atelier-head-h`, never `--nav-h` (old NavBar only).

## 4. Components

- `glass-component` for floating panels, `glass-control` for bars. Translucency only for hierarchy, never body copy. Opaque fallback when `backdrop-filter` unsupported.
- `ticker` 13px block padding, hairline rules, `translateX(-50%) 55s linear` only in `prefers-reduced-motion: no-preference`. `ticker-specimen` cream variant for mastheads.
- `catalogue-card`: Framer owns lift, CSS owns `scale` media zoom only — never both `transform` on same node. Reduced-motion: `transition none, transform none, scale 1 !important`.
- `catalogue-qv` native `<dialog>`: `1.25rem` radius, `line-strong` border, `scrim-strong` + `blur(8px)` backdrop.
- Buttons: primary = lime fill + ink label + glow `--elevation-glow` on hover. 44px minimum targets. Focus: `2px ring` for controls, `1px border` for text fields.
- `wordmark: clamp(4.5rem,15vw,11.25rem)/0.78/-0.05em`, transparent fill, hairline stroke, lime full stop.

## 5. Color discipline (60-30-10)

- 60% `background`, 30% `panel/card/muted`, 10% `action`.
- Accent on max 3 elements per viewport.
- Neutrals tinted ~4% lime hue. No pure `#808080` / `#181818`.
- Blur test: heavy blur must resolve to 3 flat zones, not confetti.

## 6. Theme contract

- `:root` dark-first, `.dark` pins dark, `:root:not(.dark)` + `@media (prefers-color-scheme: light)` fallback, `@supports (color: light-dark())` upgrade.
- `color-scheme: light dark` on `:root`, `accent-color: var(--action)`, viewport `colorScheme: "light dark"` in `app/layout.tsx`.
- No theme switcher. Test dark default + light fallback.

## 7. A11y / motion

- One `h1`, landmarks, skip-link to `#content`, single live region (`dialogStatus`), `aria-pressed` on filter/view toggles.
- 44px targets, visible rings, Lucide only, no emoji.
- Motion: opt-in inside `no-preference` only, `transform/opacity` only. Ticker has Pause/Play. Decorative mesh/art `aria-hidden`.
- AA contrast both themes. Color never sole signal. Cream note ink = specimen ink.
- Forced-colors: `CanvasText` borders, kill mesh/grain/gradients, `masthead-outline` -> `CanvasText`.

## 8. Enforcement for agents

- No hex / `bg-white` / `text-black` / second-accent utilities in `app/**/page.tsx`, `components/`, `features/*/components/`. Tokens only.
- New token? Add to `:root` + `.dark` + light block + `@theme inline` + update `app/__tests__/theme-tokens.test.tsx`.
- Exception (data, not chrome): `app/(shop)/products/[id]/page.tsx` decorative swatches `Silver #cbd5e1 / Space Gray #1e293b` are product data. Allowed, do not generalize.
- Snapshots: `*.snapshot.test.tsx` deliberate `-u` only, diff = layout/chrome only.
- Guards: `theme-tokens.test.tsx` (contract) + `theme-consistency.test.ts` (sweep for white materials / second accent).

## 9. Migration note

Direction C is canonical everywhere. Atelier listing chrome and shop detail chrome converge on these tokens on touch. Do not fork a second palette. `var(--nav-h)` belongs to old `NavBar`; atelier sticky uses `--atelier-head-h`.

## 10. Pre-ship UI audit (from ui-ux-craft-laws)

- [ ] 60% neutral / 30% surface / 10% accent
- [ ] Accent on <=3 elements
- [ ] Neutrals tinted ~4% accent hue
- [ ] Blur = 3 clean zones
- [ ] Overlays/tooltips/toasts animate from anchor with spring
- [ ] Horizontal lists peek next card ~30%
- [ ] Dialogs dim to ~70% scrim (~2.5:1 background)
- [ ] Critical warnings inline, not top banners
- [ ] Multi-field forms collapsed via lookup/autofill/defaults
- [ ] Step flows linked by continuous line
- [ ] Grids capped at <=6 primary options upfront
