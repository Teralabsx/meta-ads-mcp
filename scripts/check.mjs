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

// The tool list: 29 unique names, and docs/tools.md lists exactly these.
const TOOL_COUNT = 29;
const tools = new Set(json["tools.json"] ?? []);
if (tools.size !== TOOL_COUNT || (json["tools.json"] ?? []).length !== TOOL_COUNT) fail("tools.json", `expected ${TOOL_COUNT} unique tools, found ${tools.size}`);
if (!text["docs/tools.md"].includes(`The ${TOOL_COUNT} tools`)) fail("docs/tools.md", `must say The ${TOOL_COUNT} tools`);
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
for (const file of [".mcp.json", "configs/cursor/mcp.json", "configs/vscode/mcp.json", "gemini-extension.json"]) {
  const servers = json[file]?.mcpServers ?? json[file]?.servers ?? {};
  if ((servers["tera-ads"]?.url ?? servers["tera-ads"]?.httpUrl) !== SERVER) fail(file, `tera-ads must point at ${SERVER}`);
}
if (json["gemini-extension.json"]?.version !== json[".claude-plugin/plugin.json"]?.version) fail("gemini-extension.json", "version must match plugin.json");
if (!text[json["gemini-extension.json"]?.contextFileName ?? ""]) fail("gemini-extension.json", "contextFileName must name a file in the repo");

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

// The folder submitted to Claude's directory holds only the plugin, and stays identical to the root copy.
const DIR = "plugins/tera-ads";
const dirPlugin = json[`${DIR}/.claude-plugin/plugin.json`] ?? {};
for (const field of ["name", "version", "repository", "license"]) {
  if (dirPlugin[field] !== plugin[field]) fail(`${DIR}/.claude-plugin/plugin.json`, `${field} differs from .claude-plugin/plugin.json`);
}
if (text[`${DIR}/.mcp.json`] !== text[".mcp.json"]) fail(`${DIR}/.mcp.json`, "differs from .mcp.json");
const dirSkills = readdirSync(join(ROOT, DIR, "skills"));
for (const skill of new Set([...skills, ...dirSkills])) {
  const file = `${DIR}/skills/${skill}/SKILL.md`;
  if (text[file] !== text[`skills/${skill}/SKILL.md`]) fail(file, `differs from skills/${skill}/SKILL.md`);
  if (!text[`${DIR}/README.md`]?.includes(`(skills/${skill}/SKILL.md)`)) fail(`${DIR}/README.md`, `skills table misses ${skill}`);
}
const ALLOWED = /^plugins\/tera-ads\/(\.claude-plugin\/(plugin\.json|icon\.png)|\.mcp\.json|README\.md|LICENSE|skills\/[a-z-]+\/SKILL\.md)$/;
for (const file of Object.keys(text).filter((f) => f.startsWith(`${DIR}/`) && !ALLOWED.test(f))) {
  fail(file, "the directory folder holds only plugin.json, the icon, .mcp.json, README.md, LICENSE and skills");
}

