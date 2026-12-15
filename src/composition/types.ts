import { type FirebaseStorage } from "firebase/storage";
import { type AuthPort } from "@/application/ports/AuthPort";
import { type Config } from "@/protocols/Config";
import { type HttpPort } from "@/application/ports/HttpPort";
import { type RouterPort } from "@/application/ports/RouterPort";
import { type StoragePort } from "@/application/ports/StoragePort";

export type System = {
  config: Config;
  router: RouterPort;
  httpClient: HttpPort;
  localStorageDB: StoragePort;
  authClient: AuthPort;
  firebaseStorage: FirebaseStorage;
};
