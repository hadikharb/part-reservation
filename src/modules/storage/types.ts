import "server-only";

export type StorageScope =
  | "avatars"
  | "providers"
  | "services"
  | "bookings"
  | "reviews"
  | "messages"
  | "verifications";

export type PutObjectInput = {
  scope: StorageScope;
  ownerId: string;
  resourceId?: string;
  bytes: Buffer;
  contentType: string;
  extension: string;
};

export type StoredObject = {
  key: string;
  url: string;
  size: number;
  contentType: string;
};

export interface StorageProvider {
  put(input: PutObjectInput): Promise<StoredObject>;
  get(key: string): Promise<{ bytes: Buffer; contentType: string } | null>;
  delete(key: string): Promise<void>;
}

export function objectUrl(key: string) {
  return `/api/files/${key.split("/").map(encodeURIComponent).join("/")}`;
}
