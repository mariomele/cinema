---
name: Cinema
description: A dark contact sheet; ten film apps as frames of a bento grid in shoot order, colour only in the app icons.
colors:
  case: "#0c0c0d"
  ink: "#ecebe8"
  mute: "#9b978f"
  rule: "#262524"
  app-white: "#efebe2"
  app-yellow: "#f2c230"
  app-red: "#e8513a"
  app-blue: "#5aa6e8"
  app-green: "#7ccf6a"
  app-orange: "#f08a3a"
  app-violet: "#a98be8"
  app-pink: "#ee7fb0"
  app-teal: "#4fc4b8"
  app-grey: "#b9b4aa"
typography:
  display:
    fontFamily: "BC, 'Arial Narrow', sans-serif"
    fontSize: "clamp(64px, 13vw, 132px)"
    fontWeight: 700
    lineHeight: 0.86
    letterSpacing: "0.01em"
  headline:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif"
    fontSize: "19px"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "-0.01em"
  headline-large:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif"
    fontSize: "clamp(28px, 3.2vw, 38px)"
    fontWeight: 600
    lineHeight: 1.08
    letterSpacing: "-0.02em"
  title:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif"
    fontSize: "clamp(20px, 2.2vw, 24px)"
    fontWeight: 600
    lineHeight: 1.2
  body:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif"
    fontSize: "17px"
    fontWeight: 400
    lineHeight: 1.5
  small:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif"
    fontSize: "14.5px"
    fontWeight: 400
    lineHeight: 1.4
  frame-number:
    fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace"
    fontSize: "12px"
    fontWeight: 500
    lineHeight: 1
    letterSpacing: "0.06em"
rounded:
  none: "0px"
  icon: "10px"
spacing:
  hairline: "1px"
  cell-pad: "18px 20px 20px"
  page-x: "max(18px, env(safe-area-inset-left))"
  section: "clamp(48px, 8vw, 96px)"
components:
  frame-cell:
    backgroundColor: "{colors.case}"
    textColor: "{colors.ink}"
    typography: "{typography.headline}"
    rounded: "{rounded.none}"
    padding: "18px 20px 20px"
  chain-chip:
    backgroundColor: "{colors.case}"
    textColor: "{colors.ink}"
    padding: "5px 10px"
  app-back-button:
    textColor: "{colors.ink}"
    padding: "2px 6px"
---

# Design System: Cinema

## Overview

**Creative North Star: "The Contact Sheet"**

The hub is a dark contact sheet: the ten apps are frames printed on one sheet, divided by 1px hairlines, each with its frame number (A001 Breakdown & Stripboard, A002 Budget, A003 Location Scout, A004 Shot List & Storyboard, A005 Call Sheet, A006 Script Supervisor, A007 Camera Report, A008 Continuity, A009 Marker, A010 Production Report) in shoot order. The whole frame is the link. The page is sober and quiet: one big condensed "CINEMA" wordmark, one line under it, the sheet, then a short account of how the apps hand data to each other and to DaVinci Resolve, and how to install them.

Colour belongs to the apps, not to the page. It lives in the app icons, the frame numbers, a faint tint of each cell (10% at rest, 14% on big cells, stronger on hover), a 7px dot on the data-chain chips and the hover arrow. Everything else is near-black, off-white and one grey.

The world is set on the hub only. The apps keep their own UIs; the shared pieces are the app colours and the "← CINEMA" back control.

**Key Characteristics:**
- Flat near-black ground, no texture, no gradients, no shadows.
- A bento grid drawn as a contact sheet: `gap: 1px` over the rule colour, square cells, no radius.
- Cell size says how much an app feeds the others: Breakdown and Supervisor 2×2, Shot List two columns, Production Report the full-width band.
- System sans for names and sentences; BC only for the wordmark; monospace only for frame numbers.

## Colors

