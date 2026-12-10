# GitHub Portfolio Site: Project Plan

A static portfolio site, hosted for free on GitHub Pages, that automatically pulls data from my GitHub repositories using a GitHub Actions workflow and renders them as project cards.

## 1. Goals

- Showcase my skills and my best work in one place, with a link I can put on my CV and LinkedIn.
- Keep the site always up to date without manual edits (data refreshed by GitHub Actions).
- Let me curate which repositories appear and how they are described.
- Everything in English: code, file names, commits, README and site content.
- Zero cost, zero build step, zero framework to maintain.

## 2. Is it free?

- **GitHub Pages**: free for public repositories.
- **GitHub Actions**: free and unlimited standard runners for public repositories (private repos get a monthly minutes quota on the Free plan).
- **GitHub API**: inside a workflow, the built-in `GITHUB_TOKEN` gives about 5,000 requests per hour, far more than needed.
- Conclusion: keep the portfolio repository **public** and everything is free.

## 3. Architecture

```
projects.config.json  ->  scripts/fetch-repos.mjs  ->  data/projects.json  ->  index.html + js/app.js
(my curated list)         (run by GitHub Actions)      (generated, committed)   (rendered in the browser)
```

1. I edit `projects.config.json` by hand: which repos to show, in what order, featured flag, tagline, demo URL, screenshot.
2. A scheduled GitHub Actions workflow runs `scripts/fetch-repos.mjs`. It reads the config, calls the GitHub API for each repository and merges live data (stars, language, topics, last push) with my manual fields.
3. The script writes `data/projects.json`. If the file changed, the workflow commits it back to `main`.
4. GitHub Pages serves the site straight from `main`. The browser only loads `data/projects.json`, so there are no API calls, no rate limits and no token exposure on the client.

## 4. Repository structure

```
<username>.github.io/
|-- index.html
|-- css/
|   `-- styles.css
|-- js/
|   `-- app.js
|-- assets/
|   |-- screenshots/        # one image per featured project (optional)
|   `-- favicon.svg
|-- data/
|   `-- projects.json       # GENERATED, do not edit by hand
|-- scripts/
|   `-- fetch-repos.mjs     # Node 20, no dependencies (uses built-in fetch)
|-- projects.config.json    # curated list, edited by hand
|-- .github/
|   `-- workflows/
|       `-- update-projects.yml
|-- README.md
`-- LICENSE
```

Name the repository `<username>.github.io` to get the site at `https://<username>.github.io`. Any other name also works, with the site at `https://<username>.github.io/<repo>/`.

## 5. Data model

### 5.1 `projects.config.json` (manual)

```json
{
  "owner": "your-github-username",
  "projects": [
    {
      "repo": "webhook-receiver",
      "featured": true,
      "tagline": "HMAC-validated webhook receiver that queues events in Kafka.",
      "problem": "Receive ERP events reliably and process them asynchronously.",
      "demoUrl": null,
      "image": "assets/screenshots/webhook-receiver.png",
      "tags": ["Java", "Spring Boot", "Kafka"]
    }
  ]
}
```

Array order is the display order. Only repositories listed here appear on the site.

### 5.2 `data/projects.json` (generated)

For each configured repo the script keeps the manual fields and adds data from `GET /repos/{owner}/{repo}`:

- `name`, `description`, `url` (html_url), `homepage`
- `language`, `topics`, `stars`, `forks`
- `pushedAt`, `createdAt`, `archived`, `license`
- `languages` (optional, from `GET /repos/{owner}/{repo}/languages`, as percentages)

The file also gets a top-level `generatedAt` timestamp, shown in the site footer.

Rules for the script:

- Fail loudly (non-zero exit) if a configured repo does not exist, so a typo never ships.
- Fall back to the GitHub description when `tagline` is empty.
- Keep output deterministic (stable key order) so that unchanged data produces no commit.

## 6. GitHub Actions workflow

File: `.github/workflows/update-projects.yml`

```yaml
name: Update projects data

on:
  schedule:
    - cron: "0 6 * * *"      # every day at 06:00 UTC
  workflow_dispatch:           # manual run button
  push:
    paths:
      - projects.config.json   # refresh when I edit the curated list
      - scripts/fetch-repos.mjs

permissions:
  contents: write

jobs:
  update:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
      - name: Fetch repository data
        run: node scripts/fetch-repos.mjs
        env:
          GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
      - name: Commit if changed
        run: |
          git config user.name "github-actions[bot]"
          git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
          git add data/projects.json
          git diff --cached --quiet || git commit -m "chore: update projects data"
          git push
```

Notes:

- Pin the action versions as shown and review them occasionally.
- Scheduled workflows on public repositories can be paused by GitHub after 60 days without repository activity. If that happens, re-enable it in the Actions tab (or just click **Run workflow**).
- To include private repositories later, a fine-grained personal access token stored as a repository secret would be needed. Not required for the first version.

## 7. Site design and features

Single page, sections in this order:

1. **Hero**: name, headline (Backend Developer), one-line value proposition, buttons for GitHub, LinkedIn and email.
2. **About me**: short bio, 15+ years of experience, what I like to build (see section 8).
3. **Skills**: grouped chips (Backend, Integrations, Data, Frontend, Infra and tools).
4. **Featured projects**: the entries with `featured: true`, larger cards with screenshot, tagline, the problem solved and tags.
5. **All projects**: grid of the remaining cards with live search, language filter and sort (featured, recently updated, stars).
6. **Experience**: compact timeline.
7. **Contact**: links and email.
8. **Footer**: "Data refreshed on <generatedAt>" and a link to the site's source repository.

