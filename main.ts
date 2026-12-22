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
let previousId = 0n;
for (const [index, entry] of posts.entries()) {
  if (typeof entry !== "string" || entry.trim() !== entry) {
    throw new Error(`post ${index + 1} must be a URL string without padding`);
  }
  const m = entry.match(
    /^https:\/\/(?:www\.|mobile\.)?(?:x\.com|twitter\.com)\/([A-Za-z0-9_]+)\/status\/(\d+)$/,
  );
  if (!m) {
    throw new Error(`bad X status URL: ${entry}`);
  }
  if (m[2].length < 10) {
    throw new Error(`post ${index + 1} id is too short to be a status id: ${m[2]}`);
  }
  if (ids.has(m[2])) {
    throw new Error(`same post listed twice: ${m[2]}`);
  }
  // Status ids are snowflakes: a later post always carries a larger id,
  // so POSTS.json must list the quotes in the order they were posted.
  const id = BigInt(m[2]);
  if (id <= previousId) {
    throw new Error(`posts out of posting order at post ${index + 1}: ${m[2]}`);
  }
  previousId = id;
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
