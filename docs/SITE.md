# Portfolio site

The static portfolio site hosted on GitHub Pages that pulls live data from my GitHub repositories with a scheduled GitHub Actions workflow. The interface is available in English, Portuguese and Spanish.

**Live site:** https://brunogiubilei.github.io/brunogiubilei/

> This document describes the site that lives in this repository. The profile README shown on [github.com/BrunoGiubilei](https://github.com/BrunoGiubilei) is the root [README.md](../README.md).

## How it works

```
projects.config.json  ->  scripts/fetch-repos.mjs  ->  data/projects.json  ->  index.html + js/app.js
(curated by hand)         (run by GitHub Actions)      (generated, committed)   (rendered in the browser)
```

1. I curate which repositories appear in `projects.config.json` (order, featured and spotlight flags, tagline, the problem it solves, demo URL, screenshot, tags).
2. The daily workflow runs `scripts/fetch-repos.mjs`, which calls the GitHub API and merges live data (stars, language, topics, last push, license, language breakdown) with my manual fields.
3. The script writes `data/projects.json` and the workflow commits it back to `main` only when something changed.
4. GitHub Pages serves the site from `main`. The browser loads only `data/projects.json`, so there is no token on the client, no API rate limit and no build step.

## Stack

- Plain HTML, CSS and JavaScript. No framework, no external scripts, no web fonts.
- Node.js 20 for the data scripts, with no npm dependencies (uses the built-in `fetch`).
- GitHub Actions and GitHub Pages, both free for public repositories.

## Project structure

Paths are relative to the repository root.

```
.
|-- index.html
|-- css/styles.css
|-- js/
|   |-- i18n.js              # EN/PT/ES dictionary and language switcher
|   `-- app.js
|-- assets/
|   |-- favicon.svg
|   `-- og-image.png
|-- data/
|   `-- projects.json          # GENERATED: do not edit by hand
|-- scripts/
|   |-- fetch-repos.mjs        # refresh data/projects.json from the GitHub API
|   `-- add-project.mjs        # curate projects from the command line
|-- projects.config.json      # curated list, edited by hand
|-- .github/workflows/
|   `-- update-projects.yml
|-- docs/
|   |-- SITE.md                # this document
|   `-- github-portfolio-site-plan.md
|-- robots.txt
|-- sitemap.xml
`-- LICENSE
```

## Local development

Any static file server works. With Python:

```bash
python3 -m http.server 8080
# open http://localhost:8080
```

Opening `index.html` directly with `file://` will not load `data/projects.json` because of browser CORS rules, so use a server.

## Adding or removing projects

The curated list lives in `projects.config.json`. There are two ways to edit it.

### Option A: by hand

Add an entry to the `projects` array:

```json
{
  "repo": "webhook-receiver",
  "featured": true,
  "spotlight": false,
  "tagline": "HMAC-validated webhook receiver that queues events in Kafka.",
  "problem": "Receive ERP events reliably and process them asynchronously.",
  "demoUrl": null,
  "image": null,
  "tags": ["Java", "Spring Boot", "Kafka"]
}
```

Array order is the display order. Only repositories listed here appear on the site. The first entry with `"spotlight": true` gets the large flagship card above the featured grid.

### Option B: with the helper script

```bash
# See every public repo and which ones are already in the portfolio
node scripts/add-project.mjs --list

# Add a repo (featured, with a tagline and tags)
node scripts/add-project.mjs meu-treino --featured \
  --tagline "A workout tracker for the gym." \
  --tags javascript,web-app

# Preview the resulting config without writing it
node scripts/add-project.mjs meu-treino --dry-run

# Remove a repo
node scripts/add-project.mjs --remove meu-treino
```

Options: `--featured`, `--spotlight`, `--tagline`, `--problem`, `--demo`, `--image`, `--tags`, `--dry-run`.

## Languages

The site ships in English (default), Portuguese and Spanish:

- The switcher in the header sets `document.documentElement.lang`, translates the page and stores the choice in `localStorage` (`lang`).
- On first visit the language follows the browser (`navigator.language`), falling back to English.
- UI strings live in `js/i18n.js` as flat keys (`data-i18n*` attributes in the HTML, `I18N.t(key)` from JavaScript).
- Project descriptions can be translated per project in `projects.config.json`:

```json
{
  "repo": "meu-treino",
  "tagline": "A workout tracker for the gym.",
  "translations": {
    "pt": { "tagline": "Um app de treino para a academia." },
    "es": { "tagline": "Una app de entrenamiento para el gimnasio." }
  }
}
```

Missing translations fall back to the English text. The `translations` field is passed through to `data/projects.json` by the fetch script.

### Refreshing the data

```bash
# Optional token raises the API rate limit
GITHUB_TOKEN=... node scripts/fetch-repos.mjs
```

Or push the config change and let the workflow do it (it runs on pushes that touch `projects.config.json`, every day at 06:00 UTC, or manually from the Actions tab).

The script fails loudly if a configured repository does not exist, so a typo never ships. It also keeps the previous `generatedAt` timestamp when nothing else changed, so the daily run does not create empty commits.

## Deployment (GitHub Pages)

1. Push this repository to GitHub (public, so Pages and Actions are free).
2. Go to **Settings → Pages** and deploy from branch `main`, folder `/ (root)`.
3. The site is published at `https://<username>.github.io/<repo>/`. Rename the repository to `<username>.github.io` to serve it from the root domain instead.
4. Update the canonical URL, Open Graph tags, `robots.txt` and `sitemap.xml` if the final URL changes.

## Design notes

- Light and dark themes follow `prefers-color-scheme`, with a manual toggle persisted in `localStorage`.
- English, Portuguese and Spanish, switchable in the header and persisted between visits.
- Responsive, mobile-first layout; semantic HTML; keyboard navigation; visible focus; reduced-motion support.
- SEO: title, meta description, Open Graph and Twitter cards, JSON-LD, `sitemap.xml` and `robots.txt`.
- If `data/projects.json` fails to load, the page shows a friendly message with a link to my GitHub profile.

## License

MIT. See [LICENSE](../LICENSE).
