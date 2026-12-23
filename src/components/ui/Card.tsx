import type { ComponentPropsWithoutRef, ElementType, ReactNode } from "react";

type Props<T extends ElementType> = {
  as?: T;
  className?: string;
  children: ReactNode;
} & Omit<ComponentPropsWithoutRef<T>, "as" | "className" | "children">;

export default function Card<T extends ElementType = "div">({ as, className = "", children, ...props }: Props<T>) {
  const Tag = (as || "div") as ElementType;
  return (
    <Tag className={"ui-card" + (className ? " " + className : "")} {...props}>
      {children}
    </Tag>
  );
}
