<!-- impeccable:product-schema 1 -->
# Cinema

Platform: web

## Users
Film and video crew on set: producers and production managers, assistant directors, production coordinators, script supervisors, camera assistants and DITs, sound mixers, costume and make-up, and editors. They use the apps on a phone in hand, often outdoors, in a hurry, sometimes in the dark between takes; the planning apps also get used on a laptop or iPad before the shoot.

## Product Purpose
A free collection of eleven set apps, one per department, made by Mario Mele / Noor.studio, that cover one shoot from script to edit, in working order: Breakdown & Stripboard (script breakdown and shooting schedule) → Budget (estimate and actuals) → Location Scout (scouting) → Shot List & Storyboard → Call Sheet → Script Supervisor (take and edit notes) → Camera Report (cards, clips, DIT offload) → Sound Report (recorder rolls, wild tracks, room tone) → Continuity (continuity photos and actor sheets) → Marker (the light version for small productions: time-of-day timecode markers) → Production Report (end-of-day report). The presentation page (index.html) says what each app does and how to install it; the Cinema app (app/) holds the shared projects, the project's crew (troupe), the editing package (Montaggio), releases (Liberatorie) and one-file export/import of a whole project.

## Positioning
No account, no subscription, no server: every app runs in the browser, works offline, installs on the phone, keeps data on the device. Apps hand data to each other with import buttons, never by retyping: the breakdown feeds budget, locations, shot list, call sheet, script supervisor, continuity and production report; takes flow from the script supervisor to camera, sound, continuity and production report; the production report sends real days and hours back to the budget; take notes, clips, sound files and markers end up on the clips in DaVinci Resolve.

## Operating Context
Public GitHub Pages site (mariomele.github.io/cinema). Each app is a separate PWA folder with its own service worker. Projects (assets/progetti.js) and the crew address book (assets/troupe.js) are shared by all apps through localStorage, matched by project title. Seven interface languages (it, en, es, fr, de, pt, zh); the language chosen in one app holds for all.

## Capabilities and Constraints
- Static HTML/CSS/JS only, no build step, no dependencies.
- Public repository: every example is invented; no client data, no names of real productions.
- Do not borrow names or branding of other marker or set apps.

## Brand Commitments
- Credit line "Created by Mario Mele / Noor.studio".
- BC condensed display face (assets/bc-700.woff2, bc-600.woff2).
- Dark ground; every app has its own colour, used in its icon (radial gradient to #15110f), never as a page background.

## Evidence on Hand
App icons and og.png preview images in each folder; the apps themselves (real screens can be shown). No testimonials, no usage numbers.

## Product Principles
- One tap to the tool; the page never stands between the crew and the app.
- Show the real chain of work, not claims.
- Readable in bad light, usable with one thumb.
