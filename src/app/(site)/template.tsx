import { ViewTransition } from "react";

/** One page leaves while the next one arrives; the header and the footer stay in place. */
export default function PageTurn({ children }: { children: React.ReactNode }) {
  return <ViewTransition enter="page-in" exit="page-out" default="none">{children}</ViewTransition>;
}
