import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const DATA_FILE = new URL("../data.js", import.meta.url);
const AVATAR_DIR = new URL("../assets/avatars/", import.meta.url);

function loadData() {
  const source = fs.readFileSync(DATA_FILE, "utf8");
  const context = { window: {} };
  vm.runInNewContext(source, context, { filename: "data.js" });
  return context.window.DESIGN_FESTA_SAMPLE;
}

function decodeHtml(value) {
  return String(value || "")
    .replace(/&#064;/g, "@")
    .replace(/&quot;/g, "\"")
    .replace(/&#039;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .trim();
}

function curlText(url) {
  return execFileSync("curl", [
    "-L",
    "-sS",
    "--retry",
    "2",
    "--max-time",
    "30",
    "-A",
    "Mozilla/5.0",
    url
  ], { encoding: "utf8", maxBuffer: 12 * 1024 * 1024 });
}

function download(url, filePath) {
  execFileSync("curl", [
    "-L",
    "-sS",
    "--retry",
    "2",
    "--max-time",
    "30",
    "-A",
    "Mozilla/5.0",
    "-o",
    filePath,
    url
  ], { stdio: "pipe" });
}

function imageExtension(filePath) {
  const buffer = fs.readFileSync(filePath);
  if (buffer.subarray(0, 4).toString("ascii") === "RIFF" && buffer.subarray(8, 12).toString("ascii") === "WEBP") {
    return ".webp";
  }
  if (buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return ".png";
  }
  return ".jpg";
}

function xUserFromUrl(url) {
  const match = String(url).match(/x\.com\/([^/?#]+)/);
  return match?.[1] || "";
}

function avatarFromTwstalker(user) {
  const urls = [
    `https://twstalker.com/${user}`,
    `https://www.twstalker.com/${user}`
  ];

  for (const url of urls) {
    try {
      const html = curlText(url);
      const dataImage = html.match(/data-image="([^"]*profile_images[^"]+)"/);
      const profileImage = html.match(/<img[^>]+class="[^"]*img-thumbnail[^"]*"[^>]+src="([^"]+)"/);
      const ogImage = html.match(/<meta property="og:image" content="([^"]+)"/);
      const found = dataImage?.[1] || profileImage?.[1] || ogImage?.[1];
      if (found) return decodeHtml(found);
    } catch {
      // Try the next public mirror URL.
    }
  }
  return "";
}

function avatarFromBsky(url) {
  const handle = String(url).match(/profile\/([^/?#]+)/)?.[1];
  if (!handle) return "";
  const json = JSON.parse(curlText(`https://public.api.bsky.app/xrpc/app.bsky.actor.getProfile?actor=${handle}`));
  return json.avatar || "";
}

function avatarFromThreads(url) {
  const baseUrl = String(url).split("?")[0];
  const html = curlText(baseUrl);
  const ogImage = html.match(/<meta property="og:image" content="([^"]+)"/);
  return ogImage ? decodeHtml(ogImage[1]) : "";
}

function avatarUrlFor(item) {
  if (item.sns?.x) return avatarFromTwstalker(xUserFromUrl(item.sns.x));
  if (item.sns?.bluesky) return avatarFromBsky(item.sns.bluesky);
  if (item.sns?.threads) return avatarFromThreads(item.sns.threads);
  return "";
}

fs.mkdirSync(AVATAR_DIR, { recursive: true });

const data = loadData();
const results = [];

for (const item of data.exhibitors || []) {
  const stem = `purchase-${String(item.purchaseNo).padStart(2, "0")}`;
  const tempPath = path.join(AVATAR_DIR.pathname, `${stem}.tmp`);
  let avatarUrl = "";
  let fileName = "";
  let ok = false;
  let error = "";

  try {
    avatarUrl = avatarUrlFor(item);
    if (!avatarUrl) throw new Error("avatar URL not found");
    download(avatarUrl, tempPath);
    const stats = fs.statSync(tempPath);
    if (stats.size <= 0) throw new Error("downloaded file is empty");
    const extension = imageExtension(tempPath);
    fileName = `${stem}${extension}`;
    for (const staleExtension of [".jpg", ".png", ".webp"]) {
      const stalePath = path.join(AVATAR_DIR.pathname, `${stem}${staleExtension}`);
      if (fs.existsSync(stalePath)) fs.unlinkSync(stalePath);
    }
    fs.renameSync(tempPath, path.join(AVATAR_DIR.pathname, fileName));
    ok = true;
  } catch (err) {
    error = err.message;
    if (fs.existsSync(tempPath)) fs.unlinkSync(tempPath);
  }

  results.push({
    no: item.purchaseNo,
    name: item.name,
    ok,
    file: ok ? `assets/avatars/${fileName}` : "",
    error
  });
}

console.log(JSON.stringify(results, null, 2));
