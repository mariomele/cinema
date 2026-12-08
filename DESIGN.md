---
name: Cinema
description: A warm dark production studio; eleven film apps, one colour each, joined by a ribbon of the eleven colours and one shared project list.
colors:
  case: "#100f0e"
  raise: "#1b1a18"
  raise-2: "#24221f"
  ink: "#f3efe6"
  mute: "#a39e94"
  rule: "#2e2c28"
  field: "#151413"
  on-color: "#14110d"
  app-white: "#efebe2"
  app-yellow: "#f2c230"
  app-red: "#e8513a"
  app-blue: "#5aa6e8"
  app-green: "#7ccf6a"
  app-orange: "#f08a3a"
  app-lime: "#c4dc4a"
  app-violet: "#a98be8"
  app-pink: "#ee7fb0"
  app-teal: "#4fc4b8"
  app-grey: "#b9b4aa"
  film: "#0b0a09"
  hole: "#060605"
typography:
  display:
    fontFamily: "BC, 'Arial Narrow', sans-serif"
    fontSize: "clamp(48px, 9vw, 96px)"
    fontWeight: 700
    lineHeight: 0.88
    letterSpacing: "0.01em"
  section:
    fontFamily: "BC, 'Arial Narrow', sans-serif"
    fontSize: "clamp(40px, 7vw, 76px)"
    fontWeight: 700
    lineHeight: 0.9
    letterSpacing: "0.01em"
  card-title:
    fontFamily: "BC, 'Arial Narrow', sans-serif"
    fontSize: "26px"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "0.02em"
  name:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif"
    fontSize: "17px"
    fontWeight: 600
    lineHeight: 1.25
  body:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif"
    fontSize: "17px"
    fontWeight: 400
    lineHeight: 1.5
  small:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.35
  status:
    fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace"
    fontSize: "13px"
    fontWeight: 500
    lineHeight: 1.3
    letterSpacing: "0.04em"
rounded:
  card: "16px"
  small: "10px"
  pill: "999px"
spacing:
  page-x: "max(18px, env(safe-area-inset-left))"
  card-pad: "18px 20px"
  grid-gap: "12px"
  touch: "44px"
components:
  app-card:
    backgroundColor: "{colors.raise}"
    textColor: "{colors.ink}"
    rounded: "{rounded.card}"
    padding: "14px 16px"
  project-card:
    backgroundColor: "{colors.raise}"
    textColor: "{colors.ink}"
    typography: "{typography.card-title}"
    rounded: "{rounded.card}"
    padding: "18px 20px 16px"
  primary-button:
    backgroundColor: "{colors.app-yellow}"
    textColor: "{colors.on-color}"
    rounded: "{rounded.pill}"
    height: "44px"
  tab-bar:
    backgroundColor: "{colors.case}"
    textColor: "{colors.mute}"
---

# Design System: Cinema

## Overview

**Creative North Star: "The Production Studio"**

Cinema is eleven film apps for the whole crew, in shoot order: Breakdown & Stripboard, Budget, Location Scout, Shot List & Storyboard (Preparazione); Call Sheet, Script Supervisor, Camera Report, Sound Report, Continuity (Set); Marker, Production Report (Post). One project ties them together: created once in the Cinema app, every app finds it.

There are three layers:
1. **Presentation** (`index.html`): the shop window that explains the apps and leads into the app.
2. **Cinema app** (`app/`): a standalone app with three bottom tabs. App, Progetti and Progetto.
3. **The eleven apps** (`spoglio/`, `budget/` …): each keeps its own screens and theme. They share the app colours, the "‹ CINEMA" back control, the phone header behaviour (`assets/bar.js`), the language (`cinema-lang`) and the project list (`assets/progetti.js`).