- **Case** (#0c0c0d): page and cell ground, `theme-color`.
- **Ink** (#ecebe8): names, headings, bold facts; also the focus outline and text selection.
- **Mute** (#9b978f): job lines, prose, labels, frame numbers (about 7:1 on Case).
- **Rule** (#262524): the sheet's hairlines, section dividers, chip outlines.
- **App colours** (white #efebe2, yellow #f2c230, red #e8513a, blue #5aa6e8, green #7ccf6a, orange #f08a3a, violet #a98be8, pink #ee7fb0, teal #4fc4b8, grey #b9b4aa): one per app, kept the same in its icon, chip dot, hover tint, OG image and the app's own accent.

**The Colour Belongs to the App Rule.** App colours appear only as an icon, a frame number, a cell tint (a 10–22% mix into Case), a dot or the hover arrow. Never as a solid fill, a heading colour or a section accent.

## Typography

- **Display** (BC 700, clamp(64px, 13vw, 132px), uppercase): the "CINEMA" wordmark only.
- **Headline** (sans 600, 19px; 17px under 700px): app names in cells. Big cells clamp(28px, 3.2vw, 38px); the full-width band 22px.
- **Title** (sans 600, clamp(20px, 2.2vw, 24px)): section heads; 16px for sub-heads.
- **Body** (sans 400, 17px, 1.5): prose, max 52ch; the lead under the wordmark in Mute with one phrase in Ink 600.
- **Small** (sans 400, 14.5px, 1.4): job lines; 13.5px for the link row ("Passa i dati a", "Riceve da" in Mute, app names in Ink, comma separated).
- **Frame number** (mono 500, 12px, 0.06em, tabular, in the app colour): top right of each cell.

## Layout

A single column, `max-width: 1080px`, side padding `max(18px, env(safe-area-inset-left))`. Language select top right, wordmark, lead, then the sheet: four columns, cells at least 172px tall, outer 1px border. Under 700px: two columns, cells at least 150px; big cells, Marker and the Production Report band take the full width. Below the sheet, after a hairline, a two-up section (data chain; on-device facts), then the install steps with drawn phones, then the footer.

## Logo
A clapperboard on the near-black rounded square: two sticks in Ink with dark diagonal stripes, the top one open at -13deg, over a slate whose body is a small bento of four app colours (red, yellow, blue, green). Files: `assets/favicon.svg` and `assets/logo.svg` (512, with ground), `assets/logo-mark.svg` (no ground, for dark backgrounds), `assets/apple-touch-icon.png` (180, square, iOS rounds it), `assets/favicon-32.png`.

## Pages
- **Presentation** (`index.html`): wordmark, lead, the primary "Apri l'app" button (Ink fill, Case text, 48px, arrow that shifts 3px on hover), the contact sheet, data chain, install steps.
- **App home** (`app/`): a bar with "‹ CINEMA" back to the presentation and the language select; "Progetti" (h1) with the shared project list as hairline cells (title, production and dates in Mute, icons of the apps that hold the project, Edit and Delete as quiet text links), an inline form (no modal) for new or edited projects, and "Trovati nelle app" for titles found in the apps; then "Strumenti", all ten tools as equal tinted cells.

## Components

### Frame Cell (primary action)
Top row: app icon (40px, 10px radius; 56px in big cells), frame number pushed right, a 16px arrow in the app colour that fades and slides in on hover/focus. The top row takes the free space so the name and job sit at the bottom of the cell. Apps that pass data on add a row under a hairline naming where it goes. At rest the cell is tinted 10% toward the app colour (14% on big cells); hover raises it to 18–22% (0.2s ease-out); keyboard focus draws a 2px Ink outline inset. Reduced motion removes the transitions.

### Data-Chain Chip
App short name in sans 500 14px, 1px Rule outline, square, with a 7px dot in the app colour. DaVinci Resolve, outside the set, has a dashed outline and no dot. Joined by stroked SVG arrows or a plus.

### Install Steps
Drawn phones in neutral greys; the spot to tap is an Ink pill with a soft pulsing ring. Step numbers are 22px circles with a 1px Mute ring.

### App Back Button (shared across the apps)
On each app's home screen, a 24px SVG chevron (`M15 5l-7 7 7 7`, 2.4 stroke) and the word CINEMA in BC caps, linking to `../`. Each app styles the surrounding bar in its own theme.

## Do's and Don'ts

### Do:
- **Do** give a new app the next frame number (A011) and one app colour, used only per the colour rule.
- **Do** keep the sheet in shoot order and size cells by how much the app feeds the others.
- **Do** keep hairlines at 1px and cells square-cornered.
- **Do** draw icons and arrows as inline stroked SVG.

### Don't:
- **Don't** fill cells with solid app colour, round them, or give them shadows, glows or glass.
- **Don't** add eyebrows or kickers above headings.
- **Don't** use BC for anything but the wordmark (and the apps' back button).
