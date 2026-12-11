# The Warning

Creative & Physical Computing (UFCFLL-30-2), UWE Bristol 2026–27. CW1 Interactive Digital Artefact.

## New focus (30 November 2026)

The project is now called **The Warning**. It is about flood warnings and data visualisation of hazard impact: what causes a flood, who and what is at risk, what it damages, and what the data can and cannot show. The rain-fed Bagmati and the glacier-fed Trishuli stay as the two case studies. The name "Two Rivers, One Climate" is retired; the project folder keeps its old name so links and paths still work.

## Earlier notes

## Nepal-only update (16 November 2026)

After a Socratic review of the idea (`glacier-flood-website-socratic-review.md` in the project), the site now follows **two Nepali rivers** instead of comparing Nepal with Bristol: the rain-fed **Bagmati** (Kathmandu) and the glacier-fed **Trishuli** (Rasuwa to Devghat). Edited in place in v4. Older versions v1 to v3 were moved to the Bin on 16 Nov 2026.

What changed:

- **Story (`index.html`, `js/story.js`, `css/story.css`):**
  - Removed the River Avon, Bristol and England sections ("Meanwhile, in England", the UK half of "Side by side", the Bristol map, UK sources).
  - **New "Follow a river downhill" chapter:** a side-view drawing of a Himalayan river that lights up as you scroll: snow and ice, shrinking glacier, glacial lake, places downstream, monsoon rain.
  - **New Nepal map:** the Trishuli and Bagmati draw themselves from source to mouth, with Rasuwa, Nuwakot, Devghat, Kathmandu, the August 2026 collapse site and a 50 km scale bar.
  - **"Two rivers" phone story** now switches between the Bagmati (rain) and the Trishuli (ice, July 2025 glacial lake outburst).
  - **New "What does a warning tell you?" section:** separates long-term change from official warnings, and *alert sent* from *alert received* and *water arrives*.
  - **New "Is climate change causing more floods?" section:** explains why a rising flood count is not proof on its own (hazard, exposure, counting) and shows what the evidence does say (DHM 1971–2014 trend, ICIMOD 65% faster glacier loss, WWA 2024 and 2026 attribution).
  - New facts checked against their sources on 16 Nov 2026: DHM +0.056 °C/year maximum temperature 1971–2014; ICIMOD 65% faster 2011–2020; WWA ~10% more intense 2024 rainfall; 25 stations with new 24-hour records on 28 Sep 2024.
- **Explorer (`explore.html`, `js/data.js`, `js/main.js`, `css/style.css`):** the Avon is replaced by the Trishuli at Trishuli Bazar (GloFAS cell 27.925, 85.125, checked: median about 57 m³/s, monsoon peaks near 900 m³/s). The Environment Agency gauge code was removed. River colours: Bagmati orange `#C8691C`, Trishuli glacier teal `#17697A`.
- **`check.html`:** checks both Nepali rivers; the Environment Agency check was removed.

## Version 4 (9 October 2026)

v4 was built from v3. What changed on 9 October:

- **New hero** matching the Figma Page 01 design: "Three days' warning. Then thirty-eight minutes." It contrasts the three-day advisory before the September 2024 Bagmati floods with the 38-minute text alerts after the August 2026 glacier collapse above the Trishuli River.
- **New "A century in a hundred stripes" section** (Figma Page 02): warming stripes drawn on a canvas as you scroll, from NASA GISTEMP data (`js/stripes.js`, `data/temperature.json`).
- **Shared header** on every page (Story · Research · Explore) with a phone menu.
- **Colour palette** from `two-rivers-colour-palette.xlsx`: warm paper background, one colour per river (Avon `#1F6FB2`, Bagmati `#C8691C` / `#A0521A` for text), a purple risk scale (`#EDE7F6` → `#4527A0`), and night river `#0F1A22` behind the 3D scene.
- **Explorer:** API responses cached for the session; 3D pauses when the tab is hidden; water and timeline take the selected river's colour.
- See `AI-LOG.md` for what the AI produced and `TESTING.md` for test results.

The site has three pages:

- `index.html`: a scrolling story (GSAP, ScrollTrigger, Lenis) about two Nepali rivers, the September 2024 Kathmandu floods and the August 2026 Trishuli glacier collapse, ending with a link to the explorer.
- `check.html`: a system check that tests every library and data source. See `DEPLOY.md` and `TESTING.md`.
- `explore.html`: an interactive 3D comparison of flood risk on Nepal's Bagmati River (Kathmandu) and Trishuli River (Nuwakot). It shows river flow, rainfall and wind, compares each day with 30 years of that river's history, gives an early warning from the 16-day forecast, and replays the biggest flow on record.

**Educational demonstration only. Not an official warning service.**

## Design in Figma

The design was changed and tracked in Figma alongside the code: https://www.figma.com/design/grqVL9L0HAusLVzPBwObsS/Two-Rivers--One-Climate?node-id=9-18