**Key Characteristics:**
- Warm near-black ground; surfaces one step lighter; no gradients or glass.
- The ribbon: a 6px band of the eleven app colours in shoot order, at the top of the presentation, the Cinema app and the OG images.
- Rounded cards (16px) with the app colour as a 4px top or left border.
- BC (condensed, uppercase) for display, section heads and card titles; system sans for names and prose; monospace for status lines.
- Yellow is the action colour: primary buttons, the active tab icon, "In uso", status highlights.
- The film (presentation and OG images): strips on Film (#0b0a09) with rounded perforations in Hole (#060605), edge codes in mono yellow, frames numbered A001–A011, a soft projector beam, a light grain.

## Colors

- **Case** (#100f0e): page ground, tab bar, `theme-color`.
- **Raise** (#1b1a18) and **Raise 2** (#24221f): cards, menus; Raise 2 for hover and open menus.
- **Ink** (#f3efe6): headings, names, focus outlines.
- **Mute** (#a39e94): prose, job lines, inactive tabs, meta.
- **Rule** (#2e2c28): card borders, dividers, the tab bar's top line.
- **On-colour** (#14110d): text on yellow.
- **App colours** (white, teal, green, violet, yellow, blue, orange, lime, pink, red, grey; lime is Sound Report): one per app, kept the same in its icon, card border, ribbon segment, OG image and the app's own accent.

**The Colour Belongs to the App Rule.** An app colour appears as its icon, a 4px card border, a ribbon segment or a short status line. Never as a large fill or a body text colour. Yellow is the one exception: it is also the shared action colour.

**The Projector Rule.** On the presentation and the OG images an app colour may also light its own film frame as a soft radial beam that fades to Film or Raise (at most about 40% at the centre of a reel frame, 16% on an app card). It is light on the frame, never a flat fill.

## Typography

- **Display** (BC 700, clamp(48px, 9vw, 96px), uppercase): page titles ("APP", "PROGETTI", the project title on the Progetto tab, the presentation's h1).
- **Section** (BC 700, clamp(40px, 7vw, 76px)): presentation section heads; phase heads in the app use BC at clamp(30px, 4vw, 40px).
- **Card title** (BC 700, 26px): project titles in cards and the "In uso" link.
- **Name** (sans 600, 17px): app names in app cards.
- **Body** (sans 400, 17px, 1.5): prose, max about 52ch.
- **Small** (sans 400, 14px): job lines under app names, project meta.
- **Status** (mono 500, 13px, 0.04em, uppercase): "Riprese tra 6 giorni", "Giorno 2 di 3", app status on the Progetto tab, counts.

## Layout

Single column, `max-width: 960px` in the app, side padding `max(18px, env(safe-area-inset-left))`. Cards sit in an auto-fill grid (`minmax(min(100%, 280–300px), 1fr)`, 12px gap). Every tap target is at least 44px. The app reserves `104px + safe-area` at the bottom for the tab bar. Checked at 320, 375, 414 and 768px: no horizontal scroll, `overflow-x: clip` on html and body.

## Logo
A clapperboard on the near-black rounded square: two sticks in Ink with dark diagonal stripes, the top one open at -13deg, over a slate whose body is a small bento of four app colours (red, yellow, blue, green). Files: `assets/favicon.svg` and `assets/logo.svg` (512, with ground), `assets/logo-mark.svg` (no ground, for dark backgrounds), `assets/apple-touch-icon.png` (180), `assets/favicon-32.png`.

## Pages

### Presentation (`index.html`)
Ribbon, language select, the lockup (logo + "CINEMA" + "Production Studio" in yellow), h1 "Meno fogli. Più cinema.", lead and the yellow "Apri l'app" button, under a yellow projector beam. Then a film strip tilted -2deg that rolls slowly with the eleven apps as numbered frames (links; paused on hover and focus, still and scrollable with reduced motion), with perforations and a yellow edge code. Then, in order: "Scrivi una volta, vale per tutti" (five jobs, one row each: the job name in BC, an "Oggi" label in mono with the manual way in Mute, a yellow "Con Cinema" label with the app icon and the new way in Ink; no strikethrough; the three parts stack on phones), "Il file giusto per ognuno" (the export formats as one Raise panel holding a list, format name in its colour over a hairline-separated line of text; two columns from 860px, one below), "Cosa cambia per te" (one colour card per role: producer, 1st AD, director, script supervisor, camera/DIT, locations, editing; each with a bold one-line gain, two or three concrete bullets and its app icons; the hero's ghost button "Trova il tuo ruolo" jumps there), "Le undici app" (film-frame cards: perforated rails top and bottom, frame number A001–A011 in mono, the app's beam behind the icon, name, job line in the app colour and description), "Gratis e senza account" (the on-device facts as a straight row of tiles, BC label over a short Mute line, auto-fit from 190px; nothing rotated), install steps with drawn phones, the closing call to action between two perforated rails, and the credits. Headings use `text-wrap: balance` (h2 up to 20ch), paragraphs and list items `text-wrap: pretty`, so no line ends on a lone word.

**3D layer.** Behind the whole page one fixed Three.js canvas (three@0.170.0 from jsdelivr) draws a film ribbon in a projector beam with dust; the hero is a letterboxed title over it, and sections sit on glass panels (`--raise`) above a dark veil that lifts over the app list. Scrolling moves the camera along the ribbon. In "Le undici app" the camera faces the frame of the card nearest the centre and glues it to the card: beside the list on desktop (single column, max 600px, the frame fills the free space on the right), inside a window at the top of each card below 900px (single column, max 560px; the window height is `--win`, set by the script so the frame fills it edge to edge). The side of each frame facing the camera shows that app's screenshot with the example project (`assets/shots/<id>.webp`, 480px wide, loaded after the first render), scrolling slowly top to bottom and back; the back shows the icon card. With reduced motion the scene is drawn once and the screenshots stay still at the top. The Claude + DaVinci Resolve block tells the dailies flow in four steps (2×2 from 560px, one row from 1100px).

### Cinema app (`app/`)
- **Top bar**: logo and "CINEMA" on the left; a "⋯" menu on the right with the language, "Presentazione di Cinema" (link to `../`) and "Created by Mario Mele".
- **Tab bar** (fixed at the bottom): **App · Progetti · Progetto**. Icon plus label; the active tab has Ink text and a yellow icon. The app always opens on App; the hash (`#app`, `#progetti`, `#progetto`) chooses the tab.
- **App** (start): h1 "APP", a short intro (eleven apps, one per department; a project links them; offline, data on the phone). Then one link card: the project in use ("In uso" + title, goes to Progetto) or, with none, "Nessun progetto aperto" leading to Progetti. Then the eleven apps by phase (Preparazione, Set, Post) as app cards with name and job line. They open with no project.
- **Progetti**: h1 "PROGETTI", the yellow "+ Nuovo progetto" and, while the example does not exist, "Progetto d'esempio". A one-line banner for titles found in the apps, then project cards: the project in use first, then by start date. Projects whose shoot has ended fold into "Conclusi (n)". New and edited projects use an inline form, never a modal. Tapping a card makes it the project in use and opens Progetto.
- **Progetto**: the project in use. Title in Display, meta line (production, dates, status in yellow), one "do this now" card (Script Supervisor on a shoot day, otherwise the first app not yet opened, Call Sheet before the shoot, Production Report after it), then the apps by phase with their real status read from each app's data. Below the phases: "Troupe" (the project's people from the shared directory, add new or from the directory, remove only from this project), then Esporta / Importa progetto (the file carries the troupe too) and the link to Liberatorie.
- **Liberatorie** (`app/liberatorie.html`): signed releases for actors, extras, locations, minors and free text. Fac-simile templates in 7 languages with a visible notice that a lawyer must check them; finger signature pad; print/PDF and share. Stored per project in `cinema.liberatorie.v1`; the text is frozen at signing.

### The eleven apps
Each app keeps its own screens. Every app with project data has Undo (the `#undo` button in the header, Cmd/Ctrl+Z); photo changes are outside Undo.

What each app is for (the same text, in 7 languages, lives in `assets/apps.js` and shows in the home and in the Cinema app):
- **Breakdown & Stripboard** (`spoglio/`): script pasted or loaded as PDF → scene strips with cast, props and departments; days of the schedule with actor unavailability flagged; new drafts as coloured revisions; a day becomes a Call Sheet.
- **Budget** (`budget/`): estimate and actuals by department with standard film accounts; days and cast from Breakdown, actual days and each person's hours and overtime from Production Report at the crew's rates; receipts photographed into their line.
- **Location Scout** (`location/`): photos, GPS, sunrise and sunset on the shooting day, checklist and notes; candidates side by side; locations linked to Breakdown scenes.
- **Shot List & Storyboard** (`shotlist/`): shots per scene with size, lens, movement, camera and setup time, plus a sketch; scenes from Breakdown, shots to Script Supervisor, lenses to Camera Report.
- **Call Sheet** (`callsheet/`): step-by-step call sheet; crew and contacts from the project's troupe, day's scenes, locations, emergency and safety; allergies stay off the sheet and go to catering with the meal count; numbered PDF versions and a calendar event; times to Production Report.
- **Script Supervisor** (`supervisor/`): every take with timecode, good or NG even from the lock screen, notes and continuity per scene; planned shots from Shot List; takes to Camera Report, Sound Report, Continuity and Production Report; the main source of the editing package.
- **Camera Report** (`camera/`): cards, rolls and clips per camera with lens, stop and ISO, and the DIT offload; clips from ALE or CSV files, takes from Script Supervisor, lenses from Shot List; cards and clips to Production Report and the editing package.
- **Sound Report** (`sound/`, lime): recorder roll per day with files, TC in and out, tracks, good takes, wild tracks and room tone; takes from Script Supervisor; CSV for editing, audio files matched to clips in the editing package.
- **Continuity** (`continuity/`): continuity photos by character and scene; actor sheet with sizes, allergies and costume changes, printable for costume and make-up; scenes and characters from Breakdown, takes from Script Supervisor.
- **Marker** (`marker/`): the light version for small productions without a script supervisor; one tap marks time-of-day timecode (good, review, error, idea); markers onto the clips in DaVinci Resolve via EDL, FCPXML, CSV or a prompt for Claude.
- **Production Report** (`report/`): end-of-day report with scenes and pages shot, times, cast, delays and what is left; plan from Breakdown, times from Call Sheet, takes from Script Supervisor, cards and clips from Camera Report, people and their hours from the troupe; days and hours to Budget; printed to sign.

Data passes between apps by import buttons, never by copying by hand:
- Breakdown → Budget, Location, Shot List, Script Supervisor, Continuity, Production Report, Call Sheet.
- Location → Call Sheet.
- Shot List → Script Supervisor (planned shots, ticked as they are shot) and Camera Report (lens).
- Script Supervisor → Camera Report, Production Report, Continuity (takes per scene).
- Script Supervisor → Sound Report (scene, shot, take; MOS and void takes skipped). Camera clip lists (ALE, CSV from Resolve, Silverstack, ShotPut) import into Camera Report, filling only empty fields.
- Editing package (`app/montaggio.html`): joins Script Supervisor, Camera, Sound, Marker and Continuity by scene+shot+take into a CSV, an ALE and a Markdown file for Claude with the DaVinci Resolve MCP. Script Supervisor is the full source for editing; Marker is the light version for small productions.
- Continuity actor sheet: sizes, allergies, costume changes with scenes and photos, make-up notes; A4 print.
- Call Sheet and Camera Report → Production Report (planned times, cards and clips).
- Production Report → Budget (real days into the actuals; per-person hours and overtime matched to budget lines, using each person's troupe rates).
- Troupe directory (`assets/troupe.js`, `cinema.troupe.v1`): one list of people shared by all apps and projects; Call Sheet fills Convocati and Contatti "Dalla troupe" (with each person's allergies and intolerances, kept off the printed sheet; "Per il catering" turns a day into meal count plus allergy list to send by WhatsApp or copy), Production Report loads it for per-person call, wrap and meal.
- Breakdown script revisions: industry colour order (blue, pink, yellow…), preview before applying, omitted scenes kept and marked, changed scenes already scheduled get the orange warning.
- Call Sheet and Breakdown export a calendar file (.ics).

Other shared rules:
- **Safety on the Call Sheet:** the "Emergenza e sicurezza" box (emergency number, nearest hospital with map link, on-set safety contact, first aid) sits on page 1 right after "Dove", with a fixed red border so it stands out in print. This is the one place where red is used as a frame.
- **Warnings, never blocks:** when data conflicts (an actor unavailable on a shooting day), the app shows an orange "⚠" line and a red edge on the strip; the move is always allowed.
- **Files:** photos and receipts live in each app's IndexedDB, photos resized to about 1600px. Adding or deleting a file clears that app's undo history, so undo never points at a deleted file.
- **Heavy libraries load only when needed** (pdf.js in Breakdown, vendored in `spoglio/vendor/`, loaded when a PDF is picked and cached by the service worker for offline use).

 Its "‹ CINEMA" back control returns to `../app/` (the App tab).

## Components

### App Card
Raise card, 16px radius, Rule border with a 4px left border in the app colour, 44px icon (10px radius), name in sans 600 and a job line or status under it, chevron on the right. Hover: Raise 2. Press: 1px down. Focus: 2px outline in the app colour. On the Progetto tab, an app not opened yet for the project has a Rule left border and a dimmed icon.

### Project Card
Raise card with a 4px top border (yellow for the project in use, Rule otherwise). It shows:
- the title in BC 26px, then "In uso" in mono 11px yellow on the project in use;
- the status line (mono, yellow) and the production in Mute;
- a strip of eleven 6px segments, lit in the colour of each app that holds the project;
- the count "n/11" and a chevron.

The whole card picks the project. Modifica and Elimina live in a "⋯" menu (44px round trigger, top right), which closes when you tap outside it or press Esc.

### Primary Button
Yellow pill, On-colour text, 600 weight, at least 44px tall. Secondary buttons are pills with a Rule outline. Only one primary per view.

### Tab Bar
Fixed to the bottom, Case ground, 1px Rule top line, safe-area padding. Three equal tabs, 54px tall, 24px stroked SVG icons, labels in 12.5px sans 600 on one line.

### App Header (the eleven apps, `assets/bar.js`)
- **Above 700px**: unchanged. The back control, the title, the screen's buttons and the language select sit in one wrapping row.
- **At 700px and below**, row 1 holds "‹ CINEMA" (or "‹" inside a project), the title (one line, cut with "…"), Undo if the screen has it, and a round 44px "⋯" menu.
- **Row 2 (phone)**: the screen's primary action (`.pri`), full width. Call Sheet's version select also takes its own full-width row.
- **The "⋯" menu (phone)** holds the secondary actions of the current screen (Esempio, Importa, Backup, Esporta, Stampa, Impostazioni…) and the language.
- **How it works**: the script moves the existing elements into the menu rather than copying them, so ids and the apps' click handlers keep working; each moved group keeps its `data-on` screen filter.
- **Exceptions**: Call Sheet's sheet toolbar keeps its own fixed bottom bar. Script Supervisor keeps its own header.

### App Back Button
A 22–24px SVG chevron (`M15 5l-7 7 7 7`, 2.4 stroke) and "CINEMA" in BC caps with `assets/logo-mark.svg`. On an app's home screen it goes to `../app/`; inside a project it goes back to the app's home.

## Do's and Don'ts

### Do:
- **Do** give a new app one app colour and its place in shoot order, in `assets/apps.js` (name, colour, icon, job and description in seven languages).
- **Do** keep every new UI string in all seven languages (it, en, es, fr, de, pt, zh).
- **Do** bump `V` in an app's `sw.js` whenever its files change, and list new shared files in its cache.
- **Do** keep tap targets at 44px and check at 320–768px.
- **Do** use invented example data only; the demo project is "Esempio · I pomodori della nonna".

### Don't:
- **Don't** fill cards with solid app colour, or add glows, glass or gradients.
- **Don't** add eyebrows or kickers above headings.
- **Don't** italicise headings; carry emphasis with weight or yellow.
- **Don't** open the Cinema app inside a project: it starts on the App tab.
- **Don't** invent metrics or claims in copy.
