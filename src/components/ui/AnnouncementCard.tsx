import type { ReactNode } from "react";

type Props = {
  tag: string;
  title: string;
  description: string;
  ctaLabel: string;
  onCta: () => void;
  icon?: ReactNode;
};

export default function AnnouncementCard({ tag, title, description, ctaLabel, onCta, icon }: Props) {
  return (
    <article className="ad">
      {icon ? (
        <span className="x2" aria-hidden="true">
          {icon}
        </span>
      ) : null}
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
