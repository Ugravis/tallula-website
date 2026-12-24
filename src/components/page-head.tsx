import { JsonLd } from "./json-ld";
import { Rich } from "./rich";
import { crumbsLd } from "@/lib/seo";

export const PageHead = ({ title, intro, path }: { title: string; intro?: string; path: string }) => (
  <header className="wrap head">
    <JsonLd data={crumbsLd(title, path)} />
    <h1>{title}</h1>
    {intro && <div className="lede"><Rich text={intro} /></div>}
  </header>
);
