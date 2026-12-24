/** Safe copy of the live database into data/backups, keeping the last 30. */
import { mkdirSync, readdirSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { db } from "@/server/db";

const dir = join(dirname(process.env.DATABASE_PATH ?? "./data/site.db"), "backups");
mkdirSync(dir, { recursive: true });
const file = join(dir, `site-${new Date().toISOString().replace(/[:.]/g, "-")}.db`);
db().backupTo(file);
for (const old of readdirSync(dir).filter((f) => /^site-.*\.db$/.test(f)).sort().slice(0, -30)) rmSync(join(dir, old));
console.log(file);
