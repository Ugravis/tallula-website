/** pnpm admin:invite "Name" — prints a link, valid 7 days and usable once, where the person picks their password. */
import { invite } from "@/server/auth";
import { SITE_URL } from "@/lib/site";

const name = process.argv.slice(2).join(" ").trim();
if (!name) {
  console.error('Usage: pnpm admin:invite "Name"');
  process.exit(1);
}
console.log(`${SITE_URL}/admin/invitation/${invite(name)}`);
