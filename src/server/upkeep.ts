import "server-only";
import { forgetOldTraces } from "./audience";
import { forgetOldMarks } from "./comments";
import { parisDay } from "./visitor";

let done = "";
/** Erases what the privacy page promises to erase. Called on visits, works once a day. */
export function upkeep(today = parisDay()): void {
  if (done === today) return;
  done = today;
  forgetOldMarks();
  forgetOldTraces(today);
}
