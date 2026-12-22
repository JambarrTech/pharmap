"use client";

import { usePathname } from "next/navigation";

export default function Template({ children }: { children: React.ReactNode }) {
  const offline = usePathname() === "/offline";
  return <div className={offline ? undefined : "anim-enter"}>{children}</div>;
}
