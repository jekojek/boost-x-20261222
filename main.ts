// Boost X entry: check POSTS.json holds 1-4 distinct X status URLs
// from a single account, then copy it into the output directory.
import { copyFileSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const source = join(here, "POSTS.json");
const parsed = JSON.parse(readFileSync(source, "utf8")) as {
  posts?: unknown;
};

if (!Array.isArray(parsed.posts)) {
  throw new Error("POSTS.json needs a posts array");
}
const posts: unknown[] = parsed.posts;
if (posts.length < 1 || posts.length > 4) {
  throw new Error(`want 1 to 4 posts, got ${posts.length}`);
}

const ids = new Set<string>();
const handles = new Set<string>();
for (const entry of posts) {
  if (typeof entry !== "string") {
    throw new Error("each post must be a URL string");
  }
  const m = entry.match(
    /^https:\/\/(?:www\.|mobile\.)?(?:x\.com|twitter\.com)\/([A-Za-z0-9_]+)\/status\/(\d+)$/,
  );
  if (!m) {
    throw new Error(`bad X status URL: ${entry}`);
  }
  if (ids.has(m[2])) {
    throw new Error(`same post listed twice: ${m[2]}`);
  }
  ids.add(m[2]);
  handles.add(m[1].toLowerCase());
}
if (handles.size !== 1) {
  throw new Error("posts must all come from one X account");
}

const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
mkdirSync(outDir, { recursive: true });
copyFileSync(source, join(outDir, "POSTS.json"));
console.log(`ok ${posts.length} posts`);
