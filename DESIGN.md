---
name: Cinema
description: Camera tape on a black road case; four set apps labelled in shoot order.
colors:
  case: "#0d0d0e"
  case-glow: "#1b1a19"
  ink: "#f1eee7"
  mute: "#a7a29a"
  rule: "#2c2b2a"
  tape-white: "#efebe2"
  tape-yellow: "#f2c230"
  tape-red: "#e8513a"
  tape-blue: "#5aa6e8"
  tape-green: "#7ccf6a"
  tape-ink: "#141210"
typography:
  display:
    fontFamily: "BC, 'Arial Narrow', sans-serif"
    fontSize: "clamp(68px, 15vw, 150px)"
    fontWeight: 700
    lineHeight: 0.86
    letterSpacing: "0.01em"
  headline:
    fontFamily: "BC, 'Arial Narrow', sans-serif"
    fontSize: "clamp(34px, 5.4vw, 56px)"
    fontWeight: 700
    lineHeight: 0.92
    letterSpacing: "0.01em"
  title:
    fontFamily: "BC, 'Arial Narrow', sans-serif"
    fontSize: "clamp(30px, 3.6vw, 40px)"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "0.01em"
  body:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif"
    fontSize: "17px"
    fontWeight: 400
    lineHeight: 1.5
  lead:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif"
    fontSize: "clamp(18px, 2.4vw, 22px)"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "BC, 'Arial Narrow', sans-serif"
    fontSize: "20px"
    fontWeight: 600
    lineHeight: 1
  roll-number:
    fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace"
    fontSize: "15px"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "0.04em"
rounded:
  none: "0px"
  icon: "16px"
spacing:
  strip-gap: "clamp(12px, 1.8vw, 18px)"
  strip-pad-y: "clamp(14px, 2.2vw, 20px)"
  strip-pad-x: "clamp(22px, 3.4vw, 40px)"
  page-x: "max(18px, env(safe-area-inset-left))"
  section: "clamp(48px, 8vw, 96px)"
components:
  tape-strip:
    backgroundColor: "{colors.tape-white}"
    textColor: "{colors.tape-ink}"
    typography: "{typography.headline}"
    rounded: "{rounded.none}"
    padding: "clamp(14px, 2.2vw, 20px) clamp(22px, 3.4vw, 40px)"
  title-tape:
    backgroundColor: "{colors.tape-white}"
    textColor: "{colors.tape-ink}"
    typography: "{typography.display}"
    padding: "clamp(4px, .8vw, 8px) clamp(22px, 4vw, 40px) clamp(12px, 2vw, 20px)"
  chain-chip:
    backgroundColor: "{colors.tape-yellow}"
    textColor: "{colors.tape-ink}"
    typography: "{typography.label}"
    padding: "7px 14px 5px"
  chain-chip-destination:
    backgroundColor: "{colors.case}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    padding: "6px 12px 4px"
  app-back-button:
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    padding: "2px 6px"
---

# Design System: Cinema

## Overview

**Creative North Star: "Tape on the Road Case"**

The hub is a strip of camera tape on a black road case. Every app is a hand-written tape label in its own colour, laid down in the order of the shoot (A001 Breakdown & Stripboard, A002 Call Sheet, A003 Script Supervisor, A004 Marker), and the whole label is the button. The page reads like gear prepped for a shoot day, not like a product site: a wide white "CINEMA" label across the case, one plain line under it, then the four strips stacked full width, then a short account of how the apps hand data to each other and to DaVinci Resolve.

Density is low and the hierarchy is blunt. Rank comes from weight, case and reversal (dark ink on bright tape against off-white on black), with few sizes. The material does the decorating: matte black with faint grain, paper tape with irregular torn ends and a slight tilt, a soft drop under each strip where it sits on the case. Nothing floats, glows or glasses over.

The world is set on the hub page only. The four apps keep their own older dark UIs; the shared pieces across all five surfaces are the BC condensed face and the "← CINEMA" back control on each app's home screen.

**Key Characteristics:**
- Matte black case ground with a fixed grain overlay and a faint top-lit radial.
- Paper tape in a fixed spot set (white, yellow, red, blue, green), each strip rotated under a degree, torn left and right ends.
- BC condensed caps for every label; system sans for sentences; monospace only for roll numbers.
- Roll numbers A001 onward carry shoot order.
- The tape strip is the primary action; it lifts and straightens when touched.

