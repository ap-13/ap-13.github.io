# atharvapatil.xyz

Personal website of Atharva Patil. A static [Astro](https://astro.build) site with Markdown content, hand-written CSS and very little JavaScript, apart from the self-contained pieces in Demos. It makes no third-party requests.

## Run it

You need Node 22.23.4 or later. `.nvmrc` records the version it was built and tested with, 26.15.1.

```sh
npm ci
npm run dev        # http://localhost:4321, reloads as you edit, shows Notebook drafts
npm run build      # writes the site to dist/
npm run preview    # serves dist/ at http://localhost:4321
npm run verify     # type check, build, then check links, metadata, sitemap and drafts
```

If Node isn't installed on your machine but `.tools/node` exists, put it on the path for the current terminal first:

```sh
export PATH="$PWD/.tools/node/bin:$PATH"
```

If a preview server is left running in the background, `npx astro preview stop` ends it.

## Where things live

| To change | Edit |
| --- | --- |
| Name, contact links, the Now line, site address, portrait, résumé PDF | `src/config/site.ts` |
| Projects | `src/content/projects/` |
| Notebook entries | `src/content/notebook/` |
| Publications, posters and talks | `src/data/outputs.ts` |
| Books | `src/data/books.ts` |
| Demos | `src/data/demos.ts`, `src/demos/` |
| Research, About and résumé text | `src/pages/` |
| Colours, type and spacing | the tokens at the top of `src/styles/global.css` |

## Add things

**Notebook entry.** Copy `src/content/notebook/example-entry.md` and rename it. The file name becomes the address. Set `kind` to `Essay`, `Experiment`, `Collection` or `Note`. An entry is a draft until it says exactly `draft: false`. The first published entry adds Notebook to the navigation, along with its index page and RSS feed. Drafts are never loaded by a production build. To read them while you write, run `npm run dev` and open `/notebook/`.

Drafts stay out of the website, but not out of Git. If the repository is public, keep unfinished writing out of your commits.

**Project.** Add a Markdown file to `src/content/projects/`, using an existing one as a guide. `order` sets its position, and `featured: true` puts it on Home. To give one sentence more room, wrap it in `<p class="key">…</p>`. In Markdown, link to other pages with relative paths, such as `../../research/`.

**Headshot.** Put the image in `src/assets/portrait/`, then set `portrait: { file: 'name.jpg', alt: 'A short description' }` in `src/config/site.ts`. It is resized during the build.

**Demo.** A demo needs a page, an image and an entry.

1. **Page.** Put a complete, self-contained HTML document at `src/demos/<name>/page.html`. It is served at `/<name>/`, outside the site's layout, and nested folders work too. The build replaces two tokens and changes nothing else: `%PAGE%` becomes the page's absolute address and `%BASE%` the site's base path, both with a trailing slash. Use `%BASE%` for the link back to the site. The page needs its own title, description, canonical link and a single `h1`, which `npm run verify` checks.
2. **Image.** Put a wide still, about 1800 × 860, beside it as `still.jpg`. Phones show the middle of it. If the page has a link preview at `%PAGE%preview.jpg`, put that file at `public/<name>/preview.jpg`. The build stops if it is missing.
3. **Entry.** Add it to `src/data/demos.ts`. The Demos page shows entries in that order. `other` links to another version of the same piece, and `credits` lists data sources and licences.

**Book.** Add an entry to `src/data/books.ts`. The shelf appears on About.

**Talk, poster or publication.** Add an entry to `src/data/outputs.ts`. Each list appears on Research once it has something in it, and publications also appear on the résumé.

**Résumé PDF.** Remove your phone number, address and anything else private from the document itself, and check its metadata too. Covering text with a black box doesn't remove it. Put the file in `public/`, then set `resumePdf: 'file-name.pdf'`. Everything in `public/` is published, whether or not a page links to it.

## Finding chart and project figures

The chart is a catalogue plot. It illustrates the sky around Orion independently of the doctoral survey. All inputs are local. The site neither downloads them during a build nor contacts an archive at runtime.

- `src/data/orion.json` stores 2,895 rows of `[HIP, RA, Dec, magnitude]`. They come from Anderson & Francis (2012), XHIP, via [D3-Celestial](https://github.com/ofrohn/d3-celestial/tree/7e720a3de062059d4c5400a379146a601d9010e0/data) by Olaf Frohn. The licence ships in [public/catalogue-license.txt](public/catalogue-license.txt). To reproduce the selection, filter `stars.14.json` to J2000 right ascension 64° through 104°, declination −13° through +11° and apparent magnitude ≤ 11. Use each feature’s id, two coordinates and mag. Target names follow `starnames.json`.
- `src/data/sky.ts` projects the positions. `src/pages/orion.svg.ts` generates the background at build time. `src/components/Finder.astro` keeps the controls registered to it. The wide field fits smaller screens, and larger charts crop 4° from each side. Symbol sizes encode magnitude approximately. Halos, colour and the constellation outline are illustrative.
- A project’s optional Markdown `figure` field selects artwork on its detail page and its featured homepage row. Omit it for text-only projects. Add new figure types to the schema in `src/content.config.ts` and the renderer in `src/components/ProjectFigure.astro`.
- `sessions` uses test macro F1 for P05 from the [HuBERT logistic regression notebook](https://github.com/julianrosen/erdos_dl_recanvo_project/blob/6b6842bce7813b8f19308e1a5afef7e6b4f827ee/model_validation/hubert_logistic/hubert_logistic.ipynb). The separate historical accuracy comparison in the article and résumé comes from the original portfolio.
- `blend` uses two illustrative Gaussians in arbitrary units. `betas` uses all 28 non-empty values from the 2019-10-01 row of the [team XLB file](https://github.com/ap-13/seeking-thunder/blob/7b10fc429c3a03511c193b6ded27a486a16fda8b/data/XLB_betas_per_day.csv), stored in `src/data/xlb.json`. `timeline` follows [Kumar et al., section 5.1](https://arxiv.org/pdf/2206.13535#page=9).

## Sky lens

The homepage opens on a colour picture of NGC 2170 and Mon R2. A round lens shows the single-filter frames underneath and blinks between blue light and near-infrared. This is public Pan-STARRS1 survey data, separate from the doctoral survey.

- `src/components/SkyLens.astro` holds all of it: the markup, styles and script, the opening line and links, and the strip with the portrait, bio and picture credit. It also lays the shared header over the sky, with rules that apply only to `body.home`.
- `src/assets/sky/` holds the colour picture and the two lens frames, each 2400 and 1400 pixels wide. All three share one 2400 × 1350 pixel grid, so the lens stays in register. The lens appears once both frames have loaded. Without JavaScript, the picture and text stand alone.
- The position readout converts a pixel in that grid to J2000 with a tangent-plane projection. Its constants belong to this crop, so they change if the crop does.
- `scripts/make-sky.py` rebuilds the images from 12 public survey files, about 800 MB. The commands are at the top of the script. Run it in a folder outside the repository, then copy the WebP files in. Nothing downloads them during a build or at runtime.

## AFTERLIGHT data credits

The two versions were built from the same brief by two Claude models, Sonnet (`/afterlight/`) and Opus (`/afterlight/gaia/`). Their data, fonts and code are embedded in each `page.html`. The Demos page shows a short form of these credits, so keep the two in step.

The two `page.html` files in this repository are now the master versions. Their star facts and spectral types have been corrected since they were first made, so make any further change here and don't overwrite them with an older copy.

**First version, `src/demos/afterlight/`.** 73 featured systems.

| What | Source and licence |
| --- | --- |
| Star positions | AT-HYG and HYG catalogues, David Nash, CC BY-SA 4.0, adapted. They draw on Gaia DR3 (ESA, Gaia DPAC), Hipparcos and nearby-star catalogues |
| Parallax of Alpha Centauri | Akeson et al. (2021) |
| Planets, Moon and Sun | JPL Solar System Dynamics elements, Astronomical Almanac formulae |
| Earth images | NASA Blue Marble and Black Marble |
| Place names | GeoNames, CC BY 4.0, adapted |
| Rendering | three.js, MIT |
| Type | Newsreader, Instrument Sans and DM Mono, SIL Open Font License 1.1 |

**Second version, `src/demos/afterlight/gaia/`.** 84 featured systems.

| What | Source and licence |
| --- | --- |
| Positions and distances of 32 systems, and the Milky Way | Gaia DR3. Credit: ESA, Gaia DPAC. CC BY-NC 3.0 IGO |
| Positions and distances of 51 systems, and the position of Alpha Centauri | Hipparcos, new reduction, van Leeuwen (2007). Credit: ESA. CC BY-NC 3.0 IGO |
| Parallax of Alpha Centauri | Akeson et al. (2021) |
| 18,813 background stars, and the brightness and colour of most featured stars | HYG 4.1, David Nash, CC BY-SA 4.0, adapted |
| Cities | GeoNames, through all-the-cities 3.1.0, CC BY 4.0, adapted |
| Earth by day and night | NASA, through three-globe 2.45.7. The package does not state the origin of its images |
| Planets and Moon | JPL approximate elements (E. M. Standish), Astronomical Almanac low-precision Moon series |
| Rendering and video files | three.js 0.186.1 and mp4-muxer 5.2.2, MIT |
| Type | Newsreader, Familjen Grotesk and Nothing You Could Do, SIL Open Font License 1.1 |

- **ESA's data in the second version is for non-commercial use.** ESA asks for authorisation (data.licences@esa.int) before any use that brings financial gain, directly or indirectly. That could include selling prints or a monetised film. The featured table mixes ESA positions with HYG values, so the same condition covers it.
- **HYG is share-alike.** The star tables adapted from it are offered under CC BY-SA 4.0.
- The sample photographs in both versions were made for the pieces. They show no real people, and the life they belong to is invented.

## India atlas

The copy in this repository is not the master. The atlas is its own project, `~/Projects/india-atlas`, and is still being added to. To update it, make the change there, run `python3 build.py`, and copy the same files again:

| From `~/Projects/india-atlas/` | To |
| --- | --- |
| `dist/web/page.html` | `src/demos/india-atlas/page.html` |
| everything in `dist/web/files/` | `public/india-atlas/` |
| `web/preview.jpg` | `public/india-atlas/preview.jpg` |
| `web/still.jpg` | `src/demos/india-atlas/still.jpg` |

Empty `public/india-atlas/` first, so that removed pictures don't stay published. Use this web build, not the single file, which fails `npm run verify`. Then check the numbers and credits in `src/data/demos.ts` against the build's output and the atlas's `PROGRESS.md`.

| What | Source and licence |
| --- | --- |
| 147 pictures | Wikimedia Commons (132) and iNaturalist (15): CC0, public domain, CC BY and CC BY-SA. Each is credited in the atlas under Image credits |
| Pictures in `still.jpg` | Rhinoceros by Pranav Nath and Himalayan monal by Pratap Gurung, CC BY-SA 4.0. Cannonball flower by Karthik Easvur, CC BY-SA 3.0. All cropped. `preview.jpg` uses the rhinoceros |
| Map | Adapted from [a Commons map](https://commons.wikimedia.org/wiki/File:States_and_UTs_of_India_(labelled_-_en).svg) by Saravask and KCVelaga, CC BY-SA 4.0 |
| Records and names | Each cites its source in the atlas |
| Type | Fraunces, DM Sans and Noto, SIL Open Font License 1.1 |

## Status page

`/status/` shows which astronomy services answered when last checked, and what to use instead. The checks are a separate project, [astro-status](https://github.com/ap-13/astro-status), which serves its results on this domain at `/astro-status/status.json`.

- `src/pages/status.astro` is the page and `src/lib/status.ts` turns the results into text. The page loads that one file and nothing else.
- This site must not ship a copy of the results, or anything at `/astro-status/`. `npm run check:status` makes sure of that. It uses `scripts/status-sample.json`, which is only for the check.
- Nothing links to the page yet. When something does, remove `noindex` in `status.astro`, the filter in `astro.config.ts` and its entry in `unlisted` in `scripts/check-dist.mjs`. `check-status.mjs` also fails on links to it, so remove that line too.
- `npm run dev` doesn't have the results file, so the page says that it couldn't load them.

## Toolkit

`/toolkit/` is the Astronomer’s Swiss knife, an early version. It reads coordinates, dates and Gaia values and gives every useful equivalent. The copy in this repository is not the master. It is its own project, `~/Projects/astro-toolkit`. To update it, make the change there, run `tests/all.sh`, and copy both files from the same build:

| From `~/Projects/astro-toolkit/dist/site/` | To |
| --- | --- |
| `page.html` | `src/demos/toolkit/page.html` |
| `sw.js` | `public/toolkit/sw.js` |

- `sw.js` keeps a copy of the page on the visitor’s device, so it opens again with no signal. It covers `/toolkit/` only.
- Nothing links to the page yet, and it has no entry in `src/data/demos.ts`. When something does link to it, change `noindex` to a canonical link in the toolkit’s `src/page.html`, and remove the page from the filter in `astro.config.ts` and from `unlisted` in `scripts/check-dist.mjs`.
- Its sources and licences are listed at the foot of the page.

## Build for another address

The defaults are `https://atharvapatil.xyz` and `/`. Two variables override them:

```sh
SITE_URL=https://ap-13.github.io BASE_PATH=/repository-name npm run build
SITE_URL=https://ap-13.github.io BASE_PATH=/repository-name npm run check:dist
```

Run `npm run build` again afterwards to restore the normal build.

## Publish

Nothing is published automatically.

### GitHub Pages with a custom domain

1. Push the repository to GitHub. In **Settings → Pages**, set the source to **GitHub Actions**.
2. To try it on github.io first, open **Actions → Deploy to GitHub Pages → Run workflow**, and enter `https://ap-13.github.io` and `/repository-name`.
3. When you're ready to use the domain, enter it under **Settings → Pages → Custom domain** and follow GitHub's current DNS instructions. Verifying the domain in your account settings helps prevent someone else from claiming it.
4. Run the workflow again with the default values, then turn on **Enforce HTTPS** once the certificate is ready.

With this kind of deployment the domain is stored in the repository settings, so no `CNAME` file is needed.

### An existing HTTPS static server

Run `npm run verify`, then copy the **contents** of `dist/` to the folder your server uses for the site. Set the server to:

- serve `index.html` for folder addresses, such as `/work/`
- return `404.html` with a 404 status when nothing matches
- cache `/_astro/` for a long time, since those file names change with their contents, and cache HTML briefly

For example, in nginx:

```nginx
location / { try_files $uri $uri/ =404; }
location /_astro/ { add_header Cache-Control "public, max-age=31536000, immutable"; }
error_page 404 /404.html;
```

## Credits

Set in [Anek Latin](https://github.com/EkType/Anek) by Ek Type, a foundry in Mumbai, under the SIL Open Font License (`src/assets/fonts/OFL.txt`). The file is a subset: Latin characters only, normal width, weights 400 to 700. The serif stack uses local system fonts. After building, render `design/social-preview.html` at 1200 × 630 from a static server rooted at the repository to regenerate `public/social-preview.png`. The preview references the portrait and the built chart.
