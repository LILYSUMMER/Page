# Sooryun Yoon — portfolio

English pages live at the original paths, with a matching Korean edition under
`ko/`. Both editions are static HTML. No JavaScript, tracking account, backend
or package install is necessary to read the CV or explore the work.

## Run locally

From the project root, run `python3 -m http.server 4391 --bind 127.0.0.1`.
Open `http://127.0.0.1:4391/` or `http://127.0.0.1:4391/ko/`. This local file
server serves the entire checkout and is for development only.

## Edit

- `_src/works.mjs` contains the work index, credits, galleries and featured
  stills. `_src/archive.mjs` retains the longer statements and essays.
- `_src/cv.mjs` contains dated records, including links to publications.
- `_src/image-text.mjs` pairs English and Korean descriptions of exhibited
  images. `_src/seo.mjs` generates linked artist, studio, work and page data
  and a sitemap of the images actually used on each public page.
- `_src/build.mjs` renders shared layouts, metadata, localized navigation and
  the sitemap. Its `chapters` list pairs each homepage passage with a work
  and a photograph. Edit `origin` there if the GitHub Pages address changes.
- `_src/images.json` maps original filenames to browser assets and intrinsic
  dimensions. `assets/views/` contains resized WebP copies of larger originals.
- `assets/site.css` and `assets/site.js` are shared by both editions. The
  display faces are Newsreader and Noto Serif KR; body copy uses Source Sans 3
  and Noto Sans KR. All are self-hosted with OFL notices in `assets/fonts/`.
- `assets/water.js` runs on the homepage only. Pointer movement and taps
  sample small areas of the featured still, matching its CSS crop. Reduced
  motion leaves the still undistorted and shows the three chapters in order
  without pinning the photographs or animating the waterline.

Run `node _src/build.mjs` with Node 22 or newer after changing content.
Commit the generated HTML and sitemap with the source. For read-only checks:

```sh
node _src/build.mjs --check
node --check assets/site.js
node --check assets/water.js
python3 _src/check.py
```

### Search discovery

Use the case-sensitive URL-prefix property `https://lilysummer.github.io/Page/`
in Google Search Console. If using HTML-tag verification, add the owner's
public verification meta tag in the shared head in `_src/build.mjs`, rebuild,
publish, then verify. Keep that tag after verification. Submit `sitemap.xml`
and inspect `/Page/` and `/Page/ko/` separately. Neither the sitemap nor a
successful build confirms indexing.

Crawler preferences belong at `https://lilysummer.github.io/robots.txt`, managed
in `LILYSUMMER.github.io`, not in this project subdirectory. The training
opt-outs apply only to compliant crawlers. Google-Extended also affects some
Gemini uses; it does not disable Google Search.

### Refresh Korean glyphs

The two Korean WOFF2 files contain the characters used by the site. After
adding Korean text, rebuild the HTML first, then refresh the subsets with
[Noto Sans KR](https://github.com/google/fonts/tree/main/ofl/notosanskr)
and [Noto Serif KR](https://github.com/google/fonts/tree/main/ofl/notoserifkr).
Download the two `[wght].ttf` files into one folder, keeping their names.
In a Python virtual environment, run:

```sh
python3 -m pip install 'fonttools[woff]'
python3 _src/subset_fonts.py /path/to/font-folder
```

Commit the updated WOFF2 files, not the original TTFs. Source Sans 3 uses
the Latin normal and italic WOFF2 files from `@fontsource-variable/source-sans-3`.

The GitHub Pages Jekyll exclusions in `_config.yml` keep legacy templates and
unpublished material out of the site build. Exclusion is not access control:
never add confidential files to a public repository.

Optional `portfolio:action` events on `document` contain only the action and
language. The site does not send these events anywhere. Project videos use
YouTube’s privacy-enhanced embed domain and include direct viewing links.