Project card content: name, tagline, language dot and name, topics, stars, "updated X days ago" badge, buttons for Code and Demo.

Non-functional requirements:

- Responsive (mobile first), light and dark theme following `prefers-color-scheme` with a manual toggle.
- Accessible: semantic HTML, keyboard navigation, visible focus, sufficient contrast, alt text on images.
- Fast: no framework, no external scripts, system font stack or one self-hosted font, lazy-loaded images. Target Lighthouse 95+ in all categories.
- SEO: `<title>`, meta description, Open Graph and Twitter card tags, `sitemap.xml` and `robots.txt`.
- Works without the API: if `projects.json` fails to load, show a friendly message and a link to my GitHub profile.

## 8. About me: content outline

Write in first person, short and concrete. Suggested structure:

- **Who**: Backend developer with 15+ years of experience, based in Minas Gerais, Brazil, working remotely.
- **Specialty**: ERP integrations (Protheus), webhook and queue-based systems in Java, and data tooling with Python, Streamlit and PostgreSQL.
- **Background**: started modernizing an ERP and building integrations with e-commerce platforms; later worked at TOTVS, Topcon and UP Vendas.
- **Also**: frontend (React, TypeScript, HTML5, CSS), C#, MongoDB, Elasticsearch, AWS, Linux.
- **Now**: studying event-driven architecture with Kafka and improving my open source projects.
- **Call to action**: open to new opportunities, with email and LinkedIn links.

Experience timeline (confirm dates before publishing):

- Duzani Lingerie, Developer (Oct 2011 to Jun 2021)
- TOTVS, Software Developer (Jun 2021 to May 2024)
- Topcon, Remote Developer (May 2024 to Jan 2025)
- UP Vendas, Software Programmer (Feb 2025 to Nov 2026)

Skills groups:

- **Backend**: Java, Spring Boot, Spring Kafka, REST, webhooks, HMAC signatures, Python, C#
- **Integrations**: Protheus ERP, e-commerce platforms, event-driven design
- **Data**: PostgreSQL, MongoDB, Elasticsearch, Streamlit dashboards, data analysis
- **Frontend**: React, TypeScript, HTML5, CSS, responsive design, UX
- **Infra and tools**: Git, GitHub Actions, AWS, Linux, Docker (add only what I can defend in an interview)

## 9. Repository checklist (before listing a project)

For every repository that will appear on the site:

- [ ] README in English with: what it is, why it exists, screenshot or GIF, tech stack, how to run it, project status.
- [ ] GitHub description filled in (used as fallback tagline).
- [ ] Topics added (for example `java`, `kafka`, `webhooks`, `streamlit`).
- [ ] License file.
- [ ] No secrets or personal data in code or history (rotate anything that leaked).
- [ ] Runs from a clean clone following the README.
- [ ] Recent activity or a clear note that it is archived or finished.

Pick **3 to 6 featured projects** that best match the jobs I want. Quality beats quantity.

## 10. Roadmap

### Phase 1: Foundation (about 1 hour)

- [ ] Create the public repository `<username>.github.io`.
- [ ] Add the folder structure, `README.md` and `LICENSE`.
- [ ] Enable Pages: Settings, Pages, deploy from branch `main`, folder `/ (root)`.
- [ ] Confirm a placeholder `index.html` is live.

### Phase 2: Data pipeline (about 2 hours)

- [ ] Write `projects.config.json` with the first 3 to 6 repositories.
- [ ] Write `scripts/fetch-repos.mjs` and test it locally with `GITHUB_TOKEN=... node scripts/fetch-repos.mjs`.
- [ ] Add the workflow, run it with **Run workflow** and verify the bot commit.
- [ ] Confirm that a second run with no changes creates no commit.

### Phase 3: Site (about 4 to 6 hours)

- [ ] Build `index.html` and `css/styles.css` (layout, theme, typography).
- [ ] Build `js/app.js`: load JSON, render cards, search, filters, sorting, relative dates.
- [ ] Write the About, Skills, Experience and Contact sections.
- [ ] Add screenshots for the featured projects.

### Phase 4: Polish (about 2 hours)

- [ ] Accessibility pass with keyboard only and a screen reader check.
- [ ] Lighthouse audit and fixes.
- [ ] Open Graph image, favicon, `sitemap.xml`, `robots.txt`.
- [ ] Test on mobile and in both themes.

### Phase 5: Launch

- [ ] Add the site URL to the GitHub profile, LinkedIn (Featured and Contact info) and CV.
- [ ] Pin the featured repositories on the GitHub profile.
- [ ] Write a LinkedIn post about the site and what I learned building it.
- [ ] Add a profile README (`<username>/<username>` repository) that links to the site.

## 11. Possible future improvements

- Pull the first paragraph of each README as an automatic summary.
- Show a contribution or activity summary generated by the same workflow.
- Add a Portuguese version (`/pt`) for local recruiters.
- Custom domain with HTTPS.
- A short "Writing" section linking to posts and articles.
- Include private or organization repositories using a fine-grained token.

## 12. Definition of done

- The site is live on a public URL and loads in under 2 seconds on a mobile connection.
- Adding a repo to `projects.config.json` and pushing makes it appear within minutes, with no other edits.
- The daily workflow runs green and only commits when data changes.
- Every featured project has an English README that a stranger can follow.
- Lighthouse score of 95 or more in Performance, Accessibility, Best Practices and SEO.
- All files, comments, commits and content are in English.
