import type { CSSProperties, ReactNode } from "react";

type Props = {
  tag: string;
  title: string;
  description: string;
  ctaLabel: string;
  onCta: () => void;
  icon: ReactNode;
  color1: string;
  color2: string;
};

export default function AnnouncementCard({ tag, title, description, ctaLabel, onCta, icon, color1, color2 }: Props) {
  return (
    <article className="ad" style={{ "--c1": color1, "--c2": color2 } as CSSProperties}>
      <span className="x2" aria-hidden="true">
        {icon}
      </span>
      <span className="lab">{tag}</span>
      <h3 className="t2">{title}</h3>
      <p className="p2">{description}</p>
      <button type="button" className="cta" onClick={onCta} aria-label={"Voir la fiche : " + ctaLabel}>
        <span>{ctaLabel}</span>
        <i aria-hidden="true">›</i>
      </button>
    </article>
  );
}
