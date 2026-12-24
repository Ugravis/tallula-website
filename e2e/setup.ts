/** Fresh demo database, two invitations and three weeks of made-up visits. */
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";

mkdirSync("data", { recursive: true });
for (const end of ["", "-wal", "-shm"]) rmSync(`data/e2e.db${end}`, { force: true });
process.env.DATABASE_PATH = "data/e2e.db";
const { saveStory } = await import("@/server/story-repo");
const { invite } = await import("@/server/auth");
const { db } = await import("@/server/db");
const { shift } = await import("@/server/audience");
const { parisDay } = await import("@/server/visitor");

saveStory(readFileSync("content/demo.txt", "utf8"), "Import", "Texte de démonstration");
writeFileSync("data/e2e.json", JSON.stringify({ token: invite("Testeuse") }));
let seed = 11;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const pick = <T,>(list: T[]) => list[Math.floor(rnd() ** 1.7 * list.length)]!;
const today = parisDay();
db().tx(() => {
  for (let d = 0; d < 45; d++) {
    const day = shift(today, -d);
    for (let v = 0; v < 12 + (45 - d) * 0.5 + rnd() * 14; v++) {
      const [visitor, source, device] = [`v${d}-${v}`, pick(["Instagram", "Accès direct", "Google", "Threads", "Babelio"]), pick(["Mobile", "Ordinateur", "Tablette"])];
      const hour = Math.floor(18 + rnd() * 6 - rnd() * rnd() * 14);
      for (const path of ["/", "/recit", "/presences", "/cabinet", "/orgue-a-parfums"].slice(0, 1 + Math.floor(rnd() * 5))) db().run("INSERT INTO views (day, hour, path, visitor, source, device) VALUES (?, ?, ?, ?, ?, ?)", day, hour, path, visitor, source, device);
      if (rnd() > 0.4) {
        const far = Math.min(100, Math.round(8 + rnd() ** 0.55 * 100));
        db().run("INSERT INTO readings VALUES (?, ?, ?, ?, ?)", `lecture-${d}-${v}`, day, visitor, far, far * 21);
      }
    }
  }
});
db().close();
