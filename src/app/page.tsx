import { IpodCase } from "@/components/ipod/case";
import { IPOD_PROJECT } from "@/data/project";

export default function HomePage() {
  return (
    <main>
      <IpodCase work={IPOD_PROJECT} />
    </main>
  );
}
