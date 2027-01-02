# Changelog

Versions are `vMAJOR.MINOR.PATCH`:

- `MAJOR.MINOR` is set by hand in `version.json`. Bump the minor for a notable release and give it a
  section here.
- `PATCH` is the commit count, worked out from git at build time, so it's never stored and can't
  drift. The live site shows the full version at the bottom of every page.

Print the current version with `npm run version`. To log new work, run `npm run changelog`: it
adds every commit made since this file was last changed under _Unreleased_, ready to tidy up and
commit.

---

## Unreleased

- 2027-01-02 | Professional map: 172 projects on 88 islands, every ward and phase filled in
- 2027-01-01 | Semester 1: a room for myself, told in my own words
- 2027-01-01 | Sem 5's 3D scene opens sooner and runs faster, above all on phones
- 2027-01-01 | Sem 5: the mooring lines hold the house, which drifts until they pull tight
- 2027-01-01 | Semester 5: diagram 6 shows the house drifting on its ropes
- 2026-12-29 | Sem 5: a living lagoon bed, glowing algae at night, turquoise sea and a built kite
- 2026-12-29 | Semester 5: list the anchors, ropes and weathering among the new parts
- 2026-12-29 | Semester 5: a lagoon sea worked out from wind, tide and depth, six diagrams of how the house floats, and a new still
- 2026-12-29 | Semester 5: the house floats by its real weight, and a depth map of the lagoon
- 2026-12-29 | Semester 5: concrete frames anchor the house, ropes that hang and pull, weathered materials, and a truer lagoon map
- 2026-12-28 | Open every 3D model on each pull request, and stop if one breaks
- 2026-12-28 | 3D scenes: each model's colours in one file, and Semester 2's two longest files split
- 2026-12-27 | Homepage: Semester 6 is finished
- 2026-12-27 | The Tumblr journal on Semester 5 only, and no waiting for a stuck Tumblr
- 2026-12-27 | Site styles: every shared colour named once
- 2026-12-27 | Semester 4: one palette, the section's, inside and out
- 2026-12-27 | Semester 2: stop the flicker where pieces touch
- 2026-12-27 | Semester 2: second-floor walls meet at the corners
- 2026-12-27 | Semester 2: steady lines, and no piece fights with its own inside
- 2026-12-27 | Plan: design manifesto, story of the site and audit of the semester pages (documents only)
- 2026-12-27 | Check the 3D scenes with types
- 2026-12-27 | Pictures of the 3D scenes, to show whether a change moved anything
- 2026-12-26 | 3D scenes: the same nine steps in the same order, and each part its own chance
- 2026-12-26 | 3D scenes: names that say what they are
- 2026-12-26 | 3D scenes: split the files that mixed layers
- 2026-12-26 | Check: know how the 3D scenes are opened
- 2026-12-26 | The six 3D scenes laid out alike: look, background, context, design, life, night, views, frame
- 2026-12-26 | Move the 3D scenes' shaders into files of their own, one line per statement
- 2026-12-25 | feat(mancala): fill the gaps in the solved-boards map
- 2026-12-25 | feat(coding): add the structure-kit pipeline entry
- 2026-12-25 | Mancala page: why nothing beats the top bot, and how often bots play perfectly
- 2026-12-25 | Add Semester 6's live 3D model, from the artwork to the building
- New page, Malé's Building Rules in 3D: the class's 2024 planning regulation booklet as three interactive drawings, with the rules for buildings up to 60 m added from the official text. Linked from Coding
- Semester 2 has its live 3D model as a pen drawing: it draws itself from a hexagon on paper, step by step as the form diagram did, then opens into floor plans, rooms, a section with footings and soil, the bare structure with arrows following the weight, and twelve details, each labelled. Children’s art is the only bright colour. It has a blue pen and a night. `sem2.html?3d=section#model` opens it at the section, and any view’s name works in its place
- Semester 3 has its live 3D model, told as its parti: grey blocks jam a dark, flooded street, a needle falls through them and opens into the steel frame, the first floor is hung from its cables, and the lights and colours come back to the city. Then it slices into section X-X and follows the flood water down the french drain. Play it, slide it, switch between the whole building and the section, and between night and day. `sem3.html?3d=section#model` opens it at the end
- Fixed: a live 3D scene could stay frozen after opening if the page was still moving
- New page, How You’d Actually Build It: the Professional Practice II report retold as a page, with the floating house going up trade by trade over twelve weeks. Linked from Semester 5
- Semester 5's 3D model shows how the house runs: six hull chambers (ballast, rain, grey and black water) with levels that stay flat as it leans, the pump, filter and battery, and water and power moving through the core. Around it are mangroves, a shared deck, lights along the paths, a slow tide, a sea breeze, and a night mode whose lamps light the boards and the water under real constellations, glazed balcony doors slide open and their curtains billow in, and all three floors show their joists and beams, the steel arches meet on three stems with plates and bolts, and a child on the balcony flies the kite. The fish, corals and footprints are brush strokes again, as they were painted, over a sea bed cut in layers. The schools and the birds overhead flock like real ones, a crane beats its wings across the sky, and the fish scatter from a grey reef shark that circles the hull. Every material now compiles its own shader and its textures load before the first frame, which should end the section sometimes opening black
- Semester 5's 3D model is built up from the project's own details: the ground deck in layers (teak boards, support beams, sub-deck tray, access hatch) over a square ring beam with its fender and bollards, piers under the steel stems, louvres over the balcony doors, and a roof on an edge beam bolted to the arches, with ribs and PV brackets. The paths are chains of pontoons that ride the swell, reached by a hinged gangway
- Semester 5's page names the right island, Thulusdhoo
- Semester 4 has its 3D model: the homestay drawn live as its red and blue axonometric, with a slider that slices it into the 1:40 section, and a night mode where the battery takes over from the solar panels. `sem4.html?3d=section#model` opens it already sliced
- Semester 5 has its 3D model: the floating house drawn live as a paper collage like its section render, with a slider that slices the whole house down to the section, furnished rooms, moorings, corals and neighbours. `sem5.html?3d=section#model` opens it already sliced
- Semester 1's 3D model is sharper on phones, and tilting starts by itself where the phone allows it, or says what to do
- Coding timeline dates checked against the backed-up files and git history: the trapped knight is May 2024 (was Jun 2024); Titanic is Jun 2024 (was Jul 2025), so it moves into 2024; this portfolio is Oct 2026, when the Astro build landed (was Sep 2026), so it moves after the class book; and the full story counts 17 more projects, not 16
- Semester 1's 3D model is drawn as a live watercolour, like the project's main image: drifting washes that run when the phone is tipped, a night in which the nook glows like a lamp, a view from the bean bag (which squashes), pages that turn as the fan passes, and the garden outside. `sem1.html?3d#model` opens straight into it
- Astro 7.4.2 (from 5.18.2): the built site is byte-for-byte the same apart from whitespace in the `<head>`; the dev server's "could not be resolved" scan error is gone
- Migration follow-ups: the homepage's "This portfolio" entry describes the Astro site; `npm run dev` sends the bare `localhost:8000/` to `/folio/`; snapshots wait for every image, so two runs of the same build always match; workflows use `actions/checkout@v7` and `actions/setup-node@v7`
- Fonts are served from the site (`public/assets/fonts/`, `npm run fonts`) instead of Google Fonts: the same files and rules, so pages render the same, with no request to Google
- Responsive images: every local image wider than 640 px gets smaller copies and a `srcset` at build time; on a phone the project pages download 30–55% less. The lightbox still opens the full-size image
- The Tumblr journal and the Wildlife Illustrated progress are read when the site is built, from the blog's RSS feed and bird_dash's JSON, and the site rebuilds every day. The pages no longer load Tumblr's script or fetch bird_dash in the browser, and the journal no longer shows "couldn't be loaded" (Tumblr's old JSON API now answers with a browser check)
- Every page uses one layout (`src/layouts/BaseLayout.astro`) for its `<head>`: title, description, canonical address, sharing tags, icon, fonts and stylesheets come from props, and a page without a title or description doesn't build. Pages that had no sharing description (engineering, Semesters 4 and 5) now get their description; each page loads its fonts in one request instead of two
- Cache busting: the build stamps every local stylesheet and script reference with a hash of the file (`main.css?v=…`), and pages that run modules get an import map to the stamped addresses, so a new deploy no longer needs a hard refresh
- Mancala page brought up to the game's v2.7: twenty-three bots, Doomed to Expert, on a 240-game matched-pair ladder; the 2024 bot now fourth, with two of the three above it built on it; a short part on the bots that learn; the solver's answer (the standard game is a first-player win, 96–2) with its heat map of board sizes; the First-versus-Random claim corrected; and a new section listing every bot by the picker's groups, with the four resting ones
- Semester 6, Known Again: a project page as far as the Part 3A pin-up (the group's masterplan, the artwork, the proposal), written up as the semester goes; the homepage row and footer list now link it
- The navbar, footer and 3D model viewer are written as Astro components (`src/components/`), replacing the HTML partials and their `{{placeholders}}`. Pages are unchanged. Step 5 of `docs/MIGRATION.md`, the last one
- Astro builds the site: each page is a `.astro` file in `src/pages/`, the navbar, footer and 3D viewer are components, static files are in `public/`, and `npm run dev` is Astro's dev server. Every page is the same as before (checked after normalising the HTML, and with before/after snapshots), and every address is unchanged. Step 4 of `docs/MIGRATION.md`
- Tooling: `tools/` and `site/assets/js/` formatted with Biome, and CI checks the formatting again (as `deno fmt --check` did). Whitespace and line breaks only. Step 3 of `docs/MIGRATION.md`
- Tooling: the build, checks, snapshots and release run on Node 24 and npm instead of Deno (`npm run …` replaces `deno task …`); Biome replaces `deno fmt` and `deno lint`; `npm run distdiff` compares two builds. The site itself is unchanged, byte for byte. Step 2 of `docs/MIGRATION.md`
- Class book page: eight weeks of groundwork before ten days of making (the editorial team, group leaders and chapter leads, the shared template), and a section on the people who made it, by role
- The class book gets a Coding entry page (`code-class-book.html`): page templates drawn by Python, InDesign driven by script with a handover file so sessions and accounts could pick up each other's work, narrative guides that kept one argument through the book, and the web edition built in about a day; a new Oct 2026 timeline entry links to it and to the web edition
- CI: the site is deployed with GitHub's Pages actions (`upload-pages-artifact@v5`, `deploy-pages@v5`) instead of a `gh-pages` branch, so GitHub's own Pages build, which still ran on Node.js 20, no longer runs
- The Discord bot gets a Coding entry page (`code-discord-bot.html`): the itch, what it does (a queue filed into a thread per title), how it works (a pause that never happened, locks, numbers with no gaps), twelve rewrites by size, and what I learned; the Dec 2022 timeline entry links to it
- Personal: a Coming soon block for Lunch Lab, a year of learning to cook told as experiments (from May 2027), with its brand sheet; the Personal intro mentions it
- Wildlife Illustrated page: a new stretch in 0.9, "Not every file is code": the October docs folder (design, architecture, data, testing, a runbook, a coverage roadmap) and how Markdown took over the housekeeping, carried on into the mancala rewrite
- Mancala gets a Coding entry page (`code-mancala.html`), built to the Personal design system like the Wildlife page: the itch (the 2022 command-line game), what it does, how it works (the 2024 bot's nine lines, the web game), what the bots found (the first player wins by force; the bots' Elo ladder with ranges) and what I learned; the timeline's mancala animation is its lead visual. A shared `.pk-vis` frame shows coding animations on ink pages
- The Aug 2024 entry links to the full story, the game and its source, and now says where the depth-first search came from (The Farmer Was Replaced) and where the bot stands today
- The timeline's mancala animation follows the game's rules: captures only from your own side, and the game ends on a clinched majority with each side banking what's left
- Wildlife Illustrated page: an animated view of the app's architecture at ten points in its history, one bar per layer
- Wildlife Illustrated page: why six birds went up in one day (0.4), and moving the interface into `Chrome.vue` (0.7)
- CI: pull requests run the checks only (`ci.yml`); the deploy lives in its own workflow on `main`, so a pull request no longer lists a skipped deploy
- Wildlife Illustrated page: the deploy lesson (build first, publish only if it succeeds) added to versions 0.2 and 0.8; the icons, the design guide and the logo session added to 0.9; the size of `App.vue` over time and the search journey; the image pipeline, from an online converter to four steps; Tailwind in an afternoon; a week chasing a Lighthouse score; why the React version was abandoned for Vue; the size of the stylesheet over time
- The Wildlife Illustrated page retold as an ongoing project: nine stretches of work in order, each with what was new to learn and the drawing count at the end
- A page of its own for the first coding project: how the Wildlife Illustrated site was built, from its changelog, with screenshots of three versions (`code-wildlife.html`)
- An ink page context (`page-ink`) so a Personal project can use the project page kit; version lists, code blocks and big-number rows for it
- One design system for the whole site, written down in DESIGN.md (with the audit that led to it in docs/design-audit.md): `main.css` now holds every colour, the six font families and the type, space and corner scales; each project page's own palette moved there too, as a named voice
- Semesters 1 to 3 rebuilt on a shared project page kit: the same kicker, serif title, fact tiles, lead image, chapter nav and numbered chapters as the newer pages, on the site's paper and type. Their words and drawings are unchanged; Montserrat, Oswald, Lato and a dead request for Helvetica Neue are gone
- The book's progress bar on every project page and in the previous/next pager
- Each semester's bird from the book, large and faint behind the title of its project page
- A one-sheet design guide (`docs/design-guide.png`, redrawn with `deno task guide`)
- The design system written up as v1.0: grid, motion speeds, component states, accessibility checks, do / don't
- Grid and motion are named tokens; buttons have pressed and disabled states
- A separate guide for Personal work on the same foundations (`docs/design-personal.md`), including the shape of a future page per coding entry
- Fixes: script-made buttons no longer fall back to 13 px Arial; images no longer grow on hover

- Section cut is movable and turns: Plan, Section A or Section B, a slider to move it through the model, and Flip for the other half. The camera turns to face the cut and frames what's left, a thin outline in the semester colour marks the plane, and only the model is cut (the ground and shadows follow it)

- 3D models for Semesters 2 (Blue Canvas) and 3 (Urban Acupuncture), with the viewer now shared by every project page: a `model` entry in `site/_data/projects.json` plus `<!-- @include model -->`, and `deno task model semN file.3dm` makes the model and its poster (Rhino, then Blender, then a headless screenshot)
- Viewer: a Clay mode (a white card model with ink edges; the default for models with only layer colours), views framed to each model's actual silhouette, and Inside aimed at the building rather than its site

- The Reading Nook's SketchUp model on its page, in a three.js viewer: turn, zoom and move around it, jump to outside, inside and top views, cut a section through it, go full screen, or download the .glb. three.js (vendored) loads only on request. Models are converted with `tools/models/`

- A colour for each architecture semester, matching the book (Ink, Ember, Mauve, Olive, Lagoon, Red): a page edge on its homepage row and project page, its label and number, its reading-progress bar, a dot in the footer, and the accents inside each project page
- Professional map filled in from the project register: 156 projects across 19 atolls and 33 islands, with Greater Malé broken down by ward and Hulhumalé phase (`tools/data/professional.py`)
- Engineering and Architecture are separate sections again, Engineering first
- Coding shows three featured projects; the full story is behind "See the full story"
- Removed the phone tap test (`deno task tap-test` and its CI step)

## v1.5 (Tooling & versioning) · 2026-09-25

- Automatic version number at the bottom of every page, and this changelog
- One project list (`site/_data/projects.json`) drives the footer, the previous/next links and the
  checks; `sitemap.xml` is generated from the pages with dates from git
- Coding animations split into one file each, with their data in JSON and the scripts that produced
  it in `tools/data/`
- New checks: `deno task tap-test` (no invisible tappable links on phones), `deno task snapshot` and
  `deno task compare` (before/after comparison of every page), a placeholder report, WebP and image
  size rules, lint and formatting in CI, and a monthly broken-link check
- `deno task release` merges dev into main, pushes and waits for the deploy; `deno task images`
  converts images to WebP at most 2400 px
- Dated wording that would go stale ("this month", "today") replaced with fixed dates

## v1.4 (One academic timeline & a CSS rework) · 2026-09-25

- Academic is one timeline in date order: 2019 engineering start, Design 1, the engineering final
  semester, then Designs 2–6
- Design 6 is the final architecture semester: social housing for Malé, "To be known is to be loved"
- `main.css` rebuilt on semantic colour tokens; dark areas redefine the tokens instead of overriding
  each component; shared patterns defined once
- The Titanic animation shows how each model splits passengers before the scores
- Fixed: hidden mobile menu links could be tapped invisibly over the page
- Wildlife Illustrated told through its own changelog; ventilation checker described properly

## v1.3 (The coding story) · 2026-09-25

- Coding became an animated, narrative timeline: 19 entries from the 2021 manga archiver to this
  site, each with an animation drawn from real data where there is some
- Wikimedia Commons credit for the Maldives base map; study years on every project

## v1.2 (Academic, Professional, Personal) · 2026-09-25

- Homepage regrouped into Academic, Professional and Personal after lecturer feedback
- Professional work as a map of the Maldives with project counts per atoll (placeholder)
- Wildlife renamed Illustrations; the Personal group is one continuous dark band

## v1.1 (Build step & checks) · 2026-09-25

- Navbar and footer moved into shared partials, stamped in by a small Deno build
- Repo reorganised; CI builds and checks every push (links, images, anchors, metadata)

## v1.0 (Restored & redesigned) · 2026-09-24

- Restored the original static site after the abandoned rewrite, then redesigned it
- Added Design 4 (Measured Embrace) and Design 5 with a live Tumblr process journal
- Featured Wildlife Illustrated on the homepage with live drawing progress

## v0.4 (The rewrite that wasn't) · 2026-07-06

- Tried a Deno + Vite + Vue + Tailwind rewrite; abandoned before an MVP and archived as the
  `vue-rewrite-archive` tag

## v0.3 (Architecture projects) · 2025-06-13

- Pages for Designs 1–3, project cards on the homepage, and the CV

## v0.2 (Revamp) · 2025-03-14

- Major revamp of the first site, and housekeeping

## v0.1 (First site) · 2025-01-29

- First version: a placeholder homepage and a coding page with the ASCII sphere
- GitHub Pages deployment, after a lot of trial and error
