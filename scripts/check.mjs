#!/usr/bin/env node
// Checks that this repo says only what the Tera Ads server does: tool names, the server address,
// the repo name, the skills and the wording of the safety promises. `--live` also opens every
// teraads.co link. Node 18 or later, no packages.

import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = new URL("..", import.meta.url).pathname;
const SERVER = "https://teraads.co/mcp";
const BANNED = [
  /every change (can|is) (be )?undo/i,
  /undo (any|every|all) change/i,
  /we guarantee|guaranteed (results|profit|sales|roas)/i,
  /₹|\bINR\b|\blakh\b|\bcrore\b/,
  /terra ads/i,
];
const TOOL_LIKE = /^(get|list|search|create|set|estimate|pause|resume|duplicate)(_[a-z]+)*$/;

const problems = [];
const fail = (file, message) => problems.push(`${file}: ${message}`);

function files(dir = ROOT) {
  return readdirSync(dir).flatMap((name) => {
    if (name === ".git" || name === "node_modules") return [];
    const path = join(dir, name);
    return statSync(path).isDirectory() ? files(path) : [path];
  });
}

const all = files();
const text = Object.fromEntries(all.map((path) => [relative(ROOT, path), readFileSync(path, "utf8")]));
const docs = Object.keys(text).filter((file) => file.endsWith(".md"));

// Every JSON file parses.
const json = {};
for (const file of Object.keys(text).filter((f) => f.endsWith(".json"))) {
  try { json[file] = JSON.parse(text[file]); } catch (error) { fail(file, `not valid JSON (${error.message})`); }
}

// The tool list: 27 unique names, and docs/tools.md lists exactly these.
const tools = new Set(json["tools.json"] ?? []);
if (tools.size !== 27 || (json["tools.json"] ?? []).length !== 27) fail("tools.json", `expected 27 unique tools, found ${tools.size}`);
const documented = new Set([...text["docs/tools.md"].matchAll(/^\| `([a-z_]+)` \|/gm)].map((m) => m[1]));
for (const tool of tools) if (!documented.has(tool)) fail("docs/tools.md", `missing ${tool}`);
for (const tool of documented) if (!tools.has(tool)) fail("docs/tools.md", `lists unknown tool ${tool}`);

// Every tool named anywhere in the docs and skills exists.
for (const file of docs) {
  for (const [, word] of text[file].matchAll(/`([a-z_]+)`/g)) {
    if (TOOL_LIKE.test(word) && word.includes("_") && !tools.has(word)) fail(file, `names unknown tool ${word}`);
  }
}

// Safety wording and international framing.
for (const file of [...docs, ...Object.keys(json)]) {
  for (const pattern of BANNED) if (pattern.test(text[file])) fail(file, `contains banned wording ${pattern}`);
}

// One server address everywhere.
for (const [file, body] of Object.entries(text)) {
  for (const [url] of body.matchAll(/https?:\/\/[a-z.]*teraads\.co\/mcp[^\s`"')\]]*/g)) {
    if (url !== SERVER) fail(file, `server address ${url} is not ${SERVER}`);
  }
}
for (const file of [".mcp.json", "configs/cursor/mcp.json", "configs/vscode/mcp.json"]) {
  const servers = json[file]?.mcpServers ?? json[file]?.servers ?? {};
  if (servers["tera-ads"]?.url !== SERVER) fail(file, `tera-ads must point at ${SERVER}`);
}

// One repo name everywhere.
const repo = (json[".claude-plugin/plugin.json"]?.repository ?? "").replace("https://github.com/", "");
if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) fail(".claude-plugin/plugin.json", "repository must be https://github.com/<owner>/<name>");
for (const [file, body] of Object.entries(text)) {
  for (const [, slug] of body.matchAll(/github\.com\/([\w.-]+\/[\w.-]+)/g)) {
    if (slug !== repo) fail(file, `links github.com/${slug}, expected ${repo}`);
  }
}
if (!text["README.md"].includes(`claude plugin marketplace add ${repo}`)) fail("README.md", `install command must use ${repo}`);
if (json["server.json"]?.repository?.url !== `https://github.com/${repo}`) fail("server.json", "repository.url must match plugin.json");

// Plugin and marketplace agree.
const plugin = json[".claude-plugin/plugin.json"] ?? {};
const listed = (json[".claude-plugin/marketplace.json"]?.plugins ?? []).find((p) => p.name === plugin.name);
if (!listed) fail(".claude-plugin/marketplace.json", `does not list ${plugin.name}`);
else if (listed.version !== plugin.version) fail(".claude-plugin/marketplace.json", `version ${listed.version} differs from plugin.json ${plugin.version}`);
if (!text["README.md"].includes(`claude plugin install ${plugin.name}@${json[".claude-plugin/marketplace.json"]?.name}`)) {
  fail("README.md", "install command must match the plugin and marketplace names");
}

// Every skill has a matching name and a description, and the README lists it.
const skills = readdirSync(join(ROOT, "skills"));
for (const skill of skills) {
  const file = `skills/${skill}/SKILL.md`;
  const front = /^---\nname: (.+)\ndescription: (.+)\n---\n/.exec(text[file] ?? "");
  if (!front) { fail(file, "needs name and description front matter"); continue; }
  if (front[1] !== skill) fail(file, `name ${front[1]} differs from folder ${skill}`);
  if (front[2].length > 1024) fail(file, "description is longer than 1024 characters");
  if (!text["README.md"].includes(`(skills/${skill}/SKILL.md)`)) fail("README.md", `skills table misses ${skill}`);
}
const count = { 6: "six" }[skills.length];
if (!count || !text["README.md"].includes(`${count} skills`)) fail("README.md", `skill count must say ${skills.length}`);

// --live: every teraads.co page linked from the docs opens.
if (process.argv.includes("--live")) {
  const pages = new Set(docs.flatMap((file) => [...text[file].matchAll(/https:\/\/teraads\.co(?=[/?#\s`"')\]]|$)[^\s`"')\]]*/g)].map((m) => m[0])));
  pages.delete(SERVER);
  for (const page of pages) {
    // Only ever fetch teraads.co itself, and never follow a redirect elsewhere.
    const url = new URL(page);
    if (url.hostname !== "teraads.co" || url.username || url.password || url.port) { fail("links", `${page} is not a teraads.co page`); continue; }
    const response = await fetch(url, { redirect: "manual" }).catch((error) => ({ status: error.message }));
    if (response.status !== 200) fail("links", `${page} returned ${response.status}`);
  }
  console.log(`checked ${pages.size} teraads.co pages`);
}

if (problems.length) {
  console.error(problems.join("\n"));
  console.error(`\n${problems.length} problem(s)`);
  process.exit(1);
}
console.log(`ok: ${Object.keys(text).length} files, ${tools.size} tools, ${skills.length} skills`);
