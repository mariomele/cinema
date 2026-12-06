<!-- impeccable:product-schema 1 -->
# Cinema

Platform: web

## Users
Film and video crew on set: script supervisors, assistant directors, production coordinators, DITs and editors. They use the apps on a phone in hand, often outdoors, in a hurry, sometimes in the dark between takes; the planning apps also get used on a laptop or iPad before the shoot.

## Product Purpose
A free collection of small set apps, made by Mario Mele / Noor.studio, that cover one shoot from script to edit: Breakdown & Stripboard (script breakdown and shooting schedule) → Call Sheet (call sheets) → Script Supervisor (continuity and take notes) → Marker (time-of-day timecode markers) → DaVinci Resolve. The hub page is the front door: it says what each app does and gets the visitor into the right one in one tap.

## Positioning
No account, no subscription, no server: every app runs in the browser, works offline, installs on the phone, keeps data on the device. Apps hand data to each other (a schedule day becomes a call sheet; take notes and markers go to DaVinci Resolve).

## Operating Context
Public GitHub Pages site (mariomele.github.io/cinema). Each app is a separate PWA folder with its own service worker. Five interface languages (it, en, es, fr, zh); the hub is Italian.

## Capabilities and Constraints
- Static HTML/CSS/JS only, no build step, no dependencies.
- Public repository: every example is invented; no client data, no names of real productions.
- Do not borrow names or branding of other marker or set apps.

## Brand Commitments
- Credit line "Created by Mario Mele / Noor.studio".
- BC condensed display face (assets/bc-700.woff2, bc-600.woff2).
- Dark ground; red app icons (radial #e8513a → #15110f).

## Evidence on Hand
App icons in each folder; the apps themselves (real screens can be shown). No testimonials, no usage numbers.

## Product Principles
- One tap to the tool; the page never stands between the crew and the app.
- Show the real chain of work, not claims.
- Readable in bad light, usable with one thumb.
