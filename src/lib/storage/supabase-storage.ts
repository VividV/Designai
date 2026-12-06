import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";

import type { ObjectStorage } from "./object-storage";

/**
 * Supabase Storage adapter (service role). Callers must authorise the user
 * and build paths from their verified user id; never from client input.
 */
export function supabaseStorage(bucket: string): ObjectStorage {
  const storage = () => createAdminClient().storage.from(bucket);

  return {
    async createSignedUploadUrl(path) {
      const { data, error } = await storage().createSignedUploadUrl(path);
      if (error || !data) throw new Error(`Could not create upload URL: ${error?.message}`);
      return data;
    },
    async download(path) {
      const { data, error } = await storage().download(path);
      if (error || !data) return null;
      return new Uint8Array(await data.arrayBuffer());
    },
    async upload(path, bytes, contentType) {
      const { error } = await storage().upload(path, bytes, {
        contentType,
        upsert: true,
        cacheControl: "3600",
      });
      if (error) throw new Error(`Storage upload failed: ${error.message}`);
    },
    async remove(paths) {
      if (paths.length === 0) return;
      for (let i = 0; i < paths.length; i += 100) {
        const { error } = await storage().remove(paths.slice(i, i + 100));
        if (error) throw new Error(`Storage delete failed: ${error.message}`);
      }
    },
    async list(prefix) {
      const out: string[] = [];
      const walk = async (folder: string) => {
        for (let offset = 0; ; offset += 100) {
          const { data, error } = await storage().list(folder, { limit: 100, offset });
          if (error) throw new Error(`Storage list failed: ${error.message}`);
          for (const item of data ?? []) {
            const path = `${folder}/${item.name}`;
            // Folders have no id in Supabase list results.
            if (item.id) out.push(path);
            else await walk(path);
          }
          if (!data || data.length < 100) break;
        }
      };
      await walk(prefix.replace(/\/$/, ""));
      return out;
    },
    async signedUrls(paths, expiresInSeconds) {
      const unique = [...new Set(paths.filter(Boolean))];
      if (unique.length === 0) return {};
      const { data, error } = await storage().createSignedUrls(unique, expiresInSeconds);
      if (error || !data) throw new Error(`Could not sign URLs: ${error?.message}`);
      return Object.fromEntries(
        data
          .filter((d) => d.signedUrl && d.path)
          .map((d) => [d.path as string, d.signedUrl as string]),
      );
    },
  };
}