## Concept

- **SDGs:** 13 Climate Action (targets 13.1 and 13.3), 11 Sustainable Cities and Communities (11.5), 17 Partnerships for the Goals (17.18, open data). Explained on the site in the "goals behind this project" chapter of the story.
- **Audience:** the Nepali community, including Nepali people living in the UK, who want to keep track of what is happening to the rivers back home and understand why the floods keep getting worse. It also works for students and travellers who know very little about Nepal.
- **Purpose:** to show how much warning people get before a flood in Nepal, using the Bagmati (rain, three days of warning) and the Trishuli (glacier ice, a 38-minute alert), and to explain what causes these floods and the damage they do in a way that is easy to follow.

## How it meets the brief

| Requirement | Where it is |
|---|---|
| Meaningful JavaScript interaction | River switch, timeline scrubbing and playback, replay mode, clickable gauge and buildings, early-warning "Show that day" |
| Interactive 3D | `js/scene.js`: Three.js terrain, water that rises with flow, rain and clouds driven by the weather |
| Live data (week 6) | `js/data.js`: Open-Meteo flood and weather APIs |
| Animation / scrollytelling | `index.html` + `js/story.js`: pinned phone and laptop sections, river-journey profile, parallax, count-up, mask reveal, self-drawing river map |
| Creative / generative coding | `js/stripes.js`: warming stripes drawn from data as you scroll, with captions calculated from the data |
| SDG guidance | SDG chapter in `index.html`; SDG note in the explorer panel |
| Accessible and operational | `DEPLOY.md`, `check.html`; axe-core audit with 0 issues (see `TESTING.md`) |
| UX and accessibility | Status uses shape and text as well as colour, data table alternative, keyboard access, skip link, `prefers-reduced-motion`, responsive layout |

## Run it

Open the folder in VS Code and use the **Live Server** extension, or run `npx serve`. Opening `index.html` directly may also work. If the APIs cannot be reached, the site switches to generated sample data and says so on screen.

## Things to check before relying on the data

1. **River coordinates.** GloFAS uses a 5 km grid, so it may pick the wrong river. Open these in a browser and check the flows are sensible (both rivers should peak in July to September). If not, shift latitude or longitude by about 0.1 in `js/data.js`.
   - https://flood-api.open-meteo.com/v1/flood?latitude=27.675&longitude=85.275&daily=river_discharge&past_days=30 (Bagmati at Chobhar; moved from 27.70, 85.32 on 7 Dec 2026, which was a small stream)
   - https://flood-api.open-meteo.com/v1/flood?latitude=27.92&longitude=85.15&daily=river_discharge&past_days=30
2. **Record floods.** Research what happened on the record date each river shows. Is it a real event you can reference?

## Credits

- River flow: Open-Meteo Global Flood API, using GloFAS data from the Copernicus Emergency Management Service (CC BY 4.0).
- Rain and wind: Open-Meteo forecast API (CC BY 4.0).
- Three.js r128 and OrbitControls (MIT).
- GSAP 3.12.5 and ScrollTrigger (GreenSock standard licence, free to use). Lenis 1.1.13 (MIT).
- Anton typeface (SIL Open Font Licence).
- News and research sources for the story are listed in the footer of `index.html`. The main sources are listed in UWE Harvard style in my report.
- IBM Plex typeface (SIL Open Font Licence).
- Global temperature: NASA GISS Surface Temperature Analysis (GISTEMP v4), public domain. Re-based by this project to 1880–1900.
- Warming stripes design: Ed Hawkins, University of Reading (#ShowYourStripes), CC BY 4.0. Redrawn in code.
- 38-minute alert, 26 August 2026: Kathmandu Post, 2 September 2026.
- Colour palette: my own (`two-rivers-colour-palette.xlsx`), chosen for colour-blind-safe river colours and a separate risk scale.

## AI use log

Moved to `AI-LOG.md`.

## Dev log

| Date | What I tried | What broke / what I learned | Decision |
|---|---|---|---|
| 28 Sep 2026 | Week 1 workshop; chose Nepal + UK flood concept; generated starter prototype | | |
| 16 Nov 2026 | Socratic review of the idea (10 questions) | Comparing with Bristol diluted the Nepal story; flood counts can't prove climate change is the cause | Made the site Nepal-only (Bagmati and Trishuli); added evidence and warning sections |

## Ideas to develop (my own iterations)

- [ ] Verify coordinates and record-flood dates (see above)
- [ ] Check every fact in the story against its source (footer of `index.html`)
- [ ] Replace the illustrated phone screens with my own photos or drawings (with permission and credits)
- [ ] Add a Nepali language version of the story for the audience
- [ ] Replace the generic buildings with something specific to each place
- [ ] Sound: rain and river audio that follow the data
- [ ] User testing with 3 to 5 people, and changes made from their feedback
- [ ] Test on phone, tablet, Chrome, Firefox, Safari
