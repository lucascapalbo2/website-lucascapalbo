import { lazy } from "react";

export const HomePage = lazy(
  () => import("@/diplomat/presentation/pages/Home"),
);
export const TestePage = lazy(
  () => import("@/diplomat/presentation/pages/Teste"),
);
export const MePage = lazy(() => import("@/diplomat/presentation/pages/Me"));
