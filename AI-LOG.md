# AI-assisted development log

The brief asks for transparent documentation of AI use, with evidence of prompts, outputs, changes and testing. **Fill in the "What I checked, changed or rejected" column yourself.** That column is what shows ownership in the marking (Development Process & AI Use, 10%).

| Date | My prompt (short) | What the AI produced | What I checked, changed or rejected | Evidence |
|---|---|---|---|---|
| 28 Sep 2026 | Starter prototype for a flood comparison of the Bagmati and the Avon | v1 to v3: explorer (`explore.html`, `js/data.js`, `js/scene.js`, `js/main.js`), scrolling story (`index.html`, `js/story.js`), `check.html` | TODO | v1, v2, v3 folders |
| 9 Oct 2026 | "Read the brief and write a detailed prompt to build the website" | `BUILD-PROMPT.md` (one folder up): brief summary, marking criteria, page-by-page spec, accessibility, testing and documentation rules | TODO | `../BUILD-PROMPT.md` |
| 9 Oct 2026 | "Update the v3 project" using that prompt (built in v4; v3 kept unchanged) | **Hero** rewritten to match my Figma Page 01: two notifications (2024 advisory, 2026 flood alert) and the headline "Three days' warning. Then thirty-eight minutes." | TODO: read the Kathmandu Post source myself | `index.html` section 1 |
| | | AI **checked the 38-minute fact** before using it: glacier collapse 08:37 and text alerts 09:15 on 26 Aug 2026, on the **Trishuli**, not the Bagmati, so the text names the Trishuli | TODO | footer sources |
| | | **Warming stripes** section (Figma Page 02): `js/stripes.js` draws 101 stripes on a canvas as you scroll; captions are calculated from the data, not typed in; table alternative | TODO | `js/stripes.js`, `data/temperature.json` |
| | | **Data:** downloaded NASA GISTEMP v4 (`data/GLB.Ts+dSST.csv`) and converted it to `data/temperature.json`, re-based from 1951–1980 to the 1880–1900 average (see the note in the JSON) | TODO: check two or three values against NASA's site | `data/` |
| | | **Shared header** with Story · Research · Explore and an accessible phone menu (`css/nav.css`, `js/nav.js`) | TODO | both pages |
| | | **Explorer reliability:** API responses cached in `sessionStorage`; 3D rendering pauses when the tab is hidden | TODO | `js/data.js` `getJSON()`, `js/scene.js` constructor |
| | | `check.html`: new check for the temperature file | TODO | `check.html` |
| 9 Oct 2026 | "Use this as a colour palette" (my `two-rivers-colour-palette.xlsx`) | Whole site recoloured: warm paper background, deep ink text, **one colour per river** (Avon blue, Bagmati orange, dark orange for text), **purple risk scale** in the explorer and on warning elements, night-river background behind the 3D scene. The water in 3D and the timeline line change colour with the selected river | TODO | `css/story.css`, `css/style.css`, `css/nav.css`, `js/story.js`, `js/scene.js`, `js/main.js` |
| 9 Oct 2026 | "Create the same design in Figma, divided into pages, explaining the code for someone who doesn't code" | 16 design boards (`figma-boards/png/`) built from 28 real screenshots; every code snippet copied from the real files with line numbers. Claude couldn't write into Figma (View seat on the Starter plan), so the boards are images to drag in | TODO | `figma-boards/` |
| 9 Oct 2026 | "Match the site to Figma pages 03–15" | Exported the 15 Figma frames at full size (`figma-design/`), compared each with the site, and rebuilt the story in the Figma order: decade table and data credit under the stripes; **432 ppm** CO₂; **Part 2 "The roof of the world is melting"** (2×, four fact cards, 2100); map moved, with a glacier-collapse marker; Part 3–5 labels; "Warning" moved after the example alerts; "Meanwhile, in England"; **Part 4 "Then came 26 August 2026"** (08:37 → 09:15 timeline, aftermath, headteacher, attribution); new closing; 11 new sources. **Every new fact was checked with web searches first; three Figma statements were corrected** (see below) | TODO | `index.html`, `css/story.css`, `js/story.js`, `js/stripes.js` |
| 19 Oct 2026 | "Use this symbol after the two pop-up messages in the phone" (a stock skull-and-crossbones "no" sign as reference) | A danger symbol drawn from scratch in SVG (circles, lines, a rounded rectangle; not the stock image) on a paper-coloured badge so it shows on the red screen. It pops in with a small spin after the flood alert; with reduced motion it only fades in | TODO: decide if a crossed-out skull ("no danger") says what you mean, or remove the red slash for "danger to life" | `index.html` hero phone, `css/story.css` `.hero-symbol`, `js/story.js` hero timeline |
| 19 Oct 2026 | "After the two messages, put the danger symbol in the middle of the screen with interactive motion, and the text WARNING below it" | A **warning takeover**: a dark red, blurred veil covers the screen after the flood alert; the symbol spins into the middle and "WARNING" (Anton) rises in underneath. **Interactive:** a siren-like ring pulses out from the symbol, the symbol leans towards the mouse or finger, and clicking or tapping the phone makes it shake and flashes "WARNING". With reduced motion it only fades in, with no pulse or movement. Tested at desktop and 375 px phone width, no console errors | TODO | `index.html` `.hero-warning`, `css/story.css`, `js/story.js` `startWarningMotion()` |
| 19 Oct 2026 | "Make it more mobile-friendly, because it's especially for mobile users" | AI first audited both pages at 390 px and 360 px phone widths (sideways scroll, tap-target sizes, text sizes, screenshots of every section), then fixed what it found. **Explorer:** the page no longer scrolls sideways on small phones; new phone order: river buttons → 3D view → today's status → timeline → the rest; **one finger scrolls the page, two fingers turn and zoom the 3D view** (before, a thumb on the 3D view got stuck); the touch hint says so; the day slider is a full 44 px tall; bigger legend and labels; the data table can be scrolled with the keyboard. **Story:** bigger map place names and dots; the floating cards in "Every flood is data first" stay on screen; larger "two rivers" phone; 44 px tap areas for the header and footer links and both skip links; no text under about 13 px on phones; pinned sections use `svh` so the iPhone address bar no longer cuts them off; iPhones don't enlarge text in landscape. Desktop layout unchanged | TODO: try it on your own phone (both pages); decide if you like the new explorer order | `css/style.css` (860 px block), `css/story.css` ("Mobile refinements"), `css/nav.css`, `js/scene.js` (touch lines after `autoRotateSpeed`), `js/main.js` (touch hint), `explore.html` (`.table-wrap`), `TESTING.md` |
| 19 Oct 2026 | "Make a separate page in the Two Rivers website" for my two simulations, **Ashford Works** (factory pollution) and **Carbon Blanket** (coal, CO₂ and trapped heat), pasted as two complete HTML files | A new **Simulate** page (`simulate.html`, styles in `css/simulate.css`) in the site's paper style: intro, one card per simulation with a preview picture, what to try and an Open button, notes on how to use them, how they link to the story, a "models, not measurements" disclaimer and credits. Each simulation **opens full screen on its own page** (`simulations/`), not inside the Simulate page, because they need the whole screen and the touch controls, and two 3D scenes on one page would be slow on phones. The two files are my code unchanged except: an "← All simulations" link back to the Simulate page, and a one-word bug fix (below). **Simulate** added to the menu on the story and the explorer, and "Simulations" to the story's footer. Preview pictures made by screenshotting each simulation at level 3 with the panels hidden. Tested at 1440, 768, 640, 390 and 360 px: no sideways scroll, phone menu works, axe 0 violations, both simulations load with no console errors and the back link works | TODO: decide whether the lede and card wording say what you mean; check you're happy with the "THE WARNING" logo on this page (the explorer still says "Two Rivers, One Climate") | `simulate.html`, `css/simulate.css`, `simulations/`, `assets/sim-*.jpg`, `index.html` and `explore.html` (menu), `TESTING.md` |

