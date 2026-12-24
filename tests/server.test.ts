import { beforeEach, describe, expect, it } from "vitest";
import { closeSession, login, openSession, userOf } from "@/server/auth";
import { dashboard, record, sourceOf } from "@/server/audience";
import { addComment, ban, bookComments, moderationList, passageThreads, report, setStatus, suspicion } from "@/server/comments";
import { db } from "@/server/db";
import { addPerfume, latestPerfumes, NewPerfume } from "@/server/perfumes";
import { getSettings, saveSettings } from "@/server/settings";
import { currentStory, listVersions, saveStory, StaleVersionError } from "@/server/story-repo";
import { allow, sameOrigin, visitorOf } from "@/server/visitor";

const TEXT = "@elle\n\nLa rue dort et je marche sans bruit vers la grille.\n\n---\n\n@coureur\n\nJe rentre tard, il pleut encore.";
const headers = (ip = "1.2.3.4", more = {}) => new Headers({ "x-forwarded-for": ip, "user-agent": "Mozilla/5.0 Firefox", host: "site.test", ...more });

beforeEach(() => {
  for (const t of ["comments", "reports", "bans", "perfumes", "views", "readings", "sessions", "users", "story_versions", "settings"]) db().run(`DELETE FROM ${t}`);
});

describe("access", () => {
  beforeEach(() => {
    Object.assign(process.env, { ADMIN_LOGIN: "Ada", ADMIN_PASSWORD: "une phrase assez longue", AUTHOR_LOGIN: "Bea", AUTHOR_PASSWORD: "court" });
  });
  it("knows only the accounts of the environment", () => {
    expect(login("ada", "une phrase assez longue")?.name).toBe("Ada");
    expect(login("ada", "une autre phrase longue")).toBeNull();
    expect(login("inconnue", "une phrase assez longue")).toBeNull();
    expect(login("", "")).toBeNull();
    expect(login("Bea", "court")).toBeNull();
    expect(JSON.stringify(db().all("SELECT * FROM users"))).not.toContain("phrase");
  });
  it("opens and closes sessions without storing the token", () => {
    const user = login("Ada", "une phrase assez longue")!;
    const t = openSession(user.id);
    expect(userOf(t)?.id).toBe(user.id);
    expect(JSON.stringify(db().all("SELECT * FROM sessions"))).not.toContain(t);
    closeSession(t);
    expect(userOf(t)).toBeNull();
  });
  it("closes the sessions of a password that changed", () => {
    const t = openSession(login("Ada", "une phrase assez longue")!.id);
    process.env.ADMIN_PASSWORD = "une phrase toute neuve";
    expect(userOf(t)).toBeNull();
  });
});

describe("story versions", () => {
  it("keeps every version and refuses to overwrite someone else's work", () => {
    const v1 = saveStory(TEXT, "Ada");
    const v2 = saveStory(TEXT.replace("tard", "tôt"), "Ada", "heure", v1);
    expect(listVersions()).toHaveLength(2);
    expect(currentStory().version).toBe(v2);
    expect(() => saveStory(TEXT, "Bob", "", v1)).toThrow(StaleVersionError);
    expect(saveStory(TEXT.replace("tard", "tôt"), "Ada")).toBe(v2);
  });
});

