import { createFileRoute } from "@tanstack/react-router";
import { Shell } from "@/components/shell";
import { LaunchGrid } from "@/components/grid";
import { GAMES } from "@/lib/nebula";

export const Route = createFileRoute("/games")({
  head: () => ({ meta: [
    { title: "Games — Nebula" }, { name: "description", content: "Play free browser and open-source games inside Nebula." },
    { property: "og:title", content: "Games — Nebula" }, { property: "og:description", content: "Free browser and open-source games in Nebula." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: () => <Shell><LaunchGrid title="Games" items={GAMES} /></Shell>,
});
