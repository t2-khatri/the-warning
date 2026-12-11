# Testing and evaluation

This file holds the testing evidence for the report section **Testing, Evaluation & Reflection** (15% of the marks). The rubric's top band asks for "rigorous, evidence-led testing and iteration". In practice that means: test, record what you found, change something because of it, and show the before and after.

Save screenshots into `evidence/` and refer to them here.

---

## 1. Automated accessibility audit (already run)

**Run by:** Claude (AI), 28 Sep 2026, using axe-core 4.10.2 in headless Chrome, testing WCAG 2.1 A and AA plus best-practice rules. Each page was tested with normal motion and with reduced motion switched on.

| Page | First run | Fix | Second run |
|---|---|---|---|
| `index.html` | 1 issue: white text on red "Main cause" tags had contrast 3.83:1 (needs 4.5:1) | Darkened the red to `#b3321f` (6.19:1) | 0 issues |
| `explore.html` | 1 issue: the top notice and the data section sat outside page landmarks | Wrapped the notice in `<header>`; labelled the data section | 0 issues |

**Keyboard-only test (also run by Claude):** every control was reachable with Tab in a logical order. The timeline slider moved with arrow keys. The gauge details popup opened with Enter, took focus, and closed with Escape. Found and fixed: focus did not return to the button after the popup closed.

**Your job:** re-run these yourself so the evidence is yours, and add rows below.

| Date | Tool | Page | Result | Screenshot |
|---|---|---|---|---|
| | Lighthouse (Chrome DevTools, Accessibility score) | index.html | | |
| | Lighthouse | explore.html | | |
| | WAVE browser extension | index.html | | |
| | WAVE | explore.html | | |
| | Screen reader (NVDA on Windows or VoiceOver on Mac) | explore.html | | |

Automated tools catch roughly a third of real accessibility problems, so the screen reader and user tests matter more.

---


---

## v4 tests run by the AI (9 Oct 2026)

| Test | Result | Change made |
|---|---|---|
| `check.html` on localhost | All checks pass: libraries, temperature data (101 years, 1925–2025), Bagmati and Avon history, forecast, weather | — |
| Story at 1280×800 | Hero matches Figma Page 01; stripes draw year by year, ending at 2025 +1.40 °C with data-calculated captions | Pinned section was taller than the screen; resized |
| Story at 375×812 (phone) | Page was 415 px wide: sideways scrolling (v3 bug, laptop base) | Clipped; now 375 px |
| Phone menu | Opens and closes, `aria-expanded` updates, Escape closes | — |
| Stripes on phone | Caption overlapped the table button | Fixed |
| Explorer | Panel text pale (markup error) | Fixed the tag |
| Explorer river switch | Water and timeline turn orange for the Bagmati and blue for the Avon; risk lines purple | — |
| Caching | 3 API responses stored in `sessionStorage`; switching back uses them | — |
| Console | No errors on either page | — |
| Screenshots for the design boards (9 Oct) | Bold subheadings invisible (white on light background) | `.subhead` colour fixed |
| Figma pages 03–15 rebuild (9 Oct) | All step triggers match their sections after reordering; no JavaScript errors; phone width 390 px with no sideways scroll | — |
| Decade table (9 Oct) | 1920s average showed "−0.00 °C" (negative zero after rounding) | `fmt()` rounds first, then picks the sign |
| Scroll trigger positions vs section positions (9 Oct) | Triggers below the stripes were 1,382 px too early: phone showed the Avon next to Bagmati text | `refreshPriority: 1`; all four step triggers and the laptop trigger now match exactly |

**Still yours to run:** axe or Lighthouse on both pages with the new palette, keyboard-only walkthrough, Safari and Firefox, a real phone, reduced-motion mode, and user tests (the Bagmati/Avon colour pairing is chosen for colour-blind users; ask a tester if they can tell them apart).

## Accessibility audit after the palette and Figma changes (AI, 9 Oct 2026)

**Tool:** axe-core 4.10.2 in Chrome, rules for WCAG 2.0/2.1/2.2 A and AA plus best practice. The story page was scrolled top to bottom first so every fade-in had run (otherwise hidden text gives false contrast results).

| Page | First run | Fix | Second run |
|---|---|---|---|
| Story | **Contrast (serious, 9 elements):** inactive steps in the 26 August timeline were faded to 22% opacity, 1.55:1 | Inactive steps use slate text (5.0:1) instead of transparency | 0 violations |
| Story | **Heading order (moderate):** Part 2 fact cards used h4 straight after an h2 | Changed to h3 (same look) | 0 |
| Story | Needs review: `aria-label` on the big-number paragraphs isn't allowed | Hidden sentence for screen readers ("432 parts per million"); the animated digits are hidden from them | 0 |
| Explore | **aria-allowed-attr (critical):** `aria-pressed` was added to `<html>` | Bug from the palette change: `data-river` on `<html>` matched the river-button selector. Selector now `button[data-river]` (also stops a stray click handler on the whole page) | 0 violations |
| Check | — | — | 0 violations |

