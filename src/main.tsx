import { createRoot, hydrateRoot } from "react-dom/client";
import { localeAt } from "@/visit/address";
import { site } from "@/visit/site";
import "@fontsource-variable/dm-sans";
import "@/visit/visit.css";

const root = document.getElementById("root");

if (!root) {
  throw new Error("Root element #root is missing");
}

const page = site(localeAt(location.pathname));

// The build ships the page already written. The dev server starts from an empty root.
if (root.firstElementChild) hydrateRoot(root, page);
else createRoot(root).render(page);
