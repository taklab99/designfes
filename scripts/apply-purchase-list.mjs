import fs from "node:fs";
import vm from "node:vm";

const DATA_FILE = new URL("../data.js", import.meta.url);
const FINDER_CACHE_FILE = "/private/tmp/map-prototype-v3r5.html";
const AVATAR_DIR = new URL("../assets/avatars/", import.meta.url);
const ASSETS_DIR = new URL("../assets/", import.meta.url);

const floorKeys = {
  WEST1F: { id: "west1", name: "西1F" },
  WEST4F: { id: "west4", name: "西4F" },
  SOUTH1F: { id: "south1", name: "南1F" },
  SOUTH4F: { id: "south4", name: "南4F" }
};

const areaAliases = {
  A: "Aエリア",
  B: "Bエリア",
  C: "Cエリア",
  D: "Dエリア",
  E: "Eエリア",
  F: "Fエリア",
  G: "Gエリア",
  H: "Hエリア",
  I: "Iエリア",
  J: "Jエリア",
  K: "Kエリア",
  L: "Lエリア",
  M: "Mエリア",
  N: "Nエリア",
  O: "Oエリア",
  P: "Pエリア",
  Q: "Qエリア",
  R: "Rエリア",
  Z: "フード・カフェ(Z)エリア"
};

