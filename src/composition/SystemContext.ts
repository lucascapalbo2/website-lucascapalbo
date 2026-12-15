import { createContext } from "react";
import { type System } from "@/composition/types";

export const SystemContext = createContext<System | null>(null);
