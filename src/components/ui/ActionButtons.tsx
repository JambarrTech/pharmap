import type { Place } from "@/lib/types";
import { trackEvent } from "@/lib/events";
import { maps, tel } from "@/lib/utils";
import { Icon, PATH_DIRECTIONS, PATH_PHONE } from "./icons";

/** Boutons Appeler / Itinéraire d'un lieu. */
export default function ActionButtons({ p, onDirections }: { p: Place & { i?: number }; onDirections?: () => void }) {
  return (
    <div className="btns">
      <a className="btn p" href={tel(p.t)} onClick={() => trackEvent("call_click", { placeId: p.i })}>
        <Icon color="currentColor" size={18}>
          {PATH_PHONE}
        </Icon>
        Appeler
      </a>
      {onDirections ? (
        <button type="button" className="btn s" onClick={() => { trackEvent("route_click", { placeId: p.i }); onDirections(); }}>
          <Icon color="currentColor" size={18}>
            {PATH_DIRECTIONS}
          </Icon>
          Itinéraire
        </button>
      ) : (
        <a className="btn s" target="_blank" rel="noopener" href={maps(p.n)} onClick={() => trackEvent("route_click", { placeId: p.i })}>
          <Icon color="currentColor" size={18}>
            {PATH_DIRECTIONS}
          </Icon>
          Itinéraire
        </a>
      )}
    </div>
  );
}
