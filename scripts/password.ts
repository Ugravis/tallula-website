/**
 * Asks for a password without showing it and prints the hash to put in .env, so the password itself is written nowhere.
 * Given one through a pipe (deploy/set-access.sh), it prints the hash alone.
 */
import { hashPassword } from "@/lib/password";

const MIN = 10;
const { stdin, stdout } = process;
if (!stdin.isTTY) {
  let piped = "";
  for await (const chunk of stdin.setEncoding("utf8")) piped += chunk;
  if (piped.length < MIN) {
    console.error(`At least ${MIN} characters.`);
    process.exit(1);
  }
  console.log(hashPassword(piped));
  process.exit(0);
}
const ask = (label: string) =>
  new Promise<string>((resolve) => {
    let typed = "";
    stdout.write(label);
    stdin.setRawMode(true);
    stdin.setEncoding("utf8");
    stdin.resume();
    const read = (chunk: string) => {
      for (const c of chunk) {
        if (c === "\u0003") process.exit(130);
        if (c === "\r" || c === "\n") {
          stdin.off("data", read);
          stdin.pause();
          stdout.write("\n");
          return resolve(typed);
        }
        typed = c === "\u007f" ? typed.slice(0, -1) : typed + c;
      }
    };
    stdin.on("data", read);
  });
const first = await ask("Password (hidden): ");
if (first.length < MIN) {
  console.error(`At least ${MIN} characters.`);
  process.exit(1);
}
if ((await ask("Same again: ")) !== first) {
  console.error("The two do not match.");
  process.exit(1);
}
console.log(`\nPut this line's value in ADMIN_PASSWORD or AUTHOR_PASSWORD:\n\n'${hashPassword(first)}'`);