const purchases = [
  { no: 1, name: "lemontea✦", platform: "X", url: "https://x.com/lemontea_star", note: "デザフェス西F-354 / COMITIA Q08ab", booths: ["F-354"], researchNote: "検索結果でX表示名に「デザフェス西F-354」を確認。" },
  { no: 2, name: "沼田ゾンビ⁉️", platform: "X", url: "https://x.com/Dobuu_2", note: "デザフェス O-14", booths: ["O-014"] },
  { no: 3, name: "ÐΛ𝕀︎Я✩⃝🅺Ц", platform: "X", url: "https://x.com/dairokuuu", note: "デザフェス63 F-024", booths: ["F-024"] },
  { no: 4, name: "FLATMOMENT", platform: "X", url: "https://x.com/flatmoment", note: "デザフェス63 A-39/40", booths: ["A-039", "A-040"] },
  { no: 5, name: "はなのすみれ", platform: "X", url: "https://x.com/hananosumire", note: "デザインフェスタvol.63 A-192,A-193", booths: ["A-192", "A-193"], researchNote: "告知ページで「ブース: A-192,A-193」を確認。" },
  { no: 6, name: "umino_syachi_s", platform: "X", url: "https://x.com/umino_syachi_s", note: "デザフェスVol63 両日B-239", booths: ["B-239"], researchNote: "検索結果でX表示名に「デザフェスVol63 両日B-239」を確認。" },
  { no: 7, name: "regalecus_00", platform: "X", url: "https://x.com/regalecus_00?lang=ja", note: "デザフェス B-193", booths: ["B-193"], researchNote: "検索結果でX表示名に「デザフェス B-193」を確認。" },
  { no: 8, name: "名無菜ナム", platform: "X", url: "https://x.com/kiwa_08927876", note: "デザフェス63 F-141", booths: ["F-141"] },
  { no: 9, name: "m0o0n", platform: "X", url: "https://x.com/m0o0npng", note: "—", officialName: "m0o0n" },
  { no: 10, name: "yofca", platform: "X", url: "https://x.com/yofca13", note: "デザフェス63 C-30", booths: ["C-030"], researchNote: "ユーザー確認によりC-30へ確定。" },
  { no: 11, name: "玉城きら", platform: "X", url: "https://x.com/kawaii_is_curse?lang=ja", note: "デザフェスC-135", booths: ["C-135"], researchNote: "検索結果でX表示名に「デザフェスC-135」を確認。公式名「かわいいは呪い」とアカウント説明が一致。" },
  { no: 12, name: "ふわふわマイマイ", platform: "X", url: "https://x.com/fuwafuwa_maimai?s=11&t=XS004Nul9k4XpmYv2GhcmA", note: "デザフェス63 B-33", booths: ["B-033"] },
  { no: 13, name: "Alien_Storm_", platform: "X", url: "https://x.com/Alien_Storm_", note: "デザフェス両日 西1F-111", booths: ["F-111"], researchNote: "検索結果でX表示名に「デザフェス両日 西1F-111」を確認。" },
  { no: 14, name: "mozzu", platform: "X", url: "https://x.com/mozzu123", note: "デザフェス両日 A-235", booths: ["A-235"], officialName: "mozzu" },
  { no: 15, name: "メタモルティファニ~", platform: "X", url: "https://x.com/FanCyAttacKchan", note: "デザフェス西F-023", booths: ["F-023"], researchNote: "ユーザー確認によりF-023へ確定。" },
  { no: 16, name: "ayaminakazawa", platform: "X", url: "https://x.com/ayaminakazawa", note: "Design festa B-348,349", booths: ["B-348", "B-349"], researchNote: "検索結果でX表示名に「Design festa B-348,349」を確認。" },
  { no: 17, name: "兎見のり恋", platform: "X", url: "https://x.com/norikoi_noriko", note: "デザフェス63 F-89", booths: ["F-089"] },
  { no: 18, name: "hao", platform: "X", url: "https://x.com/00hao00", note: "デザフェス両日 O-41", booths: ["O-041"], officialName: "hao" },
  { no: 19, name: "あにゃぱんぱか", platform: "X", url: "https://x.com/anyapanpaka", note: "デザフェス A-278", booths: ["A-278"] },
  { no: 20, name: "西塚em", platform: "X", url: "https://x.com/doxxxem", note: "コミティア東7 D04b" },
  { no: 21, name: "YUI", platform: "X", url: "https://x.com/Amnyuixx", note: "デザフェス63 F-2", booths: ["F-002"] },
  { no: 22, name: "来夏", platform: "X", url: "https://x.com/Raika_555", note: "デザフェス63 O-15", booths: ["O-015"] },
  { no: 23, name: "YUM", platform: "X", url: "https://x.com/Yummmcc", note: "デザフェスライブペイントE195", booths: ["E-195"], researchNote: "検索結果でX表示名に「デザフェスライブペイントE195」を確認。公式名はYUMMY。" },
  { no: 24, name: "Hiroko", platform: "X", url: "https://x.com/hiro046K", note: "COMITIA156 R05a" },
  { no: 25, name: "Lui", platform: "X", url: "https://x.com/lui_n24", note: "デザフェス63 F269", booths: ["F-269"], researchNote: "検索結果でX表示名に「デザフェス63 F269」を確認。" },
  { no: 26, name: "羽成ふみ", platform: "Bluesky", url: "https://bsky.app/profile/tokeruwakusei.bsky.social", note: "デザフェス63 F-324", booths: ["F-324"], researchNote: "Bluesky公開投稿で「F-324と設営しました」を確認。" },
  { no: 27, name: "Lemon jamco", platform: "Threads", url: "https://www.threads.com/@jamco_ooooo?xmt=AQG018EVJZ5HwM3Arz18RYzawGGRMbmAQMGlcvRSgw37hx4", note: "デザフェスE14 / アナログ絵専用", booths: ["E-014"], researchNote: "関連Xアカウント「レモンジャム子」の表示名に「デザフェスE14」を確認。" }
];

