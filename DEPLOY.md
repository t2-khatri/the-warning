# Deploying the site

The brief says the artefact must be "accessible and operational at the time of marking". That means a public link that works for someone who is not you, on a different computer, weeks after you submit.

The site is plain HTML, CSS and JavaScript, so there is **no build step**.

## Option A: Cloudflare Pages (taught in Week 3)

Menu names change over time, so follow the Week 3 workshop if it differs from this.

1. Push this folder to your GitHub repo (the files `index.html`, `explore.html` and `check.html` must be at the top level of the repo).
2. In the Cloudflare dashboard, go to **Workers & Pages**, choose **Create**, then the **Pages** option to connect to Git.
3. Pick your repo. Set **Framework preset: None**, leave **Build command** empty, and set **Build output directory** to `/`.
4. Deploy. You get a link ending in `.pages.dev`. Every new commit to your main branch redeploys automatically.

## Option B: GitHub Pages (backup)

1. In your repo, open **Settings, then Pages**.
2. Under **Build and deployment**, choose **Deploy from a branch**, branch `main`, folder `/ (root)`.
3. Save. The link appears on the same page after a minute or two.

Having both is sensible: if one has problems on marking day, you can point to the other.

## After every deploy

1. Open the live link in a **private/incognito window** (so nothing cached or logged-in helps it).
2. Open `/check.html` on the live link. Everything should pass. Screenshot it into `evidence/`.
3. Open the site on your phone using mobile data, not university Wi-Fi.
4. Scroll the whole story and use every control in the explorer.

## Before submission

- [ ] Live link works in a private window
- [ ] `check.html` passes on the live link (screenshot saved, dated)
- [ ] Both links (live site and GitHub repo) are in the report and the Blackboard submission
- [ ] Repo is public, or the module team has access
- [ ] No API keys or passwords anywhere in the repo (this project needs none)
- [ ] Re-run `check.html` a few days after submitting, in case something changes during marking
