import { toRuns, typeset } from "@/lib/story";

export const Inline = ({ text }: { text: string }) => toRuns(typeset(text)).map((r) => (r.italic ? <em key={r.start}>{r.text}</em> : r.text));

/** Text written in the admin: blank lines make paragraphs, *stars* make italics. */
export const Rich = ({ text, className }: { text: string; className?: string }) =>
  text.split(/\n\s*\n/).filter(Boolean).map((p, i) => <p key={i} className={className}><Inline text={p} /></p>);
