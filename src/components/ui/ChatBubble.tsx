import type { ReactNode } from "react";

export default function ChatBubble({ role, children }: { role: "user" | "bot"; children: ReactNode }) {
  if (role === "user") return <div className="bu">{children}</div>;
  return <div className="bb">{children}</div>;
}
