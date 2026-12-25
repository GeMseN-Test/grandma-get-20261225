// Get-meta entry naming the Grandma sponsor bounty, 25 December 2026.
// make.fun counts the money itself from its own database; this program
// only delivers BOUNTY.json to the grader output folder so the board
// reads the counted entry fees of the one bounty named there.
//
// Grandma opened inside this Get edition's window and charges a fee,
// so it is the only bounty listed here. It starts counting once it has
// at least three counted entrants, per the competition rules.
//
// Grader traps avoided:
//  - BOUNTY.json is looked up beside this file and in MAKEFUN_BOT_DIR,
//    because the grader working directory is not the bot folder.
//  - The output folder belongs to the grader: create it if missing,
//    copy the file in, and set mode 0644 on the copied file only.
//    The folder itself is never chmodded or removed.
import { chmodSync, copyFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const GRANDMA =
  "https://make.fun/bounty/u-gemsen-one-image-grandma-is-the-only-human-in-the-02f26e9f";

function stop(message: string): never {
  console.error("grandma-get failed: " + message);
  process.exit(1);
}

function locateBountyFile(): string {
  const candidates: string[] = [];
  if (process.env.MAKEFUN_BOT_DIR) {
    candidates.push(join(resolve(process.env.MAKEFUN_BOT_DIR), "BOUNTY.json"));
  }
  candidates.push(join(dirname(fileURLToPath(import.meta.url)), "BOUNTY.json"));
  candidates.push(join(process.cwd(), "BOUNTY.json"));
  for (const candidate of candidates) {
    if (existsSync(candidate)) return candidate;
  }
  return stop("BOUNTY.json not found in bot dir, script dir, or cwd");
}

function readBounties(path: string): string[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(readFileSync(path, "utf8"));
  } catch (err) {
    stop("BOUNTY.json is not valid JSON: " + (err as Error).message);
  }
  const list = (parsed as { bounties?: unknown }).bounties;
  if (!Array.isArray(list)) stop("BOUNTY.json must hold a bounties array");
  for (const item of list) {
    if (typeof item !== "string") stop("every bounties item must be a URL string");
  }
  return list as string[];
}

function checkBounties(list: string[]): void {
  if (list.length !== 1) {
    stop("expected exactly one sponsor bounty, found " + list.length);
  }
  if (list[0] !== GRANDMA) {
    stop("BOUNTY.json must name the Grandma sponsor bounty only");
  }
}

function deliver(source: string): string {
  const outDir = process.env.MAKEFUN_OUTPUT_DIR;
  if (!outDir) stop("MAKEFUN_OUTPUT_DIR is not set");
  mkdirSync(outDir, { recursive: true });
  const target = join(outDir, "BOUNTY.json");
  if (resolve(target) === resolve(source)) {
    stop("output path would overwrite the source BOUNTY.json");
  }
  copyFileSync(source, target);
  chmodSync(target, 0o644);
  return target;
}

const source = locateBountyFile();
checkBounties(readBounties(source));
const written = deliver(source);
console.log("grandma-get: wrote " + written + " (Grandma fees read by the board)");