// The ChatGPT and Codex package (OpenAI's plugin portal limits).
const OPENAI = "openai/.codex-plugin/plugin.json";
const openai = json[OPENAI] ?? {};
const face = openai.interface ?? {};
const limits = { displayName: 30, shortDescription: 30, longDescription: 4000, developerName: 80 };
for (const [field, max] of Object.entries(limits)) {
  if (!face[field] || face[field].length > max) fail(OPENAI, `interface.${field} is required and at most ${max} characters`);
}
if (!openai.description || openai.description.length > 4000) fail(OPENAI, "description is required and at most 4000 characters");
for (const field of ["version", "skills", "category"].filter((f) => !(openai[f] ?? face[f]))) fail(OPENAI, `${field} is required`);
if (!openai.author?.name) fail(OPENAI, "author.name is required");
if (openai.apps || openai.hooks) fail(OPENAI, "OpenAI rejects packages with apps or hooks");
if (openai.mcpServers !== "./.mcp.json") fail(OPENAI, "mcpServers must be ./.mcp.json");
const remote = json["openai/.mcp.json"]?.mcpServers?.["tera-ads"] ?? {};
if (remote.url !== SERVER || remote.headers) fail("openai/.mcp.json", `tera-ads must point at ${SERVER} with no headers`);
if (remote.extensions?.["com.openai"]?.auth?.client?.mode !== "dcr") fail("openai/.mcp.json", "OAuth must use dynamic client registration");
if (JSON.stringify(remote).match(/clientSecret|client_secret/i)) fail("openai/.mcp.json", "never a client secret in the package");
const caps = face.capabilities ?? [];
if (!caps.length || caps.length > 20 || caps.some((c) => c.length > 120)) fail(OPENAI, "1-20 capabilities of at most 120 characters");
const prompts = face.defaultPrompt ?? [];
if (prompts.length > 3 || new Set(prompts).size !== prompts.length || prompts.some((p) => p.length > 128)) fail(OPENAI, "at most 3 unique default prompts of at most 128 characters");
for (const field of ["websiteURL", "supportURL", "privacyPolicyURL", "termsOfServiceURL"]) {
  if (!/^https:\/\/teraads\.co(\/[\w/-]*)?$/.test(face[field] ?? "")) fail(OPENAI, `${field} must be a teraads.co https page`);
}
for (const field of ["brandColor", "brandColorDark"]) if (!/^#[0-9A-F]{6}$/i.test(face[field] ?? "")) fail(OPENAI, `${field} must be #RRGGBB`);
for (const field of ["logo", "composerIcon"]) {
  const path = (face[field] ?? "").replace(/^\.\//, "openai/");
  if (!text[path]) fail(OPENAI, `${field} ${face[field]} is missing`);
  else if (path.endsWith(".svg") && !/<svg[^>]*\swidth="(\d+)"[^>]*\sheight="\1"/.test(text[path])) fail(path, "an SVG icon needs equal width and height");
}
const cases = openai.extensions?.["com.openai"]?.review?.test_cases ?? {};
if ((cases.positive ?? []).length !== 5 || (cases.negative ?? []).length !== 3) fail(OPENAI, "review needs exactly 5 positive and 3 negative test cases");
for (const item of cases.positive ?? []) {
  for (const field of ["description", "prompt", "tools_triggered", "expected_behavior"]) if (!item[field]) fail(OPENAI, `a positive case lacks ${field}`);
  for (const tool of (item.tools_triggered ?? "").split(/,\s*/)) if (!tools.has(tool)) fail(OPENAI, `test case triggers unknown tool ${tool}`);
}
for (const item of cases.negative ?? []) if (!item.description || !item.prompt) fail(OPENAI, "a negative case needs a description and a prompt");
if (/pipeboard|madgicx|adrails|adspirer|ryze|gomarble/i.test(text[OPENAI] ?? "")) fail(OPENAI, "never names another product");

// --live: every teraads.co page linked from the docs opens.
if (process.argv.includes("--live")) {
  const pages = new Set(docs.flatMap((file) => [...text[file].matchAll(/https:\/\/teraads\.co(?=[/?#\s`"')\]]|$)[^\s`"')\]]*/g)].map((m) => m[0])));
  for (const field of ["websiteURL", "supportURL", "privacyPolicyURL", "termsOfServiceURL"]) if (face[field]) pages.add(face[field]);
  pages.delete(SERVER);
  // Only ever fetch teraads.co itself, and never follow a redirect elsewhere.
  let pending = [...pages].filter((page) => {
    const url = new URL(page);
    const ours = url.hostname === "teraads.co" && !url.port && !page.includes("@");
    if (!ours) fail("links", `${page} is not a teraads.co page`);
    return ours;
  });
  const open = (page) => fetch(new URL(page), { redirect: "manual", signal: AbortSignal.timeout(20000) })
    .then((response) => ({ status: response.status, retry: response.status >= 500 }))
    .catch((error) => ({ status: `${error.message}${error.cause?.code ? ` (${error.cause.code})` : ""}`, retry: true }));
  // A page that doesn't answer, or answers with a server error, is tried again 10 and 30 seconds later, so a
  // moment's network trouble on the machine running this is not reported as a broken link. A 404 fails at once.
  const results = new Map();
  for (const wait of [0, 10_000, 30_000]) {
    if (!pending.length) break;
    if (wait) console.log(`trying ${pending.length} page(s) again in ${wait / 1000}s`);
    await new Promise((resolve) => setTimeout(resolve, wait));
    for (const page of pending) results.set(page, await open(page));
    pending = pending.filter((page) => results.get(page).retry);
  }
  for (const [page, { status }] of results) if (status !== 200) fail("links", `${page} returned ${status}`);
  console.log(`checked ${pages.size} teraads.co pages`);
}

if (problems.length) {
  console.error(problems.join("\n"));
  console.error(`\n${problems.length} problem(s)`);
  process.exit(1);
}
console.log(`ok: ${Object.keys(text).length} files, ${tools.size} tools, ${skills.length} skills`);
