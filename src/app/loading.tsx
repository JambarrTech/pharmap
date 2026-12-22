import { HomeSkeleton } from "@/components/ScreenSkeletons";

export default function Loading() {
  return (
    <div className="phone" aria-busy="true" role="status">
      <span className="tw-sr-only">Chargement…</span>
      <section className="scr on">
        <HomeSkeleton />
      </section>
      <div className="navbg" aria-hidden="true" />
    </div>
  );
}
