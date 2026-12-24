import Link from "next/link";
import css from "@/features/admin/admin.module.css";
import { ActionButton, ActionForm } from "@/features/admin/ui";
import { dayTime } from "@/lib/format";
import { NOTES } from "@/lib/perfume";
import { attentionCount, listBans, moderationList, type ModerationFilter } from "@/server/comments";
import { allPerfumes } from "@/server/perfumes";
import { requireUser } from "@/server/session";
import { Field } from "@/components/field";
import { block, erase, erasePerfume, hide, hidePerfume, pin, reply, show, showPerfume, unblock, unpin } from "../../actions";

export const metadata = { title: "Modération" };
const SIZE = 40;
const TABS = [["attention", "À regarder"], ["all", "Tous les messages"], ["visible", "Visibles"], ["hidden", "Masqués"], ["parfums", "Parfums"], ["bloques", "Lecteurs bloqués"]] as const;
type Tab = (typeof TABS)[number][0];

export default async function Page({ searchParams }: { searchParams: Promise<{ voir?: string; q?: string; page?: string }> }) {
  const user = await requireUser();
  const p = await searchParams;
  const tab: Tab = TABS.find(([k]) => k === p.voir)?.[0] ?? (attentionCount() ? "attention" : "all");
  return (
    <>
      <h1>Modération</h1>
      <nav className={css.tabs} aria-label="Voir">{TABS.map(([k, label]) => <Link key={k} href={`/admin/moderation?voir=${k}`} aria-current={k === tab ? "page" : undefined}>{label}</Link>)}</nav>
      {tab === "parfums" ? <Perfumes /> : tab === "bloques" ? <Bans /> : <Messages tab={tab} q={p.q?.slice(0, 80) ?? ""} page={Math.max(0, Math.floor(Number(p.page) || 0))} signature={user.signature} />}
    </>
  );
}

function Messages({ tab, q, page, signature }: { tab: ModerationFilter; q: string; page: number; signature: string }) {
  const found = moderationList(tab, q, page, SIZE + 1);
  const rows = found.slice(0, SIZE);
  const to = (n: number) => `/admin/moderation?${new URLSearchParams({ voir: tab, ...(q && { q }), page: String(n) })}`;
  return (
    <>
      <form className={css.row} role="search">
        <input type="hidden" name="voir" value={tab} />
        <Field><input name="q" defaultValue={q} placeholder="Pseudo ou mot" aria-label="Chercher un message" type="search" /></Field>
        <button className="btn small">Chercher</button>
      </form>
      {rows.length === 0 && <p>{q ? "Aucun message ne correspond." : tab === "attention" ? "Rien à regarder. Les messages signalés ou retenus arriveront ici." : "Aucun message pour l’instant."}</p>}
      <ul className={css.list}>
        {rows.map((c) => (
          <li key={c.id}>
            <div className={css.who}>
              <b>{c.name}</b>
              <span>{dayTime(c.created_at)}</span>
              <span>{c.scope === "passage" ? <Link href={`/recit#p-${c.block_id}`}>Sur un passage</Link> : <Link href="/livre-d-or">Livre d’or</Link>}{c.parent_id ? ", réponse" : ""}</span>
              {c.status === "hidden" && <span className={css.flag}>Masqué{c.reason && ` : ${c.reason}`}</span>}
              {c.hearts > 0 && <span>{c.hearts} cœur{c.hearts > 1 ? "s" : ""}</span>}
              {c.reports > 0 && <span className={css.flag}>{c.reports} signalement{c.reports > 1 ? "s" : ""}</span>}
              {c.banned === 1 && <span className={css.flag}>Lecteur bloqué</span>}
            </div>
            {c.reasons.length > 0 && (
              <ul className={css.reasons} aria-label="Raisons des signalements">
                {[...Map.groupBy(c.reasons, (r) => r)].map(([r, same]) => <li key={r}>{r}{same.length > 1 && ` (${same.length} fois)`}</li>)}
              </ul>
            )}
            {c.quote && <p className={css.quote}>«&nbsp;{c.quote}&nbsp;»</p>}
            <p className={css.body}>{c.body}</p>
            <div className={css.row}>
              {(c.status === "hidden" || c.reports > 0) && <ActionButton run={show.bind(null, c.id)}>{c.status === "hidden" ? "Publier" : "Laisser en ligne"}</ActionButton>}
              {c.status === "visible" && <ActionButton run={hide.bind(null, c.id)}>Masquer</ActionButton>}
              <ActionButton run={erase.bind(null, c.id)} danger confirm="Supprimer pour toujours, avec ses réponses ?">Supprimer</ActionButton>
              {c.visitor && !c.banned && !c.staff && <ActionButton run={block.bind(null, c.id)} danger confirm="Bloquer ce lecteur et masquer tous ses messages ?">Bloquer</ActionButton>}
            </div>
            {c.status === "visible" && !c.staff && (
              <details className={css.replyBox}>
                <summary>Répondre</summary>
                {signature ? <ActionForm action={reply.bind(null, c.id)} submit={`Répondre en tant que ${signature}`} small><Field><label htmlFor={`r${c.id}`}>Votre réponse, visible par tous</label><textarea id={`r${c.id}`} name="reponse" maxLength={1500} required /></Field></ActionForm>
                : <p>Choisissez d’abord votre signature publique dans les <Link href="/admin/reglages">réglages</Link>.</p>}
              </details>
            )}
          </li>
        ))}
      </ul>
      {(page > 0 || found.length > SIZE) && <nav className={css.row} aria-label="Pages">{page > 0 && <Link className="btn small" href={to(page - 1)}>Plus récents</Link>}{found.length > SIZE && <Link className="btn small" href={to(page + 1)}>Plus anciens</Link>}</nav>}
    </>
  );
}

function Perfumes() {
  const list = allPerfumes();
  if (!list.length) return <p>Aucun parfum pour l’instant.</p>;
  return (
    <ul className={css.list}>
      {list.map((p) => (
        <li key={p.id}>
          <div className={css.who}><b>{p.name}</b><span>{dayTime(p.at)}</span>{p.pinned && <span>Épinglé en haut de l’étagère</span>}{p.hidden && <span className={css.flag}>Masqué</span>}</div>
          <p>{NOTES.filter((n) => p.notes[n.id]).map((n) => n.name).join(", ")}</p>
          <div className={css.row}>
            {!p.hidden && <ActionButton run={(p.pinned ? unpin : pin).bind(null, p.id)}>{p.pinned ? "Détacher" : "Épingler"}</ActionButton>}
            <ActionButton run={(p.hidden ? showPerfume : hidePerfume).bind(null, p.id)}>{p.hidden ? "Montrer" : "Masquer"}</ActionButton>
            <ActionButton run={erasePerfume.bind(null, p.id)} danger confirm="Supprimer ce parfum pour toujours ?">Supprimer</ActionButton>
          </div>
        </li>
      ))}
    </ul>
  );
}
function Bans() {
  const list = listBans();
  if (!list.length) return <p>Personne n’est bloqué. Un blocage dure un an au plus.</p>;
  return (
    <ul className={css.list}>
      {list.map((b) => <li key={b.visitor}><div className={css.who}><b>{b.name}</b><span>Bloqué le {dayTime(b.created_at)}</span></div><div className={css.row}><ActionButton run={unblock.bind(null, b.visitor)}>Débloquer</ActionButton></div></li>)}
    </ul>
  );
}