const profileDescriptions = {
  1: "=檸檬. illustrator, designer｜pastel+neon+nostalgia｜ILLUSTRATION 2025, VISIONS 2026掲載｜Store：https://t.co/BtO4QX3nxE｜Tag：#Eternal_White ™",
  2: "沼田ゾンビ⁉️イラストレーター￤造形￤Works：Ado『ギラギラ』『エルフ』｜DUSTCELL『憂いの化け物』￤水槽『はやく夜へ』etc.￤企業様、個人様問わずご連絡はこちらから。",
  3: "꩜ߞ⩓டㅁ~✮ㅁ𐅝⭑ᝈ⩓ᛂ⎿◙𑲊⋆ᮝ𞢼🅚ㅁᛃபⳭ𐩤꩜",
  4: "イラストレーター。character illustration。ご依頼はDMまで。LINEスタンプリリースしました。",
  5: "イラストレーター/インコ系Vtuber/マイクラ好き/どんな絵を描くかはHPを見てね。ファンネーム：すみひな。",
  6: "サイバー少女好き絵師です！ ※シャチとイルカは全然違います、みんなに鯱あれ！！無断使用&AI学習は禁止です！",
  7: "illustrator amina contact→DM or MAIL。SHOP→https://t.co/J1SJ60KLwS",
  8: "女の子と不条理な世界観の絵を描きます。ご依頼、展示のお誘い等はDMまたはメールにて。",
  9: "Illustrator。創作メインで雑多に好きなもの描く！毎日描くタグ▶#SketchB0o0k。無断転載禁止。",
  10: "PixelArtist/illustrator。ゲーム制作、デザインもしたり。無断転載、無断利用禁止。何かあればDMまでお願いします。",
  11: "かわいいは呪い。少女性カルト。お仕事はDMまたはメールまで。",
  12: "ぽっぷイラスト屋さん。",
  13: "𝘼𝙡𝙞𝙚𝙣 ☆ 𝙎𝙩𝙤𝙧𝙢 ⓒ 2024. N.B All Right Reserved. ある日嵐のようにやってきた私の宇宙人。予定、マーケット、入店先、問い合わせ情報はリンクから。",
  14: "カートゥーン調の絵を描きます。MV・グッズなど。制作実績：ソニー・ミュージックエンタテインメント様、CRAZYRACCOON様など。",
  15: "ファンシー・痛！萌えパラダイス。かわいいを探し求めるエクスプローラーです。",
  16: "映画のような夜。イラストレーター&デザイナー、京都芸術大学非常勤講師。SHOP：#楽園東京。",
  17: "illustrator / うさみのりこい。各種リンクまとめ、Contact、Skeb、グッズ、配信用アカウントあり。",
  18: "ポップでカラフルなイラストを描きます。VISIONS2026掲載。ご依頼は固定ツイートをご確認ください。無断転載、使用、自作発言、AI学習禁止。",
  19: "Illustrator。懐かしさと新しさが共存するゆめかわポップ。ご連絡はDMまたはメールまで。",
  20: "NISHIZUKAem/水彩画家。虫と花。カドコミにて「人外カルテ」連載中。単行本：非合法アンダーランド/蟲籠奇譚/死相学探偵。",
  21: "各種SNS、依頼案内、ONLINE SHOP、MAIL、Skeb、サブアカウントへのリンクを掲載しています。",
  22: "絵を描いている。連絡はメール、Skebなどから。",
  23: "Illustrator / Artist。やむではなく、ゆむと読みます。ご相談、ご連絡はDM・HPまでお気軽にどうぞ。",
  24: "イラストレーター / illustrator。展示・イベント参加情報を発信中。お仕事のご相談はメールまで。",
  25: "illustration。ご依頼はMail、Skeb、SNS、Shopリンクから。",
  26: "描いたり作ったりする。一次創作。（稀にファンアート）100%手描き絵。私の絵や遊びの様子はメディア欄から。マイペース活動中。掲載画像のAI学習禁止。無断使用禁止。無断転載禁止。",
  27: "デジタルは @jamco_art。"
};

function loadData() {
  const source = fs.readFileSync(DATA_FILE, "utf8");
  const context = { window: {} };
  vm.runInNewContext(source, context, { filename: "data.js" });
  return context.window.DESIGN_FESTA_SAMPLE;
}

function normalize(value) {
  return String(value || "")
    .normalize("NFKC")
    .replace(/\s+/g, "")
    .toLowerCase();
}

function sortBooths(booths) {
  return [...booths].sort((a, b) => {
    const [, pa = "", na = "0"] = a.match(/^([A-Z]+)-?0*(\d+)/) || [];
    const [, pb = "", nb = "0"] = b.match(/^([A-Z]+)-?0*(\d+)/) || [];
    return pa.localeCompare(pb) || Number(na) - Number(nb) || a.localeCompare(b);
  });
}

function extractJsonObject(source, marker) {
  const start = source.indexOf(marker);
  if (start < 0) throw new Error(`Marker not found: ${marker}`);
  const braceStart = source.indexOf("{", start);
  let depth = 0;
  let inString = false;
  let escaped = false;

  for (let index = braceStart; index < source.length; index += 1) {
    const char = source[index];
    if (inString) {
      if (escaped) escaped = false;
      else if (char === "\\") escaped = true;
      else if (char === "\"") inString = false;
      continue;
    }

    if (char === "\"") inString = true;
    else if (char === "{") depth += 1;
    else if (char === "}") {
      depth -= 1;
      if (depth === 0) return source.slice(braceStart, index + 1);
    }
  }

  throw new Error(`Could not extract object after marker: ${marker}`);
}

