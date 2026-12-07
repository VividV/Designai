/**
 * Writes supabase/seed/illustrator_tools.sql from the authored knowledge base.
 * Usage: npm run kb:seed
 */
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";

import { buildSeedSql, seedRows } from "../src/lib/illustrator/seed";

const rows = seedRows();
const target = resolve(import.meta.dirname, "../supabase/seed/illustrator_tools.sql");
writeFileSync(target, buildSeedSql(rows));
console.log(`Wrote ${rows.length} tools to ${target}`);