## Where the AI departed from the prompt (and why)

- **CSS was not split into four files** (tokens / base / story / explore), as `BUILD-PROMPT.md` asked. Restructuring working CSS adds risk without a visible benefit; the palette tokens sit at the top of `story.css` and `style.css` instead.
- **The temperature baseline is 1880–1900, not 1850–1900.** NASA's record starts in 1880, so 1850–1900 can't be calculated from it. The page says "above the 1880–1900 average".
- **The warming stripes keep their scientific blue-to-red colours**, not the site palette, because in that chart the colours carry the data.
- **The palette replaces the dark look of the Figma screenshots.** The phone and laptop mock-ups keep dark screens (night river `#0F1A22`) so they still read as devices.

## Figma text the AI changed because the sources said something different

| Figma said | Sources say | Site now says |
|---|---|---|
| "Seismometers … the signal does not look like an earthquake, so no alert goes out" | World Weather Attribution: early readings *looked like* an earthquake | "Seismometers pick up the shock, but at first it looks like an earthquake" |
| Headteacher "evacuated about 900 children ten minutes before the water reached his school" | BBC interview: four warnings around 09:10; he said that ten minutes later they would not have survived | Reworded to match the interview |
| "+20 m a decade: the snowline" | The 2023 paper measures the equilibrium-line altitude, not the snowline | Card renamed "Ice line" and explained |
| "More than 1,400 people were killed" | AP, 7 Oct 2026: at least 1,455 dead, 5,285 missing | Exact figure and date given |
| Stripes credit: HadCRUT5 (1850–1900 baseline) | The site uses NASA GISTEMP (1880–1900), which was already downloaded | Credit line names NASA GISTEMP; ask Claude if you want HadCRUT5 instead |

