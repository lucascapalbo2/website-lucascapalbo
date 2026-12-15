import { type StoragePort } from "@/application/ports/StoragePort";

export default class LocalStorageAdapter implements StoragePort {
  constructor(private readonly instance: Storage) {}

  async get(key: string): Promise<string | null> {
    return this.instance.getItem(key);
  }

  async set(key: string, value: unknown): Promise<void> {
    this.instance.setItem(key, JSON.stringify(value));
  }

  async remove(key: string): Promise<void> {
    this.instance.removeItem(key);
  }
}
