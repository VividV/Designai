/**
 * Upserts the knowledge base into a live Supabase project with the service
 * role key. Usage: npm run kb:sync (reads .env.local via --env-file).
 */
import { createClient } from "@supabase/supabase-js";

import { seedRows } from "../src/lib/illustrator/seed";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (e.g. in .env.local).");
  process.exit(1);
}

const rows = seedRows();
const supabase = createClient(url, key, { auth: { persistSession: false } });
const { error } = await supabase.from("illustrator_tools").upsert(rows, { onConflict: "slug" });
if (error) {
  console.error("Sync failed:", error.message);
  process.exit(1);
}
console.log(`Synced ${rows.length} tools.`);
