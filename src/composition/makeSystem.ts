import { getStorage, type FirebaseStorage } from "firebase/storage";
import config from "@/config";
import { FirebaseAuthAdapter } from "@/adapters/auth/FirebaseAuthAdapter";
import { FetchHttpClient } from "@/adapters/http/FetchHttpClient";
import LocalStorageAdapter from "@/adapters/storage/LocalStorageAdapter";
import { type AuthPort } from "@/application/ports/AuthPort";
import { type RouterPort } from "@/application/ports/RouterPort";

export type SystemDependencies = {
  router: RouterPort;
  localStorageDB: LocalStorageAdapter;
  httpClient: FetchHttpClient;
  authClient: AuthPort;
  config: typeof config;
  firebaseStorage: FirebaseStorage;
};

export function makeSystem(
  authClient: AuthPort,
  navigateFunction: (path: string) => void,
): SystemDependencies {
  const httpClient = new FetchHttpClient(authClient);
  const localStorageDB = new LocalStorageAdapter(window.localStorage);

  return {
    router: { navigate: navigateFunction },
    localStorageDB,
    httpClient,
    authClient,
    config,
    firebaseStorage: getStorage(),
  };
}

export { FirebaseAuthAdapter };
