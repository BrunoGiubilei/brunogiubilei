#!/usr/bin/env node
/**
 * Fetch live GitHub data for every repository listed in projects.config.json
 * and write data/projects.json.
 *
 * Manual curation (tagline, problem, tags, featured, demo URL, image) is kept
 * from the config; the rest comes from the GitHub REST API.
 *
 * Usage:
 *   node scripts/fetch-repos.mjs
 *
 * Optional environment variable:
 *   GITHUB_TOKEN  Increases the API rate limit (the workflow provides one).
 *
 * No dependencies. Requires Node 20+.
 */

import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const CONFIG_PATH = resolve(ROOT, "projects.config.json");
const OUTPUT_PATH = resolve(ROOT, "data/projects.json");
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

async function api(path) {
  const response = await fetch(API + path, { headers });
  if (response.status === 404) return null;
  if (!response.ok) {
    const body = await response.text();
    throw new Error(`GitHub API ${response.status} for ${path}: ${body.slice(0, 300)}`);
  }
  return response.json();
}

function asString(value, fallback = "") {
  return typeof value === "string" ? value : fallback;
}

function asArrayOfStrings(value) {
  if (!Array.isArray(value)) return [];
  return value.filter((item) => typeof item === "string");
}

function sanitizeTranslations(value) {
  const out = {};
  if (!value || typeof value !== "object") return out;

  for (const lang of ["en", "pt", "es"]) {
    const entry = value[lang];
    if (!entry || typeof entry !== "object") continue;

    // Fixed key order keeps the output deterministic.
    const clean = {};
    if (typeof entry.tagline === "string") clean.tagline = entry.tagline;
    if (typeof entry.problem === "string") clean.problem = entry.problem;
    if (Object.keys(clean).length > 0) out[lang] = clean;
  }

  return out;
}

async function readJson(path) {
  const raw = await readFile(path, "utf8");
  return JSON.parse(raw);
}

function languageBreakdown(byteCounts) {
  const entries = Object.entries(byteCounts || {});
  const total = entries.reduce((sum, [, bytes]) => sum + bytes, 0);
  if (total === 0) return [];

  return entries
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([name, bytes]) => ({
      name,
      percent: Math.round((bytes / total) * 1000) / 10
    }));
}

async function buildProject(owner, manual) {
  const repo = manual.repo;
  const repoData = await api(`/repos/${owner}/${repo}`);

  if (!repoData) {
    fail(`repository "${owner}/${repo}" was not found. Check projects.config.json for typos.`);
  }

  const byteCounts = await api(`/repos/${owner}/${repo}/languages`);

  // Fixed key order keeps the output deterministic.
  return {
    repo,
    featured: manual.featured === true,
    spotlight: manual.spotlight === true,
    tagline: asString(manual.tagline) || repoData.description || "",
    problem: asString(manual.problem),
    demoUrl: manual.demoUrl ? asString(manual.demoUrl) : null,
    image: manual.image ? asString(manual.image) : null,
    tags: asArrayOfStrings(manual.tags),
    translations: sanitizeTranslations(manual.translations),
    name: repoData.name,
    description: repoData.description || "",
    url: repoData.html_url,
    homepage: repoData.homepage || null,
    language: repoData.language || null,
    topics: [...(repoData.topics || [])].sort(),
    stars: repoData.stargazers_count || 0,
    forks: repoData.forks_count || 0,
    pushedAt: repoData.pushed_at || null,
    createdAt: repoData.created_at || null,
    archived: repoData.archived === true,
    license: repoData.license ? repoData.license.spdx_id || repoData.license.name : null,
    languages: languageBreakdown(byteCounts)
  };
}

async function main() {
  const config = await readJson(CONFIG_PATH);

  if (!config || typeof config.owner !== "string" || !config.owner.trim()) {
    fail('projects.config.json needs a non-empty "owner" field.');
  }
  if (!Array.isArray(config.projects)) {
    fail('projects.config.json needs a "projects" array.');
  }

  const owner = config.owner.trim();
  const seen = new Set();
  for (const project of config.projects) {
    if (!project || typeof project.repo !== "string" || !project.repo.trim()) {
      fail("every entry in projects.config.json needs a non-empty \"repo\" field.");
    }
    if (seen.has(project.repo)) {
      fail(`repository "${project.repo}" is listed more than once.`);
    }
    seen.add(project.repo);
  }

  if (config.projects.length === 0) {
    console.warn("warning: no projects configured yet. Add one with scripts/add-project.mjs.");
  }

  const projects = [];
  for (const manual of config.projects) {
    const project = await buildProject(owner, manual);
    projects.push(project);
    const bits = [project.language || "no language", `${project.stars}★`];
    console.log(`✓ ${project.name} (${bits.join(", ")})`);
  }

  const output = {
    generatedAt: new Date().toISOString(),
    owner,
    projects
  };

  let previous = null;
  try {
    previous = await readJson(OUTPUT_PATH);
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }

  // Keep the existing timestamp when nothing but the timestamp changed, so the
  // daily workflow does not create an empty commit.
  if (previous && JSON.stringify({ ...previous, generatedAt: 0 }) === JSON.stringify({ ...output, generatedAt: 0 })) {
    console.log("No data changes. data/projects.json left untouched.");
    return;
  }

  await mkdir(dirname(OUTPUT_PATH), { recursive: true });
  await writeFile(OUTPUT_PATH, `${JSON.stringify(output, null, 2)}\n`, "utf8");
  console.log(`Wrote data/projects.json with ${projects.length} project(s).`);
}

main().catch((error) => {
  console.error(`error: ${error.message}`);
  process.exit(1);
});
