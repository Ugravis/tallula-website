import type { Metadata } from "next";
import css from "@/features/admin/admin.module.css";

export const metadata: Metadata = { title: { default: "Administration", template: "%s · Administration" }, robots: { index: false, follow: false } };

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <div className={css.desk}>{children}</div>;
}
