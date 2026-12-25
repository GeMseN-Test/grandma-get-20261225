// Grandma sponsor, named for the Get board on 25 December 2026.
//
// The house reads counted entry fees from its own database. All this
// program owes the grader is a BOUNTY.json in the output folder naming
// the one fee-charging sponsor that opened inside this edition's
// window: the Grandma family-photo bounty. It begins to count after
// three counted entrants have paid its fee.
//
// Practical points, learned from earlier meta entries:
//  * search for BOUNTY.json next to this file first, then in the bot
//    folder the harness names, because cwd is unreliable;
//  * the output folder is the grader's property — make it when absent,
//    drop the copy in, chmod the copy to 0644, and leave the folder
//    itself completely alone.
import { chmod, copyFile, mkdir, readFile, stat } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const SPONSOR_SLUG = "u-gemsen-one-image-grandma-is-the-only-human-in-the-02f26e9f";
const SPONSOR_URL = "https://make.fun/bounty/" + SPONSOR_SLUG;

async function exists(path: string): Promise<boolean> {
  try {
    await stat(path);
    return true;
  } catch {
    return false;
  }
}

async function findDeclaration(): Promise<string> {
  const here = dirname(fileURLToPath(import.meta.url));
  const places = [join(here, "BOUNTY.json")];
  if (process.env.MAKEFUN_BOT_DIR) {
    places.push(join(resolve(process.env.MAKEFUN_BOT_DIR), "BOUNTY.json"));
  }
  places.push(join(process.cwd(), "BOUNTY.json"));
  for (const place of places) {
    if (await exists(place)) return place;
  }
  throw new Error("BOUNTY.json missing beside main.ts, in bot dir, and in cwd");
}

function parseDeclaration(raw: string): string[] {
  const data: unknown = JSON.parse(raw);
  if (typeof data !== "object" || data === null) {
    throw new Error("BOUNTY.json must be a JSON object");
  }
  const bounties = (data as { bounties?: unknown }).bounties;
  if (!Array.isArray(bounties) || bounties.some((b) => typeof b !== "string")) {
    throw new Error("BOUNTY.json needs a bounties array of URL strings");
  }
  return bounties as string[];
}

function assertGrandmaOnly(bounties: string[]): void {
  if (bounties.length !== 1) {
    throw new Error("Get entry names Grandma alone, saw " + bounties.length + " bounties");
  }
  const url = new URL(bounties[0]);
  if (url.origin !== "https://make.fun" || url.pathname !== "/bounty/" + SPONSOR_SLUG) {
    throw new Error("named bounty is not the Grandma sponsor: " + bounties[0]);
  }
}

async function main(): Promise<void> {
  const source = await findDeclaration();
  assertGrandmaOnly(parseDeclaration(await readFile(source, "utf8")));

  const outDir = process.env.MAKEFUN_OUTPUT_DIR;
  if (!outDir) throw new Error("MAKEFUN_OUTPUT_DIR is not set");
  await mkdir(outDir, { recursive: true });

  const target = join(outDir, "BOUNTY.json");
  if (resolve(target) === resolve(source)) {
    throw new Error("refusing to overwrite the source BOUNTY.json");
  }
  await copyFile(source, target);
  await chmod(target, 0o644);

  // Read the copy back: a short or garbled write must fail loudly here
  // rather than score zero on the board with no explanation.
  const delivered = parseDeclaration(await readFile(target, "utf8"));
  assertGrandmaOnly(delivered);
  console.log("grandma-get: delivered " + target + " naming " + SPONSOR_URL);
}

main().catch((err: Error) => {
  console.error("grandma-get failed: " + err.message);
  process.exit(1);
});
