import fs from "node:fs";
import vm from "node:vm";

const FINDER_URL =
  "https://designfestagallery.com/wp-content/uploads/2022/03/map-prototype-v3r5.html";
const OFFICIAL_SOURCE_URL = "https://designfestagallery.com/booth-finder/";
const OUT_FILE = new URL("../data.js", import.meta.url);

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

function loadExistingManualData() {
  if (!fs.existsSync(OUT_FILE)) return [];
  const source = fs.readFileSync(OUT_FILE, "utf8");
  const context = { window: {} };
  vm.runInNewContext(source, context, { filename: "data.js" });
  return context.window.DESIGN_FESTA_SAMPLE?.exhibitors || [];
}

function normalizeName(value) {
  return String(value || "")
    .replace(/\s+/g, "")
    .replace(/[／/].*$/, "")
    .toLowerCase();
}

function sortBooths(booths) {
  return [...booths].sort((a, b) => {
    const [, pa = "", na = "0"] = a.match(/^([A-Z]+)-?0*(\d+)/) || [];
    const [, pb = "", nb = "0"] = b.match(/^([A-Z]+)-?0*(\d+)/) || [];
    return pa.localeCompare(pb) || Number(na) - Number(nb) || a.localeCompare(b);
  });
}

function buildBoothGeometry(demoData) {
  const geometry = new Map();
  const floors = {};

  for (const [hallKey, hall] of Object.entries(demoData.halls || {})) {
    const floor = floorKeys[hallKey];
    if (!floor) continue;

    floors[floor.id] = {
      officialKey: hallKey,
      name: floor.name,
      imageUrl: hall.imageUrl,
      imageSize: hall.imageSize
    };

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

  return { geometry, floors };
}

function makeId(name, days, booths) {
  const base = `${name}-${days}-${booths[0] || ""}`
    .normalize("NFKC")
    .replace(/[\s/／]+/g, "-")
    .replace(/[^\p{Letter}\p{Number}-]+/gu, "")
    .replace(/^-+|-+$/g, "")
    .toLowerCase();
  return base || `exhibitor-${booths[0] || "unknown"}`;
}

function compactBoothList(booths) {
  return sortBooths(booths).join(" / ");
}

function mergeManualDetails(item, manualByName) {
  const manual = manualByName.get(normalizeName(item.name));
  if (!manual) return item;

  return {
    ...item,
    summary: manual.summary || item.summary,
    appearance: manual.appearance || item.appearance,
    sourceType: manual.sourceType || item.sourceType,
    sourceUrl: manual.sourceUrl || item.sourceUrl,
    sns: manual.sns || item.sns
  };
}

async function main() {
  const response = await fetch(FINDER_URL);
  if (!response.ok) {
    throw new Error(`Failed to fetch official finder: ${response.status}`);
  }

  const html = await response.text();
  const demoData = JSON.parse(extractJsonObject(html, "window._DEMO_DATA ="));
  const { geometry, floors } = buildBoothGeometry(demoData);
  const manualData = loadExistingManualData();
  const manualByName = new Map(manualData.map((item) => [normalizeName(item.name), item]));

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

  const exhibitors = [...groups.values()].map((group) => {
    const booths = sortBooths(group.booths);
    const firstPosition = group.positions[0];
    const area = firstPosition
      ? `${firstPosition.floorName} ${firstPosition.areaName}`
      : areaAliases[booths[0]?.[0]] || "未確認";
    const detail = group.subcategory
      ? `${group.category} / ${group.subcategory}`
      : group.category;

    return mergeManualDetails(
      {
        id: makeId(group.name, group.days, booths),
        name: group.name,
        yomi: group.yomi,
        booth: compactBoothList(booths),
        area,
        days: group.days,
        category: group.category,
        subcategory: group.subcategory,
        summary: `公式Booth Finder掲載ジャンル: ${detail}`,
        appearance: firstPosition
          ? `${firstPosition.floorName} ${firstPosition.areaName}に配置。詳細マップ上で該当ブースを確認できます。`
          : "公式Booth Finderにブース番号はありますが、座標情報は未取得です。",
        sourceType: "公式Booth Finder",
        sourceUrl: OFFICIAL_SOURCE_URL,
        sns: { x: "", instagram: "" },
        positions: group.positions
      },
      manualByName
    );
  });

  exhibitors.sort((a, b) => {
    const boothA = a.positions[0]?.booth || a.booth;
    const boothB = b.positions[0]?.booth || b.booth;
    return sortBooths([boothA, boothB])[0] === boothA ? -1 : 1;
  });

  const output = {
    event: {
      id: "design-festa-vol63",
      name: "デザインフェスタ vol.63",
      dates: "2026-05-23 / 2026-05-24",
      venue: "東京ビッグサイト 西&南ホール全館",
      officialUrl: "https://designfesta.com/",
      boothFinderUrl: OFFICIAL_SOURCE_URL,
      note: `公式Booth Finderから${exhibitors.length}件の出展者を正規化。ブース単位では${Object.keys(demoData.boothDataMap || {}).length}件。`
    },
    map: { floors },
    exhibitors
  };

  fs.writeFileSync(
    OUT_FILE,
    `window.DESIGN_FESTA_SAMPLE = ${JSON.stringify(output, null, 2)};\n`,
    "utf8"
  );

  console.log(
    JSON.stringify(
      {
        exhibitors: exhibitors.length,
        booths: Object.keys(demoData.boothDataMap || {}).length,
        floors: Object.keys(floors)
      },
      null,
      2
    )
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
