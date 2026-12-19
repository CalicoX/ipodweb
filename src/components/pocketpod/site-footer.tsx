"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function SiteFooter() {
  const en = usePathname() === "/en";
  const section = en ? "#english" : "";
  return (
    <footer className="pod-contact">
      <Link href={`/legal/privacy${section}`}>{en ? "Privacy" : "隐私政策 · Privacy"}</Link>
      <Link href={`/legal/terms${section}`}>{en ? "Terms" : "服务条款 · Terms"}</Link>
      <Link href={`/legal/refunds${section}`}>{en ? "Refunds" : "退款政策 · Refunds"}</Link>
    </footer>
  );
}
