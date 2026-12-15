import { type ReactNode, useMemo } from "react";
import { type System } from "@/composition/types";
import { SystemContext } from "@/composition/SystemContext";

type Props = {
  children: ReactNode;
} & System;

export default function SystemProvider({
  children,
  httpClient,
  config,
  router,
  localStorageDB,
  authClient,
  firebaseStorage,
}: Props) {
  const system = useMemo(
    () => ({
      config,
      router,
      httpClient,
      localStorageDB,
      authClient,
      firebaseStorage,
    }),
    [config, router, httpClient, localStorageDB, authClient, firebaseStorage],
  );

  return (
    <SystemContext.Provider value={system}>{children}</SystemContext.Provider>
  );
}