function buildBoothGeometry(demoData) {
  const geometry = new Map();

  for (const [hallKey, hall] of Object.entries(demoData.halls || {})) {
    const floor = floorKeys[hallKey];
    if (!floor) continue;

    for (const [areaKey, area] of Object.entries(hall.areas || {})) {
      for (const [boothId, booth] of Object.entries(area.booths || {})) {
        geometry.set(boothId, {
          booth: boothId,
          hall: hallKey,
          floor: floor.id,
          floorName: floor.name,
          areaKey,
          areaName: area.name || areaAliases[areaKey] || `${areaKey}エリア`,
          x: ((booth.x + booth.w / 2) / hall.imageSize.w) * 100,
          y: ((booth.y + booth.h / 2) / hall.imageSize.h) * 100,
          w: (booth.w / hall.imageSize.w) * 100,
          h: (booth.h / hall.imageSize.h) * 100
        });
      }
    }
  }

  return geometry;
}

function buildOfficialExhibitorsFromFinder() {
  if (!fs.existsSync(FINDER_CACHE_FILE)) return [];

  const html = fs.readFileSync(FINDER_CACHE_FILE, "utf8");
  const demoData = JSON.parse(extractJsonObject(html, "window._DEMO_DATA ="));
  const geometry = buildBoothGeometry(demoData);
  const groups = new Map();

  for (const [booth, entries] of Object.entries(demoData.boothDataMap || {})) {
    for (const entry of entries) {
      const name = String(entry.n || entry.name || "").trim();
      if (!name) continue;

      const key = [
        name,
        entry.y || "",
        entry.d || entry.day || "",
        entry.g || "",
        entry.s || ""
      ].join("\u0001");

      if (!groups.has(key)) {
        groups.set(key, {
          name,
          yomi: entry.y || "",
          days: entry.d || entry.day || "未確認",
          category: entry.g || "未分類",
          subcategory: entry.s || "",
          booths: new Set(),
          positions: []
        });
      }

      const group = groups.get(key);
      group.booths.add(booth);
      const position = geometry.get(booth);
      if (position) group.positions.push(position);
    }
  }

  return [...groups.values()].map((group) => {
    const booths = sortBooths(group.booths);
    const firstPosition = group.positions[0];
    return {
      name: group.name,
      yomi: group.yomi,
      booth: booths.join(" / "),
      area: firstPosition
        ? `${firstPosition.floorName} ${firstPosition.areaName}`
        : areaAliases[booths[0]?.[0]] || "未確認",
      days: group.days,
      category: group.category,
      subcategory: group.subcategory,
      positions: group.positions
    };
  });
}

function loadOfficialExhibitors(current) {
  const cachedOfficial = buildOfficialExhibitorsFromFinder();
  if (cachedOfficial.length) return cachedOfficial;
  return current.exhibitors || [];
}

function findOfficial(allExhibitors, purchase) {
  if (purchase.booths?.length) {
    const byBooth = allExhibitors.find((item) =>
      purchase.booths.some((booth) => item.positions?.some((position) => position.booth === booth))
    );
    if (byBooth) return byBooth;
  }

  const target = normalize(purchase.officialName || purchase.name);
  return allExhibitors.find((item) => normalize(item.name) === target);
}

function snsObject(purchase) {
  const sns = { x: "", instagram: "", bluesky: "", threads: "" };
  const platform = purchase.platform.toLowerCase();
  if (platform === "x") sns.x = purchase.url;
  if (platform === "bluesky") sns.bluesky = purchase.url;
  if (platform === "threads") sns.threads = purchase.url;
  return sns;
}

function thumbnailPath(purchase) {
  const stem = `purchase-${String(purchase.no).padStart(2, "0")}`;
  for (const extension of [".jpg", ".png", ".webp"]) {
    const fileName = `${stem}${extension}`;
    if (fs.existsSync(new URL(fileName, AVATAR_DIR))) return `assets/avatars/${fileName}`;
  }
  return "";
}

function normalizeBoothId(value) {
  const match = String(value || "").toUpperCase().match(/^([A-Z0])-?0*(\d+)$/);
  if (!match) return "";
  const prefix = match[1] === "0" ? "O" : match[1];
  return `${prefix}-${String(Number(match[2])).padStart(3, "0")}`;
}

