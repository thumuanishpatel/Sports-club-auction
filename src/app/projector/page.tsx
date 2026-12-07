import { ProjectorClient } from "@/components/ProjectorClient";
import { getAuctionSnapshot } from "@/lib/server/engine";

export const dynamic = "force-dynamic";

export default async function ProjectorPage() {
  const snapshot = await getAuctionSnapshot();
  return <ProjectorClient initialSnapshot={snapshot} />;
}
