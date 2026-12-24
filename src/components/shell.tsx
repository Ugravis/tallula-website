import { moonAt } from "@/lib/moon";
import { Footer } from "./footer";
import { Header } from "./header";
import { MoonShape } from "./moon";
import { Trace } from "./trace";

/** Everything around a public page. */
export const Shell = ({ children, count = true }: { children: React.ReactNode; count?: boolean }) => (
  <>
    <a href="#contenu" className="skip">Aller au contenu</a>
    <Header moon={<MoonShape phase={moonAt(new Date()).phase} size={22} />} />
    <main id="contenu" tabIndex={-1}>{children}</main>
    <Footer />
    {count && <Trace />}
  </>
);
