import { useContext } from "react";
import { SystemContext } from "@/composition/SystemContext";
import { type System } from "@/composition/types";

export type { System };

export function useSystem() {
  const system = useContext(SystemContext);
  if (!system) {
    throw new Error("useSystem() must be used within <SystemProvider />");
  }
  return system;
}