**Still to verify yourself:** "Nepal produces a tiny share of the world's emissions" has no source on the page yet. The 0.03 °C a year figure is only confirmed through a secondary source (AntarcticGlaciers.org citing Thakuri et al., 2019).

## Problems the AI found and fixed while testing (evidence for the report)

| Problem | Fix |
|---|---|
| A stray `</header>` tag on the explorer put the whole app inside the disclaimer bar, so the panel text turned pale | Corrected the markup; the disclaimer is now an `<aside aria-label="Disclaimer">` landmark |
| On a 375 px phone the page scrolled sideways (415 px wide). Cause: the laptop base in "How a warning is made" is 6% wider than its section (this bug was already in v3) | `overflow-x: clip` on that section (not `hidden`, which would break the sticky laptop) |
| The pinned stripes section was taller than the screen, so the title slid under the header | Smaller sizes inside the pinned section; pin starts at the top of the screen |
| On phones the last stripes caption overlapped the table button | Flex items set not to shrink; smaller text on phones |
| v3's old header link styles overrode the new header | Removed them from `story.css` |
| The bold subheadings ("A warning only works if…", the SDG intro, "Who gets warned first?") were **white text on the new light background**: invisible. Found in the screenshots for the design boards | `.subhead` now uses the ink colour |
| **Every scroll animation below the warming stripes fired about 1,380 px too early** (wrong phone screen beside the text, laptop chart out of step). Cause: the stripes pin is created after story.js has measured the later sections, because it waits for the data to load. Found while checking the design-board screenshots | `refreshPriority: 1` on the stripes ScrollTrigger in `js/stripes.js`, GSAP's documented fix; checked that each step's trigger now matches its position exactly |
| **Explorer on a 360 px phone was 380 px wide** (sideways scroll). Cause: the layout grid column couldn't shrink below its widest content | Phone layout changed to a single column (flex), so nothing is wider than the screen |
| **A finger on the 3D view couldn't scroll the page** (the 3D controls took every touch), and the 3D view fills half the phone screen | One finger scrolls; two fingers turn and zoom (tested: a one-finger swipe scrolled 302 px; a pinch zoomed the 3D camera, not the page) |
| On phones the data table scrolls sideways but keyboard users couldn't reach it (axe: `scrollable-region-focusable`, serious) | The table box can now be focused with Tab and is announced with the table's caption |
| **Carbon Blanket threw an error on its first frame** (`Cannot read properties of undefined (reading 'x')` in the steam animation). Cause: Chrome's first frame time (180 ms) was from *before* the scene finished building (about 1,340 ms), so the time step came out negative (about −1.1 s) and the steam path was asked for a point before its start. The error was caught, so it was invisible, but it was in the console on every load | The time step can no longer go below zero (`Math.max(0, …)`). The same line in Ashford Works had the same problem without an error, so it got the same fix. Re-tested: no console errors in either simulation |
| **White backgrounds clashed with the sky-blue page colour** (cards, map frame, alert cards, profile SVG, fragment overlays all showed as pure white `#FFFFFF` against the `#98dbef` page background) | Changed `--night-2` from `#FFFFFF` to `#D6EEFA` (sky blue-white); replaced all inline `#fff` and `#F6F4EF` background references in `story.css` with `var(--night-2)` or matching rgba values, so all raised elements now use a consistent sky blue-white that complements the page colour. Per Figma design node 6-9. | TODO |