## Colors

Two families: the case (near-black, off-white ink, a muted grey for secondary prose) and the tape (five saturated spot colours carrying near-black ink).

### Primary
- **Gaffer Red** (#e8513a): Marker's tape and the brand's app-icon red (PRODUCT.md: radial #e8513a → #15110f). On tape only, never as a text colour on the case.

### Secondary
- **Slate Yellow** (#f2c230): Call Sheet's tape; also the text-selection background and the global focus outline (3px, 4px offset), because it reads in bad light.
- **Monitor Blue** (#5aa6e8): Script Supervisor's tape.
- **Camera-Tape White** (#efebe2): Breakdown & Stripboard's tape and the "CINEMA" title label. Warm paper, not screen white.

### Tertiary
- **Grip Green** (#7ccf6a): declared in the spot set and reserved for the next app in the chain; not assigned on the hub today.

### Neutral
- **Road Case Black** (#0d0d0e): page ground, `theme-color`, `html` background.
- **Case Highlight** (#1b1a19): the top of the radial (`120% 70% at 50% 0%`) that lights the case from above.
- **Chalk Ink** (#f1eee7): text on the case: headings, bold facts, credit line.
- **Worn Grey** (#a7a29a): secondary prose on the case (flow paragraphs, facts, footer link, chain separators).
- **Seam Grey** (#2c2b2a): hairline rules (`1px` section divider), the DaVinci Resolve outline chip, footer link underline.
- **Marker Ink** (#141210): all text on tape.

### Named Rules
**The Spot Set Rule.** Tape colours come only from the five spot tokens, one per app, assigned in shoot order and kept the same everywhere that app appears (strip, data-chain chip, OG image). Never tint, gradient or mix them.

**The Ink Reversal Rule.** Tape carries Marker Ink; the case carries Chalk Ink or Worn Grey. Coloured text on the black case is not used.

## Typography

**Display Font:** BC (bundled `assets/bc-700.woff2`, `bc-600.woff2`; fallback "Arial Narrow", sans-serif)
**Body Font:** system sans (-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial)
**Label/Mono Font:** ui-monospace, SFMono-Regular, Menlo (roll numbers only)

**Character:** BC is the marker pen on the tape: condensed, uppercase, tight leading. The system sans is the crew's own phone talking, plain and quick to read.

### Hierarchy
- **Display** (BC 700, clamp(68px, 15vw, 150px), 0.86, uppercase): the "CINEMA" title label only.
- **Headline** (BC 700, clamp(34px, 5.4vw, 56px), 0.92, uppercase): app names on the strips.
- **Title** (BC 700, clamp(30px, 3.6vw, 40px), 1, uppercase): section heads on the case ("Si passano i dati").
- **Body** (system 400, 17px, 1.5): prose; max 52ch on the case, 58ch for a strip's job line (clamp(15px, 1.7vw, 17px), 1.35; 14.5px under 560px).
- **Lead** (system 400, clamp(18px, 2.4vw, 22px), 40ch): the single line under the title; one phrase in 600.
- **Label** (BC 600, 20px, 1, uppercase): data-chain chips. The footer credit uses BC 700 18px with 0.04em tracking.
- **Roll number** (mono 700, 15px, 0.04em, 72% opacity): set vertically (`writing-mode: vertical-rl`, rotated 180deg) at the strip's left edge; horizontal at 12px under 560px.

### Named Rules
**The Marker Pen Rule.** Anything written on tape or naming a thing is BC uppercase. Sentences are never BC; labels are never sentence case.

## Layout

A single column, `max-width: 1080px`, centred, with side padding `max(18px, env(safe-area-inset-left))` and top padding clamp(28px, 6vw, 72px). The title label sits slightly left (`margin-left: -4px`), the lead under it, then the roll: an ordered list of full-width strips with gap clamp(12px, 1.8vw, 18px). Each strip is a four-column grid (roll number, icon, name + job, arrow). Under 560px it becomes three columns, the roll number moves above the name, and the icon and arrow span both rows; the first strip stays above the fold on a phone.

Below the roll, after clamp(48px, 8vw, 96px), a hairline rule opens a two-up `auto-fit, minmax(min(100%, 300px), 1fr)` section (data chain; on-device facts). The footer repeats the 1080px column with the credit left and the GitHub link right, padded for the bottom safe area.

## Elevation & Depth

Depth is physical, not interface: a strip is paper lying on the case. Each tape casts one soft drop shadow and gains a faint top highlight and bottom darkening from a gradient overlay; the case itself is flat. Lifting is the only elevation change, and it happens only on hover or focus.

### Shadow Vocabulary
- **Tape at rest** (`box-shadow: 0 10px 24px -14px #000`): every tape label.
- **Tape lifted** (`box-shadow: 0 18px 30px -16px #000`): strip on hover/focus, with `translateY(-2px)`.
- **Paper sheen** (`background: linear-gradient(180deg, #ffffff1f, #0000 40%, #00000014)` on `::after`): every tape label.

### Named Rules
**The Paper Not Plastic Rule.** Depth comes from soft, low shadows under tape and the grain texture. No glows, no blur panels, no coloured shadows.

## Shapes

Tape has no corners: its long edges are straight and its ends are torn. The torn ends are SVG masks (`--l0..--l4`, `--r0..--r4`), ten irregular edge paths, 10px wide on strips and 6px on chips, each strip taking its own pair so no two tapes tear alike. Strips tilt: the title at -1.6deg, odd strips at -0.7deg, even at 0.6deg. The only rounded shape is the app icon (16px radius), which belongs to the apps, not the tape.

## Components

### Tape Strip (signature; primary action)
Each app is one strip, the whole strip a link.
- **Shape:** torn-end mask, no radius, rotated per the Shapes section.
- **Fill:** grain over the app's spot colour; Marker Ink text; paper sheen overlay.
- **Content:** roll number (A00n), app icon (clamp(52px, 7vw, 68px)), name in Headline, one-line job, a 3px-stroke SVG arrow.
- **Hover / Focus:** straightens to 0deg, lifts 2px, deeper shadow (0.35s `cubic-bezier(.16,1,.3,1)`). Keyboard focus also underlines the name (3px, 6px offset).
- **Load:** strips are laid one after another (`translateX(-14px)` plus extra tilt, 0.6s, 70ms stagger) and are visible by default; reduced motion removes the animation and the hover movement.

### Title Tape
The "CINEMA" label: a white tape strip in Display, rotated -1.6deg. Not interactive.

### Data-Chain Chip
Small tape (6px torn ends) in the app's spot colour carrying the app's short name in Label type, joined by 2px-stroke SVG arrows or a plus. The destination, DaVinci Resolve, is not tape: a transparent chip with a 1.5px Seam Grey outline and Chalk Ink text, because it is outside the set.

### Fact List
Four rows of a 22px stroked SVG icon (2px stroke, round caps) beside a sentence in Worn Grey with its lead-in in Chalk Ink 600.

### App Back Button (shared across the apps)
On each app's home screen, a 24px SVG chevron (`M15 5l-7 7 7 7`, 2.4 stroke) and the word CINEMA in BC caps, linking to `../`. Each app styles the surrounding bar in its own older theme.

## Do's and Don'ts

### Do:
- **Do** give every new app one spot colour (Grip Green is next) and the next roll number (A005), and use that colour wherever the app appears.
- **Do** make the whole tape strip the link; keep it full width and stacked in shoot order.
- **Do** keep Marker Ink on tape and Chalk Ink or Worn Grey on the case.
- **Do** write names and labels in BC uppercase, and sentences in the system sans.
- **Do** keep the yellow focus outline (3px, 4px offset) and the reduced-motion fallback.
- **Do** draw icons and arrows as inline stroked SVG.

### Don't:
- **Don't** build a centred hero over a grid of equal app cards; the hub is a stacked roll of tape.
- **Don't** add colours outside the spot set, or put coloured text on the case.
- **Don't** round the tape's corners or straighten its torn ends; the icon's 16px radius stays on the icon.
- **Don't** use glows, glass panels or hard-edged offset shadows; the tape sits on the case with one soft shadow.
- **Don't** set sentences in BC or labels in the system sans.
