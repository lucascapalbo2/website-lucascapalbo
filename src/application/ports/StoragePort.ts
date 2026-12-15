export interface StoragePort {
  get(key: string): Promise<string | null>;
  set(key: string, value: unknown): Promise<void>;
  remove(key: string): Promise<void>;
}

export type KeyValueDB = StoragePort;
