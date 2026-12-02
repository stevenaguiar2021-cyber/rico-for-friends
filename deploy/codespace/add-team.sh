#!/bin/bash
# Adds a team (a package JSON such as teams/rico-studio.json) to the RicoBot running in this codespace, once.
# Imported skills arrive switched off and bots at Full access; this switches the team's skills on and sets each new
# bot to ask before running commands ("edits": file edits go ahead, commands wait for a yes).
# Run again after the team file changes and it brings the bots already there up to date instead of adding more:
# missing skills, the newer mascot (unless you picked your own) and the caveman voice line. Nothing is duplicated.
#   bash deploy/codespace/add-team.sh                 # teams/rico-studio.json
#   bash deploy/codespace/add-team.sh teams/other.json
#   bash deploy/codespace/add-team.sh --first-run     # start.sh: the starter team, once per data folder
set -euo pipefail

here="$(cd "$(dirname "$0")" && pwd)"
first_run=""
if [ "${1:-}" = "--first-run" ]; then first_run=1; shift; fi
team="${1:-$here/../../teams/rico-studio.json}"
marker="${OMB_DATA_DIR:-$HOME/.openmausbot}/.rico-starter-team"
# A starter team someone deleted on purpose stays deleted: the marker outlives the bots.
if [ -n "$first_run" ] && [ -f "$marker" ]; then exit 0; fi
api="http://127.0.0.1:${OMB_PORT:-8799}"
approval="${RICOBOT_TEAM_APPROVAL:-edits}"

[ -f "$team" ] || { echo "No team file at $team" >&2; exit 1; }
curl -sf "$api/api/health" > /dev/null || { echo "RicoBot isn't running yet. Run: bash deploy/codespace/start.sh" >&2; exit 1; }

node - "$api" "$approval" "$team" "$first_run" <<'EOF'
const [api, approval, file, firstRun] = process.argv.slice(2);
const pkg = JSON.parse(require("fs").readFileSync(file, "utf8")).package;
// Looks earlier releases of this team gave its bots; a bot still wearing one gets the newer mascot.
const EARLIER_LOOKS = new Set(["cursor", "obj-magnifier", "obj-palette", "obj-rocket", "shield", "obj-brain", "lake-beastling", "flatwoods-jelly", "mothray", "wendigo-whisper", "chupacrab", "krakenling", "gloomgazer", "nessie"]);

const call = async (path, method = "GET", body) => {
  const response = await fetch(api + path, { method, headers: { "content-type": "application/json" }, body: body && JSON.stringify(body) });
  if (!response.ok) throw new Error(`${method} ${path}: ${response.status} ${await response.text()}`);
  return response.json();
};
const skillText = (name) => pkg.skills?.entries.find((entry) => entry.name === name);
const voiceLine = (soul) => soul?.split("\n").find((line) => line.includes("caveman skill"))?.trim();

async function switchOnSkills(bot) {
  const { skills } = await call(`/api/bots/${bot.id}/skills`);
  for (const skill of skills.filter((one) => !one.enabled)) await call(`/api/bots/${bot.id}/skills/${skill.name}`, "PATCH", { enabled: true });
  return skills.map((skill) => skill.name);
}

async function add() {
  const imported = await call("/api/teams/import?mode=add", "POST", { format: "openmaus.package", version: 1, package: pkg });
  for (const bot of imported.bots) {
    const skills = await switchOnSkills(bot);
    await call(`/api/bots/${bot.id}`, "PATCH", { approvalMode: approval });
    console.log(`  + ${bot.name}${bot.title ? ` (${bot.title})` : ""}: ${skills.length} skills on`);
  }
  console.log(`\nAdded the "${imported.name}" team: ${imported.bots.length} bots, ${imported.groups.length} channels and ${imported.routines.length} routines (paused).`);
}

async function update(existing) {
  for (const agent of pkg.agents) {
    const bot = existing.find((one) => one.name === agent.name);
    if (!bot) { console.log(`  - ${agent.name}: not found (renamed or removed), left alone`); continue; }
    const changes = [];
    const look = agent.appearance?.mascotBody;
    if (look && look !== bot.mascotBody && EARLIER_LOOKS.has(bot.mascotBody ?? "cursor")) {
      await call(`/api/bots/${bot.id}`, "PATCH", { mascotBody: look, ...(agent.appearance.mascotExpression ? { mascotExpression: agent.appearance.mascotExpression } : {}) });
      changes.push(`now a ${look}`);
    }
    const voice = voiceLine(agent.soul);
    if (voice && !(bot.soul ?? "").includes("caveman skill")) {
      await call(`/api/bots/${bot.id}/profile`, "PATCH", { soul: `${(bot.soul ?? "").trimEnd()}\n\n${voice}\n` });
      changes.push("caveman voice");
    }
    const have = new Set(await switchOnSkills(bot));
    for (const name of agent.skills ?? []) {
      const entry = skillText(name);
      if (have.has(name) || !entry) continue;
      await call(`/api/bots/${bot.id}/skill-template`, "POST", {
        name, description: entry.description, source: entry.source ?? `package:${pkg.id}`, text: entry.instructions, enabled: true,
      });
      changes.push(`+${name} skill`);
    }
    console.log(`  ~ ${bot.name}: ${changes.length ? changes.join(", ") : "already up to date"}`);
  }
  console.log(`\nThe "${pkg.name}" team is up to date. Nothing was duplicated.`);
}

(async () => {
  const { bots } = await call("/api/bots");
  const existing = bots.filter((bot) => (bot.installedPackage?.id ?? bot.installedPackage) === pkg.id);
  if (firstRun) {
    if (!existing.length) await add();
    return;
  }
  await (existing.length ? update(existing) : add());
  console.log("Your Chief of Staff is unchanged. Reload RicoBot to see the team.");
})().catch((error) => { console.error(error.message); process.exit(1); });
EOF
if [ -n "$first_run" ]; then mkdir -p "$(dirname "$marker")" && date -u +%FT%TZ > "$marker"; fi
