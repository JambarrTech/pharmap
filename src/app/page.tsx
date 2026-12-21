import PharMapApp from "@/components/PharMapApp";
import { getBootstrap } from "@/lib/bootstrap";

export const dynamic = "force-dynamic";

export default async function Page() {
  let initialBoot = null;
  try {
    initialBoot = await getBootstrap();
  } catch {
    initialBoot = null;
  }
  return <PharMapApp initialBoot={initialBoot} />;
}
