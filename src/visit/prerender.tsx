import { renderToString } from "react-dom/server";
import type { Locale } from "./pieces";
import { site } from "./site";

export const render = (locale: Locale) => renderToString(site(locale));
