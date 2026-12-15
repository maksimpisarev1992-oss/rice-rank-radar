import { createFileRoute } from "@tanstack/react-router";

// The whole app is the self-contained static page in docs/index.html (also served by
// GitHub Pages). It is embedded here as-is so there is only one implementation.
import appHtml from "../../docs/index.html?raw";

const title = "RICE Prioritization Tool";
const description =
  "Evaluate, compare, and prioritize product features using the RICE framework.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  return <iframe title={title} srcDoc={appHtml} className="block h-dvh w-full border-0" />;
}
