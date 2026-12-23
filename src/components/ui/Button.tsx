import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from "react";

type Variant = "primary" | "secondary" | "ghost";

type Common = {
  variant?: Variant;
  className?: string;
  children: ReactNode;
};

type ButtonProps = Common & ButtonHTMLAttributes<HTMLButtonElement> & { href?: undefined };
type LinkProps = Common & AnchorHTMLAttributes<HTMLAnchorElement> & { href: string };

export default function Button(props: ButtonProps | LinkProps) {
  const { variant = "primary", className = "", children, ...rest } = props as Common & Record<string, unknown>;
  const cls = "ui-btn ui-btn-" + variant + (className ? " " + className : "");
  if ("href" in props && typeof props.href === "string") {
    const { href, ...a } = rest as AnchorHTMLAttributes<HTMLAnchorElement>;
    return <a className={cls} href={props.href} {...a}>{children}</a>;
  }
  return <button type={(rest.type as ButtonHTMLAttributes<HTMLButtonElement>["type"]) || "button"} className={cls} {...(rest as ButtonHTMLAttributes<HTMLButtonElement>)}>{children}</button>;
}
