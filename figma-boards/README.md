# Design boards: "How the website is built"

16 boards that show every part of the v4 website, number its pieces, and explain the real code behind each piece in plain English.

| Folder / file | What it is |
|---|---|
| `png/` | **The boards as images.** Drag these into Figma. |
| `boards.html` | The same boards as one long web page (open it through Live Server or `http://localhost:8124/figma-boards/boards.html`). |
| `screens/` | The 28 screenshots of the website used on the boards (desktop 1440×900, phone 390×844). |
| `tools/` | The scripts that took the screenshots and built the boards. You don't need these unless the site changes. |

## Boards

| # | Board |
|---|---|
| 00 | Start here: the house analogy, every file and what it does, tips for reading code |
| 01 | Colours, fonts and the top menu |
| 02–09 | Story page, section by section |
| 10–12 | Explore page: the 3D valley, the panel and timeline, where the numbers come from |
| 13 | System check page |
| 14 | The phone version |
| 15 | Words to know |

## Put them in Figma

Your Figma account has a **View** seat on the free Starter plan, so Claude couldn't write into the file directly. Importing them yourself takes about a minute:

1. Open your Figma file (for example "The Warning") in the Figma app or at figma.com.
2. Add a new page with the **+** next to "Pages" and call it **How it's built**.
3. Select all 16 files in the `png/` folder and **drag them onto the canvas**. Figma places each one as a frame.
4. Line them up: select all, then use **Tidy up** (the small grid icon in the right panel), or place them in a row in board order.
5. Optional: to put each board in its own frame, select one and press **Ctrl+Alt+G** (Mac: **⌥⌘G**), *Frame selection*, and name it after the board.

Each image is at most 4096 pixels on its longest side (Figma shrinks anything larger), so the text stays sharp when you zoom in.

## If you change the website

Ask Claude to re-run the scripts in `tools/`. The code snippets are copied from the real files every time, so the boards update with the code and the line numbers stay correct.
