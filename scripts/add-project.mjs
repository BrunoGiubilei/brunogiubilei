#!/usr/bin/env node
/**
 * Curate the portfolio list without editing JSON by hand.
 *
 * Usage:
 *   node scripts/add-project.mjs <repo> [options]   Add a repository
 *   node scripts/add-project.mjs --remove <repo>    Remove a repository
 *   node scripts/add-project.mjs --list             List public repos and which
 *                                                  ones are already included
 *
 * Options for adding:
 *   --featured          Show it in the featured section
 *   --spotlight         Show it as the flagship project
 *   --tagline "..."     One-line description (falls back to the GitHub description)
 *   --problem "..."     The problem the project solves (featured cards)
 *   --demo <url>        Live demo URL
 *   --image <path>      Screenshot path, e.g. assets/screenshots/foo.png
 *   --tags a,b,c        Comma-separated tags
 *   --dry-run           Print the result without writing projects.config.json
 *
 * After adding, run `node scripts/fetch-repos.mjs` (or let the GitHub Action
 * run) to refresh data/projects.json.
 *
 * No dependencies. Requires Node 20+.
 */

import { readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const CONFIG_PATH = resolve(ROOT, "projects.config.json");
const API = "https://api.github.com";

const token = process.env.GITHUB_TOKEN;
const headers = {
  Accept: "application/vnd.github+json",
  "User-Agent": "brunogiubilei-portfolio",
  "X-GitHub-Api-Version": "2022-11-28"
};
if (token) headers.Authorization = `Bearer ${token}`;

function fail(message) {
  console.error(`error: ${message}`);
  process.exit(1);
}

function printHelp() {
  console.log(`Usage:
  node scripts/add-project.mjs <repo> [options]
  node scripts/add-project.mjs --remove <repo>
  node scripts/add-project.mjs --list

Options:
  --featured          Show it in the featured section
  --spotlight         Show it as the flagship project
  --tagline "..."     One-line description
  --problem "..."     The problem the project solves
  --demo <url>        Live demo URL
  --image <path>      Screenshot path
  --tags a,b,c        Comma-separated tags
  --dry-run           Print the result without writing the config`);
}

async function api(path) {
  const response = await fetch(API + path, { headers });
  if (response.status === 404) return null;
  if (!response.ok) {
    const body = await response.text();
    throw new Error(`GitHub API ${response.status} for ${path}: ${body.slice(0, 300)}`);
  }
  return response.json();
}

async function readConfig() {
  const config = JSON.parse(await readFile(CONFIG_PATH, "utf8"));
  if (!config || typeof config.owner !== "string" || !config.owner.trim()) {
    fail('projects.config.json needs a non-empty "owner" field.');
  }
  if (!Array.isArray(config.projects)) {
    fail('projects.config.json needs a "projects" array.');
  }
  return config;
}

async function saveConfig(config, dryRun) {
  const json = `${JSON.stringify(config, null, 2)}\n`;
  if (dryRun) {
    console.log(json);
    return;
  }
  await writeFile(CONFIG_PATH, json, "utf8");
}

function parseArgs(argv) {
  const options = { tags: [] };
  let repo = null;

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];

    switch (arg) {
      case "--list":
        options.list = true;
        break;
      case "--featured":
        options.featured = true;
        break;
      case "--spotlight":
        options.spotlight = true;
        break;
      case "--tagline":
        options.tagline = argv[++index];
        break;
      case "--problem":
        options.problem = argv[++index];
        break;
      case "--demo":
        options.demo = argv[++index];
        break;
      case "--image":
        options.image = argv[++index];
        break;
      case "--tags":
        options.tags = String(argv[++index] || "")
          .split(",")
          .map((tag) => tag.trim())
          .filter(Boolean);
        break;
      case "--remove":
        options.remove = argv[++index];
        break;
      case "--dry-run":
        options.dryRun = true;
        break;
      case "-h":
      case "--help":
        options.help = true;
        break;
      default:
        if (arg.startsWith("-")) fail(`unknown option: ${arg}`);
        if (repo) fail(`unexpected argument: ${arg}`);
        repo = arg;
    }
  }

  options.repo = repo;
  return options;
}

async function listRepos(owner, config) {
  const repos = await api(`/users/${owner}/repos?per_page=100&sort=updated`);
  if (!repos) fail(`GitHub user "${owner}" was not found.`);

  const included = new Set(config.projects.map((project) => project.repo));
  const width = Math.max(...repos.map((repo) => repo.name.length), 4);

  console.log(`Public repositories for ${owner} (✓ = already in the portfolio):\n`);
  for (const repo of repos) {
    const mark = included.has(repo.name) ? "✓" : " ";
    const language = (repo.language || "—").padEnd(12);
    const description = repo.description ? ` ${repo.description}` : "";
    console.log(`${mark} ${repo.name.padEnd(width)}  ${language}${description}`);
  }
  console.log(`\nAdd one with: node scripts/add-project.mjs <repo> [--featured]`);
}

async function addProject(config, options) {
  const owner = config.owner.trim();
  const repoName = options.repo;

  if (config.projects.some((project) => project.repo === repoName)) {
    fail(`"${repoName}" is already in the portfolio. Use --remove first to change it.`);
  }

  const repo = await api(`/repos/${owner}/${repoName}`);
  if (!repo) fail(`repository "${owner}/${repoName}" was not found.`);

  const entry = {
    repo: repo.name,
    featured: options.featured === true,
    spotlight: options.spotlight === true,
    tagline: options.tagline || repo.description || "",
    problem: options.problem || "",
    demoUrl: options.demo || null,
    image: options.image || null,
    tags: options.tags
  };

  config.projects.push(entry);
  await saveConfig(config, options.dryRun);

  if (!options.dryRun) {
    console.log(`Added ${repo.name} to projects.config.json.`);
    console.log("Next: node scripts/fetch-repos.mjs  (or commit and let the workflow run)");
  }
}

async function removeProject(config, repoName) {
  const before = config.projects.length;
  config.projects = config.projects.filter((project) => project.repo !== repoName);

  if (config.projects.length === before) {
    fail(`"${repoName}" is not in the portfolio.`);
  }

  await saveConfig(config, false);
  console.log(`Removed ${repoName} from projects.config.json.`);
}

async function main() {
  const options = parseArgs(process.argv.slice(2));

  if (options.help) {
    printHelp();
    return;
  }

  const config = await readConfig();

  if (options.list) {
    await listRepos(config.owner.trim(), config);
    return;
  }

  if (options.remove) {
    await removeProject(config, options.remove);
    return;
  }

  if (!options.repo) {
    printHelp();
    process.exitCode = 1;
    return;
  }

  await addProject(config, options);
}

main().catch((error) => {
  console.error(`error: ${error.message}`);
  process.exit(1);
});
