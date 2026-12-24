/**
 * Stops a commit from carrying anything private: words listed in private/forbidden.txt, or any run of
 * eight words from the story. Looks at every version of every file ever committed, and at staged ones.
 * Without private/ (on the CI) there is nothing to compare with.
 */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";

const git = (args: string[], input?: string) => execFileSync("git", args, { encoding: "utf8", input, maxBuffer: 1 << 30 });
if (!existsSync("private/story.txt")) {
  console.log("No private folder here, nothing to compare with.");
  process.exit(0);
}
const words = (s: string) => s.toLowerCase().normalize("NFC").replace(/\*/g, "").match(/[\p{L}\p{N}]+/gu) ?? [];
const RUN = 8;
const story = words(readFileSync("private/story.txt", "utf8"));
const runs = new Set(story.slice(0, 1 - RUN).map((_, i) => story.slice(i, i + RUN).join(" ")));
const forbidden = existsSync("private/forbidden.txt") ? readFileSync("private/forbidden.txt", "utf8").split("\n").map((l) => l.trim().toLowerCase()).filter(Boolean) : [];

const found: string[] = [];
const look = (label: string, text: string) => {
  const low = text.toLowerCase();
  if (forbidden.some((f) => low.includes(f))) found.push(`${label}: a forbidden word`);
  const w = words(text);
  for (let i = 0; i + RUN <= w.length; i++)
    if (runs.has(w.slice(i, i + RUN).join(" "))) return void found.push(`${label}: a passage of the story`);
};
const blobs = new Map<string, string>();
for (const line of git(["ls-files", "-s"]).split("\n").filter(Boolean)) blobs.set(line.split(/\s+/)[1]!, line.split("\t")[1]!);
for (const line of git(["rev-list", "--all", "--objects"]).split("\n").filter(Boolean)) {
  const at = line.indexOf(" ");
  if (at > 0 && line.length > at + 1) blobs.set(line.slice(0, at), line.slice(at + 1));
}
for (const [sha, path] of blobs) {
  look(`name ${path}`, path);
  if (git(["cat-file", "-t", sha]).trim() !== "blob") continue;
  look(path, git(["cat-file", "blob", sha]));
}
// Four merges made on GitHub carry the account's own name. They are already public, and their owner is fine with it.
const ACCEPTED = ["bda8f48", "0705f32", "c531871", "95853d5", "cec3050", "6bdd804", "03c8b65", "5a564d5", "a6ef9e9", "d17fc91", "414ca97", "5221faa", "9cc165b"];
for (const commit of git(["log", "--all", "-z", "--format=%H %an %ae %cn %ce %B"]).split("\0"))
  if (!ACCEPTED.some((h) => commit.startsWith(h))) look(`commit ${commit.slice(0, 7)}`, commit);
if (found.length) {
  console.error([...new Set(found)].join("\n"));
  process.exit(1);
}
console.log(`${blobs.size} files checked, nothing private.`);
