import { writeFileSync } from "node:fs";
import { createServer } from "vite";

const out = process.argv[2];
if (!out) {
  console.error("usage: node scripts/export-nups-seed.mjs <out.json>");
  process.exit(1);
}

const server = await createServer({
  server: { middlewareMode: true },
  appType: "custom",
  logLevel: "error",
});

try {
  const mod = await server.ssrLoadModule("/src/lib/de/nups-seed-export.ts");
  const rows = mod.nupsSeedRows();
  writeFileSync(out, JSON.stringify(rows));
  console.log(`wrote ${rows.length} templates to ${out}`);
} finally {
  await server.close();
}