describe("comments", () => {
  const say = (body: string, v = "v1", more = {}) => addComment({ name: "Lou", body, ...more }, v);
  it("publishes at once and threads replies one level deep", () => {
    const a = say("Très beau").comment;
    const b = say("Oui", "v2", { parentId: a.id }).comment;
    const c = say("Encore oui", "v3", { parentId: b.id }).comment;
    expect(c.parentId).toBe(a.id);
    expect(bookComments()).toHaveLength(3);
    setStatus(a.id, "hidden");
    expect(bookComments()).toHaveLength(0);
  });
  it("ties a comment to a passage and follows it through edits", () => {
    saveStory(TEXT, "Ada");
    const block = currentStory().story[0]!.blocks[0]!;
    say("Quelle image", "v1", { passage: { blockId: block.id, start: 0, end: 11 } });
    expect(passageThreads()[0]).toMatchObject({ quote: "La rue dort", start: 0 });
    saveStory(TEXT.replace("La rue dort", "Ce soir, La rue dort"), "Ada");
    expect(passageThreads()[0]).toMatchObject({ start: 9 });
    saveStory(TEXT.replace("La rue dort et", "Tout dort et"), "Ada");
    expect(passageThreads()).toHaveLength(0);
    expect(() => say("x!", "v1", { passage: { blockId: block.id, start: 0, end: 9999 } })).toThrow(/changé/);
  });
  it("holds blocked words and link spam, refuses duplicates and staff names", () => {
    saveSettings({ blockedWords: "Zut, gros mot" });
    expect(say("ZÛT alors").held).toBe(true);
    expect(say("un gros  mot").held).toBe(true);
    expect(suspicion("zutiste", "zut")).toBe("");
    expect(say("http://a.fr et http://b.fr").held).toBe(true);
    say("Bonjour");
    expect(() => say("Bonjour")).toThrow(/déjà/);
    expect(() => addComment({ name: "L’Autrice", body: "coucou" }, "v9")).toThrow(/réservé/);
    expect(bookComments()).toHaveLength(1);
  });
  it("hides a message reported by several readers, until someone restores it", () => {
    const { id } = say("Discutable").comment;
    for (const v of ["a", "a", "b"]) report(id, v);
    expect(bookComments()).toHaveLength(1);
    expect(moderationList("attention")[0]?.reports).toBe(2);
    report(id, "c");
    expect(bookComments()).toHaveLength(0);
    setStatus(id, "visible");
    expect(moderationList("attention")).toHaveLength(0);
    report(id, "d");
    expect(bookComments()).toHaveLength(1);
  });
  it("blocks a visitor and hides what they wrote", () => {
    const { id } = say("Spam un").comment;
    ban(id);
    expect(bookComments()).toHaveLength(0);
    expect(() => say("Spam deux")).toThrow();
  });
  it("can be closed", () => {
    saveSettings({ commentsOpen: false });
    expect(() => say("Trop tard")).toThrow(/fermés/);
    expect(getSettings().creditName).toBe("Ugravis");
  });
});

describe("perfumes", () => {
  it("exist only once, by name and by recipe", () => {
    addPerfume({ name: "Minuit", notes: { cacao: 2, pluie: 1 } }, "v");
    expect(() => addPerfume({ name: "minuit", notes: { cacao: 1, pluie: 1 } }, "v")).toThrow(/déjà pris/);
    expect(() => addPerfume({ name: "Autre", notes: { pluie: 1, cacao: 2 } }, "v")).toThrow(/exactement/);
    expect(latestPerfumes()).toHaveLength(1);
    expect(NewPerfume.safeParse({ name: "Faux", notes: { soufre: 1, pluie: 1 } }).success).toBe(false);
  });
});

describe("audience", () => {
  it("counts people, not addresses, and leaves bots out", () => {
    const view = { type: "view", path: "/", ref: "https://l.instagram.com/x", width: 390 } as const;
    record(view, headers());
    record(view, headers());
    record(view, headers("5.6.7.8"));
    record(view, headers("9.9.9.9", { "user-agent": "Googlebot" }));
    record(view, headers("9.9.9.9", { dnt: "1" }));
    record({ type: "read", id: "abcdefgh", furthest: 40, seconds: 60 }, headers());
    record({ type: "read", id: "abcdefgh", furthest: 98, seconds: 900 }, headers());
    const d = dashboard(7);
    expect(d.now).toMatchObject({ views: 3, visitors: 2, started: 1, finished: 1, seconds: 900 });
    expect(d.sources).toEqual([{ label: "Instagram", n: 2 }]);
    expect(d.series).toHaveLength(7);
    expect(JSON.stringify(db().all("SELECT * FROM views"))).not.toContain("1.2.3.4");
  });
  it("names sources", () => {
    expect(sourceOf("", "site.test")).toBe("Accès direct");
    expect(sourceOf("https://site.test/a", "site.test:3000")).toBe("");
    expect(sourceOf("https://www.blog.fr/", "site.test")).toBe("blog.fr");
  });
});

describe("requests", () => {
  it("limits bursts", () => {
    expect([1, 2, 3].map(() => allow("k", 2, 1000, 5000))).toEqual([true, true, false]);
    expect(allow("k", 2, 1000, 7000)).toBe(true);
  });
  it("trusts only the address added last", () => expect(visitorOf(headers("6.6.6.6, 1.2.3.4"))).toBe(visitorOf(headers())));
  it("refuses other sites", () => {
    expect(sameOrigin(headers("1", { origin: "https://site.test" }))).toBe(true);
    expect(sameOrigin(headers("1", { origin: "https://evil.test" }))).toBe(false);
    expect(sameOrigin(headers())).toBe(false);
  });
});
