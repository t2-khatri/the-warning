# Development & Reflection Report: outline (700–1,000 words)

The headings and prompts are guidance. **Write every sentence yourself**; the marks for concept, testing and reflection depend on your own thinking. Aim for about 950 words. The reference list doesn't count towards the total (check UWE's word count policy).

| Section | Words | Marks it feeds |
|---|---|---|
| 1. Project idea & research | ~250 | Concept, Research & Design Development (20%) |
| 2. Technologies & development | ~250 | Technical Implementation (30%), Interaction & UX (25%) |
| 3. AI-assisted development | ~200 | Development Process, AI Use & Reflection (10%) |
| 4. Testing, evaluation & reflection | ~250 | Testing, Evaluation & Iteration (15%) |

**Front matter:** title, your name and student number, module code, the **live link** and the **repository link**.

---

## 1. Project idea & research (~250 words)

**Answer these:**
- What is the artefact, in one sentence? (A scrolling data story plus a live 3D explorer comparing flooding on the Bagmati and the Avon.)
- Who is it for, and why does this matter to *you*? (Your personal link to Nepal and Bristol.)
- What question does it ask? Why "three days versus 38 minutes"?
- Which SDGs, and how does the site respond to each (13.1, 13.3, 11.5, 17.18)?
- What existing work inspired it? Name two or three: scrollytelling (The Pudding, Reuters Graphics), Ed Hawkins' warming stripes, the Environment Agency's "Check for flooding". What did you take from each?
- How did the design develop? Figma pages → palette spreadsheet → five-part structure.

**Evidence:**
- *Figure 1:* Figma Page 01 (`figma-design/page-01.png`) next to the built hero (`figma-boards/screens/story-01-hero.png`).
- *Figure 2:* your colour palette and its reasoning (`two-rivers-colour-palette.xlsx`, "Why this palette" tab).

**Cite:** Poudel (2026), Hawkins (2018), United Nations (no date), ICIMOD (2026).

---

## 2. Technologies & development (~250 words)

**Answer these:**
- Why plain HTML/CSS/JavaScript, with no framework? (Static hosting, and code you can explain.)
- Which module areas, and why each one serves the purpose (not just ticks a box)?
  - **JavaScript interaction:** river switch, timeline, replay, decade table.
  - **Interactive 3D (Three.js):** water rising with real river flow.
  - **Animation (GSAP, ScrollTrigger):** pacing the story one idea at a time.
  - **Creative/generative coding:** warming stripes drawn from NASA data.
  - **UX & accessibility:** table alternatives, keyboard, reduced motion.
- How does live data work? Open-Meteo/GloFAS and the Environment Agency, the sample-data fallback, and session caching.
- One decision you'd explain to a marker, e.g. risk compared with *each river's own* history (95th and 99th percentiles), or one colour per river for colour-blind users.

**Evidence:**
- *Figure 3:* the explorer, Bagmati versus Avon (`screens/explore-01-bagmati.png`, `explore-02-avon.png`).
- *Figure 4:* a short code extract you can explain, e.g. `colourFor()` in `js/stripes.js` or `riskLevel()` in `js/data.js`. The Figma boards show you where they are.
- *Figure 5:* version history v1 → v2 → v3 → v4 (folder list or commit list).

**Cite:** GISTEMP Team (2026), Open-Meteo (2026), Environment Agency (2026), GreenSock (2024), Three.js authors (2021).

---

## 3. AI-assisted development (~200 words)

**Answer these:**
- Which tool, for what? (Claude, via Claude Code: prototypes, the build prompt, the Figma-matched rebuild, testing.)
- How did you *direct* it? Mention `BUILD-PROMPT.md`: rules like "never invent facts", "plan first", "comment for a learner".
- What did you check, change or reject? Use your filled-in `AI-LOG.md` column. This is where ownership marks come from.
- Show critical evaluation: the AI corrected facts in your own Figma design (seismometer claim, headteacher wording, "snowline"). How did you verify them?
- What did *you* change in the code yourself?
- Limits: what AI can't test (real users, screen readers, real devices).

**Evidence:**
- *Figure 6:* an extract of the AI log table, with your own column filled in.
- *Figure 7:* the "Figma text the AI changed" table from `AI-LOG.md`.
- *Appendix:* selected prompts, if UWE guidance asks for them.

**Cite:** Anthropic (2026).

---

## 4. Testing, evaluation & reflection (~250 words)

**Answer these:**
- How did you test? Name the methods: system check page, axe audit, keyboard-only, phone sizes, browsers, **your user tests (3–5 people)**.
- Name the two or three most important problems found, and what changed because of them. Include at least one from real users. Good AI-found examples:
  - Scroll animations below the stripes fired about 1,380 px early (fixed with `refreshPriority`).
  - Invisible white subheadings after the palette change.
  - Timeline contrast at 1.55:1, fixed to 5:1.
  - The skip link didn't move keyboard focus.
- Strengths, with evidence: 0 axe violations, a live-data fallback, sourced facts.
- Limitations, honestly:
  - River flow is modelled, not measured.
  - Risk thresholds are statistical, not official.
  - The 3D houses can only be clicked with a mouse (the table is the alternative).
  - Much of the code started as AI output.
- Future development: two or three steps, linked to what testing showed (for example a Nepali version, or a separate research page).

**Evidence:**
- *Figure 8:* the axe before/after table (`TESTING.md`).
- *Figure 9:* your user-testing table and "changes made" table.
- *Figure 10:* a passing `check.html` screenshot from the **live** site, dated.
- *Figure 11:* phone screenshots (`screens/phone-0*.png`).

---

## Final checks
- [ ] 700–1,000 words (excluding the reference list)
- [ ] Every figure numbered, captioned and mentioned in the text
- [ ] Every in-text citation is in `REFERENCES.md`, with ⚠ CHECK items fixed
- [ ] Live link and repository link work in a private window
- [ ] Written in your own words; AI use stated clearly
