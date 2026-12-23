import type { ReactNode } from "react";
import { Awa, Icon, PATH_CALENDAR, PATH_HOME, PATH_PIN } from "./ui/icons";
import { NAV_LABELS } from "@/lib/data";
import { T } from "@/lib/design";
import type { ScreenId, TabId } from "@/lib/types";

const TAB_ICONS: Record<Exclude<TabId, "agent">, ReactNode> = {
  home: PATH_HOME,
  carte: PATH_PIN,
  gardes: PATH_CALENDAR,
};

/** Barre de navigation « verre » en bas de l’écran. */
export default function NavBar({ tab, onSelect }: { tab: TabId; onSelect: (s: ScreenId) => void }) {
  return (
    <nav className="nav" id="nav" aria-label="Navigation principale">
      {NAV_LABELS.map(([id, label]) => {
        const on = id === tab;
        return (
          <button type="button"
            key={id}
            className={on ? "on" : ""}
            onClick={() => onSelect(id)}
            aria-current={on ? "page" : undefined}
          >
            <span className="ic">
              {id === "agent" ? (
                <span className="av">
                  <Awa size={28} />
                </span>
              ) : (
                <Icon color={on ? T.primary : T.textSecondary}>{TAB_ICONS[id]}</Icon>
              )}
            </span>
            {label}
          </button>
        );
      })}
    </nav>
  );
}