Contrast checked by hand where axe can't measure (SVG text on device screens, text over the 3D view): lowest text pair is Avon blue on paper at **4.81:1**; white on violet 5.21:1; lavender on the night screen 7.36:1. All pass AA. The stripes data button now has a slate border (5:1) so its edge is visible.

**Keyboard-only test (AI):**

| Check | Result |
|---|---|
| Tab order, story page | Skip link → logo → Story / Research / Explore → stripes data button → in-story links → closing links → sources. Logical; **every stop has a visible focus outline** |
| Tab order, explorer | Skip link → header → disclaimer links → back link → Bagmati / Avon → Replay → About the gauge rings → links → Play → day slider → data sources. Logical, all visible |
| Stripes data button, Enter | Opens the decade table; `aria-expanded` changes to true |
| **Story skip link** | **Bug:** scrolled but left focus at the top (smooth scrolling cancelled the browser's jump). **Fixed:** focus now moves to the target; the next Tab lands in the story. Same fix for the Research link |
| Explorer river buttons, Play, slider (arrow keys) | All work; `aria-pressed` updates; slider moves one day per arrow press |
| Gauge-rings dialog | Enter opens it and focus moves to Close; Escape closes it and focus returns to the button |
| Explorer skip link | Next Tab lands inside the data section |
| Phone menu (390 px) | Enter opens it; Tab reaches the links; Escape closes it and focus returns to Menu |

**Known limit:** the houses and gauge in the 3D view can only be clicked with a mouse. Keyboard and screen-reader users get the same information from the status panel, the "About the gauge rings" button and the data table. Mention this in your evaluation.

**Still yours:** a real screen reader (VoiceOver: Cmd+F5) and Lighthouse in your own Chrome.

## 2. System check log

Open `check.html` on the live site. Record each run.

| Date | Where (local / live link) | Passed | Warnings | Failed | Notes / action taken |
|---|---|---|---|---|---|
| | | | | | |

---

## 3. Browser and device testing

| Device | Browser | Story scrolls smoothly | 3D explorer works | Live data loads | Problems found |
|---|---|---|---|---|---|
| Laptop | Chrome | | | | |
| Laptop | Firefox | | | | |
| Laptop / Mac | Safari | | | | |
| Phone | Chrome (Android) or Safari (iPhone) | | | | |
| Tablet | any | | | | |
| Laptop | Chrome with reduced motion on | | | | |

To switch on reduced motion: Windows Settings, Accessibility, Visual effects, Animation effects off. Mac System Settings, Accessibility, Display, Reduce motion.

---

## 4. User testing (the most valuable evidence)

**Who:** 3 to 5 people from your audience (UK students, ideally including someone from the Nepali community). Classmates count.

**Ethics:** keep it informal and anonymous. Refer to people as P1, P2 and so on, collect no personal data, and ask permission before screenshots. Check with your tutor whether module guidance says anything more.

**Script (about 10 minutes each).** Say: *"I'm testing the website, not you. Please think aloud as you go. There are no wrong answers."* Then give these tasks without helping:

1. Scroll through the story. Afterwards: *"In one sentence, what was the story about?"*
2. Go to the explorer. *"Is the Bagmati in more or less danger than normal today?"*
3. *"Find out whether a high flow is forecast in the next two weeks."*
4. *"Show me the biggest flood this river has had."*
5. *"Switch to the Avon. What is different about how it floods?"*

Finish with: *"What confused you? What would you change? Would you trust this site for a real warning?"* The last question tests whether the disclaimer is working.

**Observations**

| Participant | Task | Completed? (yes / with help / no) | What they did or said | Problem found |
|---|---|---|---|---|
| P1 | 1 | | | |
| P1 | 2 | | | |

**Changes made because of testing** (this table is what earns the higher marks)

| Problem | Seen by | Change I made | Commit / screenshot | Did it fix it? |
|---|---|---|---|---|
| | | | | |

Retest at least one change with a new person to show the iteration worked.

---

## 5. Writing the report section (about 200 to 250 words)

These are prompts to write from, not text to copy. Use your own words and your own results.

- **How you tested:** name the methods (automated audit, keyboard, browsers and devices, user tests with how many people).
- **What you found:** pick the two or three most important problems, including at least one from real users.
- **What you changed:** for each, the fix and the evidence it worked. Point to screenshots or commits.
- **Strengths:** what testing showed works well, with evidence.
- **Limitations:** be honest. For example: river flow is modelled, not measured; the buildings are illustrative; the risk thresholds are statistical, not official; much of the starting code was AI-generated.
- **Future development:** two or three realistic next steps, linked to what testing revealed.

Say clearly which tests the AI ran and which you ran yourself.

## Phone test (AI, 19 Oct 2026)

**Tool:** headless Chrome with phone emulation (touch on) at **390 × 844** (iPhone 12–15 size) and **360 × 740** (small Android), then axe-core 4.10.2 at 390 px. Screenshots of every story section and the explorer were checked by eye.

| Check | Before | After |
|---|---|---|
| Sideways scroll | Story: none. Explorer at 360 px: **380 px wide** | None on either page at either width |
| Tap targets under 44 px (not counting links inside sentences) | Logo 21 px tall, footer links 23 px, skip links 24–29 px, day slider 16 px | All 44 px or more |
| Smallest text | 12 px (alert times, status labels, tags, explorer legend and hint) | About 13 px |
| Map labels ("Bristol and the Avon") | About 9 px on screen | About 15 px |
| "Every flood is data first" cards | Ran off the right edge | All on screen (some overlap, as in the design) |
| 3D view, one-finger swipe | Page did not scroll | Page scrolls |
| 3D view, two-finger pinch | — | Zooms the 3D camera; the page itself does not zoom |
| axe, story page | — | 0 violations |
| axe, explorer | 1 serious: data table not reachable by keyboard | 0 violations |
| Desktop (1440 × 900) | — | Unchanged |

**Known compromise:** on narrow screens (phones, or a desktop window zoomed to 200% or more) the explorer's timeline is shown straight after today's status, but keyboard Tab reaches it after the Replay and gauge-rings buttons, as on desktop. Everything is still reachable in a sensible order.

**Still yours to run:** a real iPhone (Safari) and a real Android phone, both pages, including the two-finger gesture and the menu.

## Simulate page and the two simulations (AI, 19 Oct 2026)

**Tool:** headless Chrome on a local server, at 1440 × 900, 768, 640, 390 × 844 and 360 × 740 (phone emulation, touch on), then axe-core 4.10.2.

| Check | Result |
|---|---|
| Sideways scroll on `simulate.html` | None at any width |
| Phone menu with four links (390 px) | Opens below the header; Story, Research, Explore and Simulate all 44 px tall |
| Header with the new Simulate link on `explore.html` and `index.html` at 620 px (just above the phone menu) | Fits on one line, no sideways scroll |
| axe, `simulate.html` at 1440 and 390 px | 0 violations |
| Keyboard order | Skip link → logo → menu → Open Ashford Works → Open Carbon Blanket → links in the notes → footer |
| Both simulations load (`simulations/`) | Yes, on desktop and at 390 px |
| Console, Carbon Blanket | **First run: an error on the first frame** (negative time step). Fixed; now no errors |
| Console, Ashford Works | No errors (same time-step fix applied) |
| "← All simulations" link | Fits in the top-left panel on phones; returns to `simulate.html` |

**Still yours to run:** open both simulations on your own phone and laptop; check they run smoothly and the sound works.

## Final week tests (AI, 7 to 11 December 2026)

Run in an automated Chromium browser at 1440 × 900 and 390 × 844, on the English and Nepali Story and Explore pages and both simulations.

| Test | Before | After |
|---|---|---|
| Bagmati data point checked against the GloFAS grid | Small stream, Sept 2024 flood showed 112 m³/s | Chobhar, flood shows about 705 m³/s |
| Body text contrast, red on yellow | #FF0000, 3.5:1 (fails 4.5:1) | #B00000, 6.5:1 |
| Graphic contrast, Bagmati line | #F304FF, 2.95:1 (fails 3:1) | #EC04F8, 3.1:1 |
| Frame rate while scrolling the river scene | About 27 fps | About 38 fps |
| Bagmati colour on toggle, big number and labels | Missing because of a `##AA3939` typo | Showing |
| Live data blocked on purpose | n/a | Dashboard shows saved 7 Dec data with a note explaining it |
| JavaScript errors, all pages, both sizes (11 Dec) | n/a | None |
| Broken local links or file-name case mistakes (11 Dec) | n/a | None |
| Sideways scrolling on phone (11 Dec) | n/a | None |
| Phone menu | Opened below the bottom of the screen | Fixed |
| Story libraries (11 Dec) | GSAP, ScrollTrigger and Lenis loaded from CDNs | Saved in `js/vendor/` |

Not yet done:

- user test with three to five people (see section 4)
- Lighthouse and axe rerun on the new colours
- check in real Safari and Firefox and on my own phone, including the Google fonts
- Nepali speaker to read the Nepali pages
