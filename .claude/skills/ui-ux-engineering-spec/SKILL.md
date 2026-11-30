---
name: ui-ux-craft-laws
description: Enforces high-craft UI color ratios, physics-grounded micro-interactions, and foundational UX laws to eliminate generic "AI-generated" interface aesthetics.
---

# UI & UX Craft Laws (`SKILL.md`)

This skill governs visual hierarchy, color distribution, motion choreography, and cognitive UX patterns. Apply these rules strictly when designing, building, or auditing user interfaces.

---

## 1. Color Architecture & Visual Hierarchy

Generic or "cheap" UIs often fail because multiple saturated colors compete at equal visual weights. Enforce strict proportional discipline and atmospheric cohesion.

### 1.1 The 60-30-10 Ratio Rule
* **60% Neutral Background:** Dominant canvas surface (`bg-background`). Must be low-contrast and unobtrusive.
* **30% Secondary Surface:** Structural containers such as cards, sidebars, and elevated panels (`bg-card` / `bg-muted`).
* **10% Accent Color:** Reserved exclusively for the single primary action or key focal point on the screen.
* **Anti-Pattern:** Never give three colors equal weight (e.g., 40% / 30% / 30%). If a third color exists, shrink its footprint to $\le 10\%$ or eliminate it entirely.

### 1.2 Accent Scarcity (Max 3 Rule)
* **Rule:** Place the primary accent color on **at most 3 elements per viewport**.
* **Why:** When 5–7+ icons, titles, progress bars, and buttons share the accent hue, nothing stands out and visual hierarchy collapses. Keep secondary controls neutral.

### 1.3 Tinted Neutrals (4% Hue Mixing)
* **Rule:** Never use pure mathematical grays (e.g., `#181818` or `#808080`). Mix approximately **4% of the primary accent hue** into all neutral background and surface grays (e.g., shifting `#181818` toward `#16201F` for a teal accent).
* **Why:** Creates intentional warm or cool surface harmony so components feel unified rather than pasted onto a flat canvas.

### 1.4 The Gaussian Blur Test
* **Verification Step:** Mentally (or via CSS `filter: blur(24px)`) blur the interface.
* **Pass Criteria:** You must see **three distinct flat tonal zones** (60 / 30 / 10).
* **Fail Criteria:** Scattered multicolored dots ("confetti") indicate excessive accent usage or competing badges.

---

## 2. Physics-Grounded Micro-Interactions

Motion must communicate spatial origin, physical weight, and state transitions—never arbitrary linear fades or abrupt pops.

| Component | Motion Pattern | Timing & Physics Parameters |
| :--- | :--- | :--- |
| **Bottom Sheets** | **Follow, then snap.** Track pointer velocity 1:1 during drag, then release into a spring curve. | Target snap height (e.g., `146px`) with a slight spring overshoot (`~7px`) while dimming the background layer. |
| **Tooltips** | **Grow from the arrow.** Scale from the anchor point rather than fading in place. | `scale: 0.5 -> 1.0`, `transform-origin` locked to the pointer arrow (`~667ms` spring/ease-out). |
| **Typing Indicators** | **Wave, don't blink.** Stagger vertical translation sequentially across dots before expanding into the message bubble. | 3 dots staggered by `100ms` (`1000ms` cycle); smooth container morph on message arrival. |
| **Toast Notifications** | **Slide in, stack up.** Incoming toasts push existing ones backward in Z-space. | Incoming slides up `64px`; existing toast scales down to `92%` (`0.92`) and recedes behind. |
| **File Dropzones** | **Lift, then land.** Provide tactile pickup, target illumination, and weighted drop confirmation. | Dragged item scales to `110%` (`1.10`); dropzone border glows on hover; item settles into zone at `55%` (`0.55`) scale (`~933ms`). |
| **Payment / Win States** | **Burst on the win.** Morph trigger button into confirmation state and emit gravity-bound particles. | Button morphs to checkmark; emit `18` confetti particles peaking at `460ms` before falling under simulated gravity (`1000ms` total). |

---

## 3. Core UX Laws in Action

### 3.1 Law of Closure (Carousel Affordance)
* **Rule:** Never size horizontal card carousels so cards fit the viewport edge at `100%` symmetry (`0px` overflow).
* **Implementation:** Allow **~32% (`~48px`) of the next card to peek** past the viewport edge. The human eye naturally completes clipped shapes, signaling horizontal scrollability without needing arrows or labels.

### 3.2 Figure-Ground Separation (Modal Focus)
* **Rule:** Always dim the underlying page when presenting a modal, dialog, or alert.
* **Implementation:** Apply a backdrop scrim (`~70%` opacity) that reduces background text contrast from high readability (e.g., `17.4:1`) down to **~2.5:1**. This eliminates visual competition and isolates the foreground decision.

### 3.3 Banner Blindness Prevention
* **Rule:** Do not style critical system alerts or actionable notices like bright promotional banners at the top of the screen.
* **Implementation:** Users automatically filter out high-chroma top boxes as ads (`0 looks`). Embed important warnings inline within the content feed using native card styling (`2+ looks`).

### 3.4 Parkinson's Law (Task Compression)
* **Rule:** Work expands to fill the time and friction available—minimize manual input steps.
* **Implementation:** Replace multi-field manual entry (e.g., typing street, city, and postcode = `~30 keystrokes`) with smart lookup/autofill patterns (e.g., postcode lookup = `~7 keystrokes`). Always pre-fill known data.

### 3.5 Law of Uniform Connectedness (Flow Stepper)
* **Rule:** Visually connect sequential steps with a continuous line.
* **Implementation:** Disconnected step badges read as separate, unrelated objects (`4 groups`). Joining them with a single connecting track unifies them into **1 coherent path** with a clear start, current state, and destination.

### 3.6 Choice Overload (Hick's / Jam Study Principle)
* **Rule:** Restrict initial options to prevent decision paralysis.
* **Implementation:** Presenting 24 options yields low conversion (`~3%`), whereas curating **6 high-value options upfront** dramatically increases commitment (`~30%`). Hide secondary variations behind progressive disclosure.

---

## 4. Pre-Ship UI/UX Audit Checklist

Before finalizing any UI implementation, verify every item below:

- [ ] **Color Split:** Does the screen adhere to **60% neutral / 30% surface / 10% accent**?
- [ ] **Accent Cap:** Are there **$\le 3$ elements** using the primary accent color?
- [ ] **Tinted Grays:** Do dark/light neutral surfaces include a **~4% tint** of the accent hue?
- [ ] **Blur Check:** Under a heavy blur, do colors resolve into 3 clean zones rather than scattered dots?
- [ ] **Spatial Motion:** Do overlays, tooltips, toasts, and sheets animate from their logical anchor/origin with natural spring physics?
- [ ] **Carousel Peek:** Do horizontal lists clip the next item at **~30% visibility**?
- [ ] **Modal Scrim:** Do dialogs dim background contrast to **~2.5:1**?
- [ ] **Inline Alerts:** Are critical warnings styled as native feed items rather than ad-like banners?
- [ ] **Input Reduction:** Are multi-field forms collapsed via lookup, autocomplete, or smart defaults?
- [ ] **Connected Flows:** Are multi-step indicators linked by a continuous visual line?
- [ ] **Curated Choices:** Are upfront grids/lists capped at **$\le 6$ primary options**?