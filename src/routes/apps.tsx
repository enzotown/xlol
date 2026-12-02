import { createFileRoute } from "@tanstack/react-router";
import { Shell } from "@/components/shell";
import { LaunchGrid } from "@/components/grid";
import { APPS } from "@/lib/nebula";

export const Route = createFileRoute("/apps")({
  head: () => ({ meta: [
    { title: "Apps — Nebula" }, { name: "description", content: "Open web apps like Excalidraw, YouTube and Discord through Nebula." },
    { property: "og:title", content: "Apps — Nebula" }, { property: "og:description", content: "Web apps through Nebula." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: () => <Shell><LaunchGrid title="Apps" items={APPS} /></Shell>,
});