function boothsFromAssetName(fileName) {
  const stem = fileName
    .replace(/\.[^.]+$/, "")
    .toLowerCase()
    .replace(/^0-/, "o-")
    .replace(/_\d+$/, "");
  return [...stem.matchAll(/[a-z]-?\d{3}/g)]
    .map((match) => normalizeBoothId(match[0]))
    .filter(Boolean);
}

function sortAssetFiles(files) {
  return [...files].sort((a, b) => a.localeCompare(b, "ja", { numeric: true }));
}

function buildArtworkAssets() {
  if (!fs.existsSync(ASSETS_DIR)) return [];
  return sortAssetFiles(fs.readdirSync(ASSETS_DIR))
    .filter((fileName) => /\.(jpe?g|png|webp)$/i.test(fileName))
    .map((fileName) => ({
      fileName,
      booths: boothsFromAssetName(fileName)
    }))
    .filter((asset) => asset.booths.length > 0);
}

const artworkAssets = buildArtworkAssets();

function artworkImagesFor(purchase, official) {
  const sourceBooths = purchase.booths?.length
    ? purchase.booths
    : (official?.positions || []).map((position) => position.booth);
  const boothIds = new Set(sourceBooths.map(normalizeBoothId).filter(Boolean));

  return artworkAssets
    .filter((asset) => asset.booths.some((booth) => boothIds.has(booth)))
    .map((asset, index) => ({
      src: `assets/${asset.fileName}`,
      fileName: asset.fileName,
      alt: `${purchase.name} ${index + 1}`,
      booths: asset.booths
    }));
}

function toPurchasedItem(purchase, official) {
  const requestedBooths = new Set((purchase.booths || []).map(normalizeBoothId).filter(Boolean));
  const positions = requestedBooths.size
    ? (official?.positions || []).filter((position) => requestedBooths.has(normalizeBoothId(position.booth)))
    : (official?.positions || []);
  const firstPosition = positions[0];
  const booth = purchase.booths?.length ? purchase.booths.join(" / ") : official?.booth || "ブース未確認";
  const area = firstPosition
    ? `${firstPosition.floorName} ${firstPosition.areaName}`
    : official?.area || "マップ位置未確認";
  const category = official?.category || "未照合";
  const sourceType = purchase.platform;
  const description = profileDescriptions[purchase.no] || "SNSプロフィール自己紹介文は未確認です。";

  return {
    id: `purchase-${String(purchase.no).padStart(2, "0")}`,
    purchaseNo: purchase.no,
    name: purchase.name,
    yomi: official?.yomi || "",
    booth,
    area,
    days: official?.days || (purchase.note.includes("デザフェス") ? "未確認" : "イベント情報未確認"),
    category,
    subcategory: official?.subcategory || "",
    description,
    sourceType,
    sourceUrl: purchase.url,
    thumbnailUrl: thumbnailPath(purchase),
    artworkImages: artworkImagesFor(purchase, official),
    sns: snsObject(purchase),
    positions,
    officialName: official?.name || ""
  };
}

const current = loadData();
const allExhibitors = loadOfficialExhibitors(current);
const exhibitors = purchases.map((purchase) => toPurchasedItem(purchase, findOfficial(allExhibitors, purchase)));
const mappedCount = exhibitors.filter((item) => item.positions.length > 0).length;

const nextData = {
  event: {
    id: "design-festa-vol63-purchases",
    name: "デザインフェスタ vol.63 購入サークルマップ",
    dates: "2026-05-23 / 2026-05-24",
    venue: "東京ビッグサイト 西&南ホール全館",
    officialUrl: "https://designfesta.com/",
    boothFinderUrl: "https://designfestagallery.com/booth-finder/",
    note: `購入リスト${exhibitors.length}件。公式Booth Finderの位置と照合できたものは${mappedCount}件。`
  },
  map: current.map,
  exhibitors
};

fs.writeFileSync(DATA_FILE, `window.DESIGN_FESTA_SAMPLE = ${JSON.stringify(nextData, null, 2)};\n`, "utf8");

console.log(JSON.stringify({
  purchases: exhibitors.length,
  mapped: mappedCount,
  unmatched: exhibitors.filter((item) => item.positions.length === 0).map((item) => item.name)
}, null, 2));
