# MediKiosk — Design System

This file is the single source of truth for visual design across MediKiosk. Every prompt used to generate or modify a component, page, or screen must reference this file. If a design decision isn't covered here, flag it before improvising — don't introduce a new color, font, or pattern ad hoc.

---

## 1. Who This Is For (design context)

MediKiosk is a **hospital OPD kiosk** used by:
- First-time, elderly, low-literacy, and rural patients — often anxious, in a hurry, possibly in pain
- Physicians reviewing AI-generated summaries in seconds between patients
- Used standing at a kiosk or seated with a tablet, in a busy, sometimes noisy OPD waiting area

**This changes everything about the design.** This is not a SaaS dashboard and not a consumer app. It must read as **calm, clinical, trustworthy, and unmistakably simple** — closer to airport self-check-in or ATM signage than to a startup landing page. Every design decision should be tested against: *"Can a 65-year-old, first-time smartphone user, in mild distress, understand this in 3 seconds?"*

---

## 2. Color System

### Core Palette

| Token | Hex | Usage |
|---|---|---|
| `--color-base` | `#F7F9F8` | Primary background — soft clinical white, not stark white (reduces glare on kiosk screens) |
| `--color-surface` | `#FFFFFF` | Cards, panels, input fields |
| `--color-primary` | `#0F6E5C` | Primary actions, active states, selected options — a deep, calm teal-green (medical trust color, distinct from generic SaaS blue) |
| `--color-primary-dark` | `#0A4E41` | Primary hover/pressed states, headers |
| `--color-ink` | `#1C2624` | Primary text — near-black with a warm undertone, not pure `#000` or `#111` |
| `--color-ink-muted` | `#5B6764` | Secondary text, helper text, timestamps |
| `--color-border` | `#DCE3E0` | Dividers, input borders, card outlines |
| `--color-alert` | `#B3401F` | Red-flag emergency alerts, destructive actions ONLY — a muted brick-red, never the harsh pure-red of a warning sticker |
| `--color-alert-bg` | `#FBEAE4` | Background wash for emergency banners |
| `--color-caution` | `#A5720F` | Abnormal lab values, non-emergency warnings — warm amber, distinct from `--color-alert` |
| `--color-success` | `#1E7A4C` | Confirmations, completed states |
| `--color-accent` | `#D9A441` | Sparing use only — active voice-input indicator, one highlight per screen maximum |

### Why This Palette (not the generic default)
- **No terracotta/warm-clay AI-cliché accent.** No cream-background-plus-serif-headline look.
- **No pure black, no pure white.** Both are replaced with warm-neutral near-tones for reduced eye strain under kiosk fluorescent lighting.
- Teal-green as primary is deliberate: it reads as **clinical without being cold**, distinct from the blue used by nearly every health-tech competitor, and has strong cultural association with care/hospital environments in India without leaning on a cliché red-cross red.
- Alert and caution colors are **desaturated**, not fire-engine red / traffic-light yellow — panic-inducing colors are inappropriate for patients who may already be anxious.

### Contrast Rules (non-negotiable — accessibility floor)
- Body text on background: minimum **WCAG AAA** (7:1) — this population skews elderly/low-vision
- All interactive elements: minimum 4.5:1 against their background, verified in code review, not eyeballed
- Never use color as the only differentiator (e.g., abnormal lab values get an icon + color + text label, not color alone)

### Dark Mode
Not applicable — kiosk is always used in bright indoor lighting. Do not implement dark mode.

---

## 3. Typography

