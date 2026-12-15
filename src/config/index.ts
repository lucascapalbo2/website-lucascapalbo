import { type Config } from "@/protocols/Config";
import { mergeDeepRight } from "./mergeDeepRight";
import base from "./base";
import prod from "./prod";
import test from "./test";
import staging from "./staging";
import preview from "./preview";

function config(): Config {
  let environment = window.location.host.includes("staging")
    ? "staging"
    : import.meta.env.MODE;

  if (window.location.host.includes("preview-www")) {
    environment = "preview";
  }

  switch (environment) {
    case "test":
      return mergeDeepRight(base, test);
    case "production":
      return mergeDeepRight(base, prod);
    case "staging":
      return mergeDeepRight(base, staging);
    case "preview":
      return mergeDeepRight(base, preview);
    default:
      return base;
  }
}

export default config();
