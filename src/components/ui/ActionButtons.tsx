import type { Place } from "@/lib/types";
import { maps, tel } from "@/lib/utils";
import { Icon, PATH_DIRECTIONS, PATH_PHONE } from "./icons";

/** Boutons Appeler / Itinéraire d'un lieu. */
export default function ActionButtons({ p }: { p: Place }) {
  return (
    <div className="btns">
      <a className="btn p" href={tel(p.t)}>
        <Icon color="currentColor" size={18}>
          {PATH_PHONE}
        </Icon>
        Appeler
      </a>
      <a className="btn s" target="_blank" rel="noopener" href={maps(p.n)}>
        <Icon color="currentColor" size={18}>
          {PATH_DIRECTIONS}
        </Icon>
        Itinéraire
      </a>
    </div>
  );
}