**Font family:** [Inter](https://fonts.google.com/specimen/Inter) for all UI text (Latin script), paired with **Noto Sans** for Devanagari/Gujarati/regional scripts (multilingual UI requirement) — Noto Sans is chosen specifically because it renders Hindi/Gujarati/regional glyphs cleanly at large kiosk sizes without the visual awkwardness of a font not designed for those scripts. Do not use a display/serif face — this is a functional clinical tool, not an editorial site.

### Type Scale (kiosk-first — larger baseline than typical web)

| Token | Size | Weight | Usage |
|---|---|---|---|
| `--text-display` | 40px / 2.5rem | 600 | Kiosk welcome screen headline only |
| `--text-h1` | 32px / 2rem | 600 | Page titles |
| `--text-h2` | 24px / 1.5rem | 600 | Section headers, question prompts |
| `--text-body-lg` | 20px / 1.25rem | 400 | **Default body text** — larger than typical web default (16px) because this is a touch kiosk viewed at arm's length, often by users with reduced vision |
| `--text-body` | 18px / 1.125rem | 400 | Secondary body text, form labels |
| `--text-caption` | 15px / 0.9375rem | 400 | Timestamps, metadata — never smaller than this anywhere in the product |

- Line height: 1.5 for body text, 1.3 for headings
- Line length: max ~65 characters for any paragraph of instructional text
- No all-caps labels anywhere (reads as shouting, and is harder to parse for low-literacy users)
- No letter-spacing tricks on headings — set type plainly and clearly

---

## 4. Layout Principles

- **Center-aligned, single-column flow for all patient-facing kiosk screens.** No multi-column dashboards for patients — one decision/one question per screen at a time.
- **Physician dashboard is the one exception**: information-dense, left-aligned, multi-column layout is appropriate there (different user, different context — a doctor scanning a summary in seconds needs density, a patient at a kiosk needs focus).
- Generous whitespace on patient-facing screens — never crowd a screen with more than one primary action.
- Touch targets: minimum 56px height for any tappable element (buttons, list items) — this is a touchscreen kiosk, not a mouse-driven interface. No target should ever be smaller than 44px in any dimension.
- Consistent 8px spacing grid (`4, 8, 16, 24, 32, 48, 64px` steps) — do not use arbitrary spacing values.
- Border radius: `8px` for buttons/inputs, `12px` for cards. Use these two values consistently — do not apply one border-radius value to every element regardless of hierarchy (a documented AI-design tell).
- Avoid decorative shadows. If a shadow is used to lift a card, use exactly one shadow token (`0 1px 3px rgba(28, 38, 36, 0.08)`) everywhere — never a different soft-grey shadow per component.

### ASCII Layout Reference — Patient Kiosk Flow
```
┌─────────────────────────────┐
│      [Language selector]     │  <- top-right, always visible, always first decision
│                              │
│         [Icon/Illustration]  │  <- large, friendly, contextual (not stock/generic)
│                              │
│      Question or Prompt      │  <- text-h2, center-aligned
│                              │
│   ┌────────┐  ┌────────┐    │
│   │ Option A│  │ Option B│    │  <- large touch targets, min 56px height
│   └────────┘  └────────┘    │
│                              │
│         [🎤 Speak instead]   │  <- always available as alternate input
└─────────────────────────────┘
```

### ASCII Layout Reference — Physician Dashboard
```
┌───────────────┬─────────────────────────────┐
│ Patient list   │  Chief Complaint             │
│ (left rail)    │  HPI                         │
│                │  Past History                │
│ [search/filter]│  Drug & Allergy              │
│                │  Family / Personal           │
│                │  Review of Systems           │
│                │  Prior Investigations        │
│                │  [Edit] [Confirm]            │
└───────────────┴─────────────────────────────┘
```

---

## 5. Component Rules

### Buttons
- **Primary** (`--color-primary` fill, white text): one per screen maximum — the single next action
- **Secondary** (outline, `--color-primary` text/border): alternate actions ("Go back", "Skip")
- **Destructive** (`--color-alert` outline, only on confirm-delete type actions): rare, always requires a confirmation step
- Button text: active voice, states the outcome — "Start consultation," not "Submit," "Continue," not "Next"
- Never disable a button silently — if a button is disabled, show why (helper text beneath it)

### Cards (document previews, timeline entries, visit history)
- One consistent card style: `--color-surface` background, `--color-border` 1px outline, `12px` radius, single shadow token
- Do not vary border-radius or shadow per card type — consistency matters more than novelty here

### Forms / Inputs
- Label always visible above the field (never placeholder-as-label — placeholder text disappears on focus and is inaccessible)
- Error state: red-brick border (`--color-alert`) + icon + plain-language message below the field, in the interface's voice ("Enter a 14-digit ABHA number" not "Invalid input")
- Every input has a minimum touch-friendly height of 56px

### Red-Flag / Emergency Alerts
- Full-width banner, `--color-alert-bg` background, `--color-alert` text/icon, appears at the top of the screen, cannot be dismissed without staff acknowledgment
- Never use a modal/popup for this — modals can be missed or accidentally dismissed; a persistent banner cannot

### Voice Input Indicator
- A single, calm pulsing waveform or dot (see Animation section) — never a flashing/strobing effect
- Clear text state alongside it always: "Listening…" / "Got it" / "Didn't catch that, try again" — never rely on the animation alone to convey state

### Multilingual / Icon-Driven UI
- Every icon paired with a text label underneath (icon-only navigation excluded — this population cannot be assumed to understand icon-only affordances)
- Language selector always visible, always the first interaction on any new session

---

## 6. Animation & Motion Guidelines

**Core principle: motion answers an action, it doesn't perform for its own sake.** This is a clinical tool for an anxious, often elderly user — motion should reduce uncertainty ("yes, that registered"), never add visual noise, never be used as decoration.

### Do
- **State-confirming motion**: a question card slides out and the next slides in when the patient answers (200–300ms ease-out) — confirms progress
- **Voice-listening pulse**: a soft, slow (1.5–2s cycle) opacity/scale pulse on the mic icon while actively listening — calm, not attention-grabbing
- **Success confirmation**: a single checkmark draw-in animation (~400ms) when a step completes (document uploaded, consent granted, summary confirmed) — one clear moment of positive feedback
- **Red-flag alert entrance**: banner slides down from top once (300ms), then stays static — draws attention once, doesn't repeat/flash
- **Loading states**: a simple, calm skeleton-loader or single spinner — never a playful/bouncy loader (inappropriate tone for a clinical context)
- **Page transitions**: consistent, single fade+slight-slide (250ms) between kiosk steps — the *same* transition every time, so the pattern becomes predictable and reassuring, not novel each time

### Don't
- No fade-and-slide-up entrance animations stacked on every section of a page — reserve motion for exactly one moment per screen
- No hover-triggered micro-animations on every card (this is a touch kiosk — hover states are mostly irrelevant; touch feedback should be an immediate, simple press/scale-down of ~2% on tap, not a hover effect)
- No bouncy/elastic easing anywhere — use `ease-out` or `ease-in-out` only; bounce reads as playful/unserious in a clinical context
- No auto-playing looping animations on idle screens (distracting, drains kiosk hardware, and can be genuinely disorienting for elderly users)
- No parallax, no scroll-triggered reveals — patient-facing screens are single-focus, not scrolling narrative pages
- Always respect `prefers-reduced-motion` — when set, replace all transition/slide animations with instant state changes (opacity fade only, no movement)

### Motion Values (use these tokens, don't invent new ones)
```css
--motion-fast: 150ms ease-out;      /* button press, small state toggle */
--motion-standard: 250ms ease-out;   /* card/page transitions */
--motion-pulse: 1800ms ease-in-out infinite;  /* voice-listening indicator only */
--motion-alert-entrance: 300ms ease-out;      /* red-flag banner, one-time only */
```

---

## 7. Accessibility Checklist (apply to every component before considering it done)

- [ ] Color contrast meets AAA (7:1) for body text, AA (4.5:1) minimum for large text/UI elements
- [ ] Every icon has a visible text label
- [ ] Every interactive element has a visible keyboard focus ring (even though this is primarily touch, physician dashboard may be used with keyboard/mouse)
- [ ] Every touch target is minimum 56px (patient-facing) or 44px (physician dashboard)
- [ ] Every form input has a persistent visible label, not placeholder-only
- [ ] Every animation respects `prefers-reduced-motion`
- [ ] Every error/empty state has plain-language guidance on what to do next, not just a status message
- [ ] Text scales without breaking layout if the OS/browser font size is increased

---

## 8. What NOT to Do (explicit anti-patterns for this project)

- Do not use a warm-cream background with terracotta/clay accent — this is the most common AI-generated design cliché and clashes with the clinical tone this product needs
- Do not use tracked-out ALL-CAPS eyebrow labels above headings
- Do not use middle-dot-joined meta strings ("Patient · 42 · Male")
- Do not give every card the identical generic SaaS treatment (same radius, same shadow, same padding) without regard for hierarchy — hierarchy here has real clinical stakes (an emergency alert must never look like a routine card)
- Do not add a decorative gradient wash anywhere — flat, calm surfaces only
- Do not use a monospace font for any label or data point — this is not a developer tool
- Do not append arrows ("→") to button or link text as a stylistic tic

---

*Reference this file in every design-related prompt. If a new pattern is needed that isn't covered here, propose the addition to this file first — don't improvise silently.*
