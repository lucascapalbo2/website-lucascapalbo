import en from "../shared/i18n/messages/en.ts";
import pt from "../shared/i18n/messages/pt.ts";
import { addresses } from "./address.ts";
import { contact } from "./contact.ts";
import type { Locale } from "./pieces.ts";

export const origin = "https://gray-cliff-01dba1710.5.azurestaticapps.net";

const words = { pt, en };
export const tags: Record<Locale, string> = { pt: "pt-BR", en: "en" };
const regions: Record<Locale, string> = { pt: "pt_BR", en: "en_US" };

/** What browsers, search engines and link previews read before the page itself, in one language. */
export function head(locale: Locale) {
  const { title, preview } = words[locale].visit;
  const { description } = words[locale].manifest;
  const other: Locale = locale === "pt" ? "en" : "pt";
  const url = origin + addresses[locale];
  const person = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: "Lucas Capalbo",
    url: origin,
    image: `${origin}/og.jpg`,
    jobTitle: title.split(", ")[1],
    worksFor: { "@type": "Organization", name: "Nubank" },
    address: { "@type": "PostalAddress", addressLocality: "São Paulo", addressCountry: "BR" },
    sameAs: [contact.linkedin],
  };
  return [
    `<title>${title}</title>`,
    `<meta name="description" content="${description}" />`,
    `<link rel="canonical" href="${url}" />`,
    `<link rel="alternate" hreflang="pt-BR" href="${origin}${addresses.pt}" />`,
    `<link rel="alternate" hreflang="en" href="${origin}${addresses.en}" />`,
    `<link rel="alternate" hreflang="x-default" href="${origin}${addresses.pt}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="Lucas Capalbo" />`,
    `<meta property="og:title" content="${title}" />`,
    `<meta property="og:description" content="${description}" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:locale" content="${regions[locale]}" />`,
    `<meta property="og:locale:alternate" content="${regions[other]}" />`,
    `<meta property="og:image" content="${origin}/og.jpg" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta property="og:image:alt" content="${preview}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<script type="application/ld+json">${JSON.stringify(person)}</script>`,
  ].join("\n    ");
}
