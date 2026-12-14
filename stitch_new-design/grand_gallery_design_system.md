---
name: "Grand Gallery — Lisboa"
description: "Editorial dark-mode design system for Grand Gallery, an exclusive themed nightlife and promoter/guest experience in Lisbon."
---

## Overview

Grand Gallery is an invitation-only, themed chapter event series in Lisbon ("A sala é o cenário. Tu és o espetáculo."). The interface pairs nocturnal obsidian surfaces with warm champagne-cream serif typography, brushed gold accents, and deep crimson-burgundy calls to action. The tone is theatrical, intimate, and composed—never noisy or generic.

- **Polarity:** Dark-mode only, grounded in warm obsidian (`#12100C`) rather than pure `#000000` to avoid halation on cream serif display type.
- **Hierarchy:** High-contrast editorial headlines (`Playfair Display`) paired with clean geometric sans (`Raleway`) for UI copy and `Source Code Pro` for personal codes and referral links.

## Colors

The palette preserves Grand Gallery's signature obsidian, champagne-cream, brushed-gold, and crimson-burgundy tokens, tuned for WCAG AA contrast across dark surfaces.

- **Crimson (`crimson`):** Primary action color for high-intent CTAs ("Entrar na Lista", "Entrar", "Copiar").
- **Cream (`cream`) & Gold (`gold`):** Editorial display ink and uppercase eyebrow accents.
- **Surfaces:** Tiered warm espresso-obsidian containers (`surface` -> `surface-low` -> `surface-card` -> `surface-high`) separated by subtle warm hairline borders (`outline-subtle`).

```yaml
colors:
  surface: "#12100C"
  on-surface: "#EFE8DC"
  surface-low: "#17140F"
  on-surface-low: "#EFE8DC"
  surface-card: "#1E1A14"
  on-surface-card: "#EFE8DC"
  surface-high: "#28221A"
  on-surface-high: "#F5ECD7"
  surface-pill: "#332B1E"
  on-surface-pill: "#F5ECD7"
  crimson: "#8B1E32"
  on-crimson: "#FFFFFF"
  crimson-soft: "#2C1217"
  on-crimson-soft: "#FF9DA5"
  cream: "#F2E5C6"
  on-cream: "#17140F"
  gold: "#C5A467"
  on-gold: "#17140F"
  muted: "#9A9080"
  outline: "#5A5042"
  outline-subtle: "#2E2820"
  success: "#5A9E84"
  on-success: "#002117"
  error: "#EA6675"
  on-error: "#40000E"
```

## Typography

**Playfair Display** anchors the editorial voice for display headlines, section titles, and the `GRAND GALLERY` wordmark. **Raleway** handles body copy, controls, and uppercase tracked eyebrows. **Source Code Pro** formats personal guest codes, promoter codes, and referral URLs with crisp alignment.

```yaml
typography:
  display-lg:
    fontFamily: "Playfair Display"
    fontSize: 44px
    fontWeight: 700
    lineHeight: 48px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Playfair Display"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 36px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Playfair Display"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 38px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Playfair Display"
    fontSize: 24px
    fontWeight: 700
    lineHeight: 30px
    letterSpacing: -0.2px
  title-md:
    fontFamily: "Raleway"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0px
  body-md:
    fontFamily: "Raleway"
    fontSize: 15px
    fontWeight: 400
    lineHeight: 22px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Raleway"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 19px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Raleway"
    fontSize: 13px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 1.4px
  label-sm:
    fontFamily: "Raleway"
    fontSize: 11px
    fontWeight: 600
    lineHeight: 14px
    letterSpacing: 1.6px
  mono-md:
    fontFamily: "Source Code Pro"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 1.2px
```

## Layout & Spacing

Mobile-first single-column layout (`390px` viewport) with generous `20px` horizontal page gutters and `32px–40px` vertical section rhythm. Sticky headers and bottom action docks reserve explicit bottom/top padding on `<main>` so content never hides behind floating controls.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 20px
  section: 32px
  page-margin: 20px
```

## Elevation & Depth

Depth is conveyed through tonal surface stepping (`surface` -> `surface-card` -> `surface-high`) paired with subtle `1px` warm borders (`outline-subtle`) rather than heavy drop shadows. Interactive pills and floating docks use a soft ambient shadow and a crisp top highlight edge.

## Shapes

Cards and form fields use composed `12px–16px` radii; primary rectangular CTAs use `8px` for an editorial, architectural feel; pill switchers and filter chips use `9999px` (`full`).

```yaml
rounded:
  sm: 6px
  DEFAULT: 8px
  md: 12px
  lg: 16px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Transitions are deliberate and smooth: `150ms` for state changes and `280ms` spring-like easing for the `Promotor / Cliente` sliding pill switcher and tab indicators.

```yaml
motion:
  state-change:
    duration: 150ms
    delay: 0ms
    timingFunction: ease-out
  pill-slide:
    duration: 280ms
    delay: 0ms
    timingFunction: cubic-bezier(0.22, 1, 0.36, 1)
```

## Voice & Content Strategy

- **Language:** European Portuguese (`pt-PT`) across all UI copy, matching the existing Grand Gallery product ("Entrar na lista", "O teu lugar, Ines.", "Olá, Ines.").
- **Tone:** Intimate, poetic, direct ("A sala é o cenário. Tu és o espetáculo.").
- **CTAs:** Uppercase tracked labels (`label-lg`) for primary actions (`ENTRAR NA LISTA`, `DESCOBRIR OS CAPÍTULOS`, `COPIAR`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Tabs** → `@components/tabs.html` — `tabs-horizontal`, `tabs-with-icon`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