## 2026-11-30 — Bubble animation intro page
**Task:** Create animated bubble intro for the flood-risk dashboard data points.

**Created:** `bubble.html` (now kept as an early prototype in `evidence/prototypes/bubble-intro.html`) — standalone animated intro page  
**What it does:**
- 10 data-point "bubbles" (Rain Gauge, River Level, Road, Schools, Flood Alert, Your Area, Satellite Image, Soil, Forecast, Message) each pop in with a spring bounce animation, staggered 120ms apart
- Bubbles float gently with a drift keyframe animation (offset delays so they move out of sync)
- Clicking any bubble triggers a split-screen: left panel collapses to 50%, right detail panel slides in from the right
- Each detail panel has a label, title (red = alert, dark = neutral), explanatory body text, and a stat block
- Closing the panel (✕ button or Escape key) restores full-width bubble field
- Dot-grid background texture on the yellow field for depth
- Headline "Every flood is data first." fades in after all bubbles have appeared

**Tools:** Vanilla JS + CSS animations only (no dependencies)

## 7 to 11 December 2026: final week

Fill in the "What I checked, changed or rejected" column yourself before submitting.

| Date | My prompt (short) | What the AI produced | What I checked, changed or rejected | Evidence |
|---|---|---|---|---|
| 7 Dec | Write a research report that checks the site against the brief and marking criteria | Research report in Claude Docs with UWE Harvard references and a chart-by-chart table of real versus illustrative data. It found five problems: GitHub behind my files, Bagmati on the wrong river, red text failing contrast, "official" levels overclaimed, old Avon notes | TODO | Research report (Claude Docs) |
| 7 Dec | Combine Explore and Simulate into one Explore page | Menu cut to Story and Explore, simulations moved inside Explore, `simulate.html` now forwards there, 3D valley removed from the dashboard | TODO | Commit da4f554 |
| 7 Dec | Fix the Bagmati data, the red text and the lag in the river scene | Tested 20 grid points and moved the Bagmati to Chobhar (27.675, 85.275): Sept 2024 peak now about 705 m³/s instead of 112. Red changed from #FF0000 to #B00000 (3.5:1 to 6.5:1). Blur replaced with gradients and off-screen animation paused (about 27 to 38 fps) | TODO | Commit 9406f44 |
| 7 to 9 Dec | Improve the dashboard against the marking criteria | Saved 30 years of real GloFAS and Open-Meteo data as a fallback (`data/saved-rivers.js`), Three.js chart of every flood year (`js/peaks3d.js`), "What three floods cost" section, event links, river gauge, first-visit guide | TODO | Commit 62de976 |
| 9 Dec | New animations, a better menu and the Nepali dashboard | Card burst and line animation, MacBook-style laptop, "Warning" title with rising water, bigger menu with a नेपाली button, phone menu fix, full Nepali dashboard (`explore-ne.html`, `js/i18n.js`) | TODO: Nepali text was machine-translated, get it checked | Commit 62de976 |
| 10 Dec | Fix the missing Bagmati colour and the dashboard wording | Fixed the `##AA3939` CSS typo, Bagmati magenta #F304FF to #EC04F8 (2.95:1 to 3.1:1), "official warning levels" changed to "model-based" in English and Nepali, footer date, leftover Avon variable removed | TODO | Commit 7a10124 |
| 11 Dec | Check the site is ready to submit and make the last fixes | Saved GSAP, ScrollTrigger and Lenis inside `js/vendor/` so the story no longer depends on outside servers, pointed `check.html` at the saved libraries, fixed the first-visit guide wording for phones, moved the old bubble page into `evidence/prototypes/` | TODO | This commit |

Design changes were made and tracked in Figma alongside the code: https://www.figma.com/design/grqVL9L0HAusLVzPBwObsS/Two-Rivers--One-Climate?node-id=9-18
