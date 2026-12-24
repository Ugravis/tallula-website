import { beforeEach, describe, expect, it } from "vitest";
import { z } from "zod";
import { hashPassword } from "@/lib/password";
import { closeSession, deviceMark, isKnownDevice, login, openSession, userOf } from "@/server/auth";
import { dashboard, record, sourceOf } from "@/server/audience";
import { addComment, ban, bookComments, heart, moderationList, NewComment, passageThreads, report, setStatus, suspicion } from "@/server/comments";
import { db } from "@/server/db";
import { addPerfume, latestPerfumes, NewPerfume } from "@/server/perfumes";
import { getSettings, saveSettings } from "@/server/settings";
import { currentStory, listVersions, saveStory, StaleVersionError } from "@/server/story-repo";
import { readJson } from "@/server/http";
import { allow, network, sameOrigin, visitorOf } from "@/server/visitor";

const TEXT = "@elle\n\nLa rue dort et je marche sans bruit vers la grille.\n\n---\n\n@coureur\n\nJe rentre tard, il pleut encore.";
const headers = (ip = "1.2.3.4", more = {}) => new Headers({ "x-forwarded-for": ip, "user-agent": "Mozilla/5.0 Firefox", host: "site.test", ...more });

beforeEach(() => {
  for (const t of ["hearts", "comments", "reports", "bans", "perfumes", "views", "readings", "sessions", "users", "story_versions", "settings"]) db().run(`DELETE FROM ${t}`);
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
  it("accepts a hash in place of the password, and refuses a broken one", () => {
    process.env.ADMIN_PASSWORD = hashPassword("une phrase assez longue");
    const user = login("Ada", "une phrase assez longue")!;
    expect(userOf(openSession(user.id))?.name).toBe("Ada");
    expect(login("Ada", process.env.ADMIN_PASSWORD)).toBeNull();
    process.env.ADMIN_PASSWORD = "scrypt:abc:def";
    expect(login("Ada", "scrypt:abc:def")).toBeNull();
  });
  it("recognises a browser that signed in before", () => {
    expect(isKnownDevice(" ada", deviceMark("Ada"))).toBe(true);
    expect(isKnownDevice("Bea", deviceMark("Ada"))).toBe(false);
    expect(isKnownDevice("Ada", undefined)).toBe(false);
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
  it("counts one heart per reader, taken back at will, and stops one address from piling them up", () => {
    const { id } = say("Un mot").comment;
    const reader = (n: number) => `reader-number-${n}-xxxx`;
    expect(heart(id, reader(1), "home", true)).toBe(1);
    expect(heart(id, reader(1), "home", true)).toBe(1);
    expect(heart(id, reader(2), "home", true)).toBe(2);
    expect(bookComments()[0]!.hearts).toBe(2);
    expect(heart(id, reader(1), "elsewhere", false)).toBe(1);
    for (const n of [3, 4, 5, 6]) heart(id, reader(n), "home", true);
    expect(() => heart(id, reader(7), "home", true)).toThrow(/beaucoup/);
    expect(heart(id, reader(7), "other", true)).toBe(6);
    setStatus(id, "hidden");
    expect(() => heart(id, reader(8), "other", true)).toThrow(/plus/);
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
  it("removes hidden characters and sees through look-alike names", () => {
    const { name, body } = NewComment.parse({ name: "Lou\u202E\u200B", body: "Zalgo e\u0301\u0302\u0303\u0304\u0305 👩\u200D💻" });
    expect(name).toBe("Lou");
    expect(body).toContain("👩\u200D💻");
    expect(body.match(/\p{M}/gu)?.length).toBeLessThan(3);
    expect(() => addComment({ name: "L’аutriсe", body: "coucou" }, "v9")).toThrow(/réservé/);
    expect(() => addComment({ name: "Ａｄｍｉｎ", body: "coucou" }, "v9")).toThrow(/réservé/);
  });
  it("holds a wave of messages for a look", () => {
    for (let i = 0; i < 60; i++) expect(say(`message ${i}`, `w${i}`).held).toBe(false);
    expect(say("un de trop", "w99").held).toBe(true);
    expect(moderationList("attention")[0]?.reason).toBe("afflux de messages");
  });
  it("hides a message reported by several readers, until someone restores it", () => {
    const { id } = say("Discutable").comment;
    for (const v of ["a", "a", "b"]) report(id, v, `Raison de ${v}`);
    expect(bookComments()).toHaveLength(1);
    expect(moderationList("attention")[0]?.reports).toBe(2);
    expect(moderationList("attention")[0]?.reasons).toEqual(["Raison de a", "Raison de b"]);
    report(id, "c");
    expect(bookComments()).toHaveLength(0);
    setStatus(id, "visible");
    expect(moderationList("attention")).toHaveLength(0);
    expect(moderationList("all")[0]?.reasons).toEqual([]);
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
  it("counts a whole IPv6 network as one caller", () => {
    expect(network("2001:db8::1")).toBe(network("2001:0db8:0:0:9:8:7:6"));
    expect(network("2001:db8:1::1")).not.toBe(network("2001:db8:2::1"));
    expect(network("::ffff:1.2.3.4")).toBe("1.2.3.4");
  });
  it("stops reading a body that is too long, even when its length is not announced", async () => {
    const send = (body: string) => readJson(new Request("https://site.test/", { method: "POST", headers: headers("1", { origin: "https://site.test" }), body: new Blob([body]).stream(), duplex: "half" } as RequestInit), z.object({ a: z.string() }), 50);
    expect(await send('{"a":"é"}')).toEqual({ data: { a: "é" } });
    const long = await send(`{"a":"${"x".repeat(100)}"}`);
    expect("refusal" in long && long.refusal.status).toBe(413);
  });
  it("refuses other sites", () => {
    expect(sameOrigin(headers("1", { origin: "https://site.test" }))).toBe(true);
    expect(sameOrigin(headers("1", { origin: "https://evil.test" }))).toBe(false);
    expect(sameOrigin(headers())).toBe(false);
  });
});
