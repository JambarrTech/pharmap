import { Suspense } from "react";
import PharMapApp from "@/components/PharMapApp";
import FirstRunGate from "@/components/FirstRunGate";
import { getBootstrap } from "@/lib/bootstrap";

export const dynamic = "force-dynamic";

export default async function Page() {
  let initialBoot = null;
  try {
    initialBoot = await getBootstrap();
  } catch {
    initialBoot = null;
  }
  return (
    <Suspense fallback={null}>
      <FirstRunGate>
        <PharMapApp initialBoot={initialBoot} />
      </FirstRunGate>
    </Suspense>
  );
}
