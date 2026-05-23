/**
 * Upload a file to R2 storage.
 */
export async function uploadFile(
  storage: R2Bucket,
  key: string,
  body: ReadableStream | ArrayBuffer | string,
  contentType: string
): Promise<void> {
  await storage.put(key, body, {
    httpMetadata: {
      contentType,
    },
  });
}

/**
 * Get a file from R2 storage.
 * Returns the R2ObjectBody or null if not found.
 */
export async function getFile(
  storage: R2Bucket,
  key: string
): Promise<R2ObjectBody | null> {
  const object = await storage.get(key);
  return object ?? null;
}

/**
 * Delete a file from R2 storage.
 */
export async function deleteFile(
  storage: R2Bucket,
  key: string
): Promise<void> {
  await storage.delete(key);
}
