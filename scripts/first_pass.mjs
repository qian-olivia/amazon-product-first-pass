import fs from "node:fs/promises";
import { FileBlob, SpreadsheetFile } from "@oai/artifact-tool";

const args = process.argv.slice(2);
if (!args.length || args.includes("--help")) {
  process.stdout.write("Usage: node first_pass.mjs <input.xlsx> [--sheet <name>] [--output <result.json>] [--top <n>]\n");
  process.exit(args.length ? 0 : 2);
}
const inputPath = args[0];
const valueAfter = (flag) => {
  const i = args.indexOf(flag);
  return i >= 0 ? args[i + 1] : null;
};
const requestedSheet = valueAfter("--sheet");
const outputPath = valueAfter("--output");
const topN = Number(valueAfter("--top") ?? 100);

const wb = await SpreadsheetFile.importXlsx(await FileBlob.load(inputPath));
let sheet = requestedSheet ? wb.worksheets.getItem(requestedSheet) : null;
if (!sheet) {
  for (const candidate of wb.worksheets.items) {
    const used = candidate.getUsedRange(true);
    const firstRows = used ? used.getRangeByIndexes(0, 0, Math.min(3, used.rowCount), used.columnCount).values : [];
    if (firstRows.some((r) => r.some((v) => String(v ?? "").trim() === "ASIN"))) {
      sheet = candidate;
      break;
    }
  }
}
if (!sheet) throw new Error("No worksheet with an ASIN header was found.");

const used = sheet.getUsedRange(true);
const values = used.values;
const headerRow = values.findIndex((r) => r.some((v) => String(v ?? "").trim() === "ASIN"));
if (headerRow < 0) throw new Error("ASIN header not found.");
const headers = values[headerRow].map((v) => String(v ?? "").trim());
const index = Object.fromEntries(headers.map((h, i) => [h, i]));
const aliases = {
  asin:["ASIN"], parent:["父ASIN","Parent ASIN"], title:["商品标题","标题","Title"],
  category:["类目路径","Category Path"], smallCategory:["小类目","Small Category"],
  price:["价格($)","价格","Price"], sales:["月销量","Monthly Sales"],
  reviews:["评分数","评论数","Reviews"], rating:["评分","星级","Rating"],
  fba:["FBA($)","FBA费","FBA"], margin:["毛利率","Gross Margin"],
  age:["上架天数","Listing Age"], packageWeight:["包装重量","Package Weight"],
  variants:["变体数","Variants","Variant Count"],
  packageWeightConverted:["包装重量（单位换算）"], packageSize:["包装尺寸","Package Dimensions"],
  packageSizeConverted:["包装尺寸（单位换算）"], fulfillment:["配送方式","Fulfillment"],
};
const col = {};
for (const [key, names] of Object.entries(aliases)) col[key] = names.map((n) => index[n]).find((i) => i != null) ?? -1;
const required = ["asin","title","price","sales","reviews","age"];
const missingRequired = required.filter((k) => col[k] < 0);
if (missingRequired.length) throw new Error(`Missing required columns: ${missingRequired.join(", ")}`);

const num = (v) => {
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  if (v == null || v === "") return null;
  const n = Number(String(v).replace(/[$,%]/g, "").replace(/,/g, "").trim());
  return Number.isFinite(n) ? n : null;
};
const ratio = (v) => {
  const n = num(v);
  return n == null ? null : Math.abs(n) > 1.5 ? n / 100 : n;
};
const firstNumber = (s) => {
  const m = String(s ?? "").match(/[\d.]+/);
  return m ? Number(m[0]) : null;
};
const pounds = (v) => {
  const s = String(v ?? "").toLowerCase();
  const n = firstNumber(s);
  if (n == null) return null;
  if (s.includes("kg")) return n * 2.2046226218;
  if ((s.includes(" g") || s.endsWith("g")) && !s.includes("kg")) return n / 453.59237;
  if (s.includes("ounce") || s.includes(" oz")) return n / 16;
  return n;
};
const inches = (v) => {
  const s = String(v ?? "").toLowerCase();
  const ns = [...s.matchAll(/[\d.]+/g)].slice(0, 3).map((m) => Number(m[0]));
  if (ns.length !== 3 || ns.some((n) => !Number.isFinite(n))) return null;
  const factor = s.includes("cm") ? 1 / 2.54 : s.includes("mm") ? 1 / 25.4 : 1;
  return ns.map((n) => n * factor).sort((a, b) => b - a);
};
const value = (r, key) => col[key] < 0 ? null : r[col[key]];

const hardPatterns = [
  ["明显IP/授权风险",/disney|marvel|spider[- ]?man|spidey|hello kitty|pokemon|minecraft|star wars|harry potter|bluey|paw patrol|sanrio|nintendo|mickey|snoopy|barbie|peppa pig|toy story|labubu|pop mart|fifa|nfl|nba|mlb/i],
  ["带电/电器",/electric|electronic|battery|rechargeable|type-c|usb|cordless|heater|heated|steamer|humidifier|air purifier|vacuum|blender|motor|sensor|\bled\b|digital|automatic|touchless|bluetooth/i],
  ["儿童/婴幼儿",/\bbaby\b|infant|toddler|kids'?|children|nursery|crib|pacifier/i],
  ["危险品/化学/香氛",/pesticide|insecticide|chemical|disinfect|air freshener|fragrance|scented|incense|mosquito repellent|citronella|essential oil|wax melt|lighter|torch|fire pit/i],
  ["易碎材质",/\bglass\b|ceramic|porcelain|mirror|crystal|stoneware/i],
  ["医疗/功效",/medical|orthopedic|pain relief|therapy|therapeutic|sleep apnea/i],
];
const reviewPatterns = [
  ["精确适配",/compatible with|replacement|fits?\b|for [A-Z][A-Za-z0-9-]+ model/i],
  ["吸盘/粘胶",/suction|adhesive|no[- ]drill|stick[- ]on/i],
  ["密封/防漏",/leak[- ]?proof|airtight|seal(ed|ing)?/i],
  ["材料/性能声明",/\b304\b|titanium|food grade|heat resistant|load bearing|heavy duty/i],
  ["专利提示",/patent|patent pending/i],
  ["强季节待趋势验证",/christmas|halloween|easter|valentine|birthday|graduation|4th of july|independence day|back to school|party decoration|party favor/i],
  ["食品接触",/kitchen|food|bread|baking|juicer|jar|freezer|dishwasher/i],
  ["纺织品",/bag|fabric|cotton|linen|towel|curtain|cover|mat\b/i],
];

const rawRows = values.slice(headerRow + 1).filter((r) => String(value(r, "asin") ?? "").trim());
const normalized = rawRows.map((r, i) => {
  const title = String(value(r, "title") ?? "");
  const category = String(value(r, "category") ?? "");
  const text = `${title} ${category}`;
  const actualLb = pounds(value(r, "packageWeightConverted") ?? value(r, "packageWeight"));
  const dims = inches(value(r, "packageSizeConverted") ?? value(r, "packageSize"));
  const volumeLb = dims ? dims[0] * dims[1] * dims[2] / 139 : null;
  const chargeableLb = actualLb == null ? volumeLb : volumeLb == null ? actualLb : Math.max(actualLb, volumeLb);
  const hardRiskFlags = hardPatterns.filter(([,re]) => re.test(text)).map(([name]) => name);
  const reviewFlags = reviewPatterns.filter(([,re]) => re.test(text)).map(([name]) => name);
  return {
    sourceRow: headerRow + i + 2,
    asin:String(value(r,"asin")), parent:String(value(r,"parent") ?? "").trim() || String(value(r,"asin")),
    title, category, smallCategory:String(value(r,"smallCategory") ?? ""),
    price:num(value(r,"price")), monthlySales:num(value(r,"sales")), reviews:num(value(r,"reviews")),
    rating:num(value(r,"rating")), fbaFee:num(value(r,"fba")), grossMargin:ratio(value(r,"margin")),
    listingAgeDays:num(value(r,"age")), fulfillment:String(value(r,"fulfillment") ?? ""),
    variantCount:num(value(r,"variants")),
    packageActualLb:actualLb, packageDimsIn:dims, volumeWeightLb:volumeLb, chargeableWeightLb:chargeableLb,
    hardRiskFlags, reviewFlags,
  };
});

const bestByParent = new Map();
for (const row of normalized) {
  const old = bestByParent.get(row.parent);
  if (!old || (row.monthlySales ?? -1) > (old.monthlySales ?? -1)) bestByParent.set(row.parent, row);
}
const parents = [...bestByParent.values()];
const categoryCounts = new Map();
for (const row of parents) categoryCounts.set(row.category, (categoryCounts.get(row.category) ?? 0) + 1);

const priceScore = (p) => p == null || p < 9.9 ? 0 : p <= 15 ? 1 : p <= 25 ? 3 : p <= 35 ? 2 : 1;
const salesScore = (x) => x == null || x < 200 ? 0 : x < 300 ? 1 : x < 500 ? 2 : x < 1000 ? 3 : 4;
const reviewScore = (x) => x == null || x > 200 ? 0 : x <= 10 ? 4 : x <= 30 ? 3 : x <= 100 ? 2 : 1;
const marginScore = (x) => x == null || x < 0.35 ? 0 : x < 0.55 ? 1 : x < 0.65 ? 2 : 3;
const weightScore = (x) => x == null || x > 3 ? 0 : x <= 0.75 ? 3 : x <= 1.5 ? 2 : 1;
const ageScore = (x) => x == null || x > 365 ? 0 : x <= 90 ? 2 : x <= 180 ? 1 : 0;

for (const row of parents) {
  const hardReasons = [];
  if (row.price == null) hardReasons.push("价格缺失"); else if (row.price < 9.9) hardReasons.push("价格低于$9.90");
  if (row.monthlySales == null) hardReasons.push("月销量缺失"); else if (row.monthlySales < 200) hardReasons.push("月销量低于200");
  if (row.reviews == null) hardReasons.push("评分数缺失"); else if (row.reviews > 200) hardReasons.push("评分数高于200");
  if (row.grossMargin != null && row.grossMargin < 0.35) hardReasons.push("卖家精灵毛利率低于35%");
  if (row.listingAgeDays == null) hardReasons.push("上架天数缺失"); else if (row.listingAgeDays > 365) hardReasons.push("上架超过365天");
  if (row.chargeableWeightLb != null && row.chargeableWeightLb > 3) hardReasons.push("可计费重高于3磅");
  if (row.variantCount != null && row.variantCount >= 5) hardReasons.push("变体数达到或超过5个");
  hardReasons.push(...row.hardRiskFlags);
  const missingData = [];
  if (row.grossMargin == null) missingData.push("毛利率");
  if (row.chargeableWeightLb == null) missingData.push("计费重");
  if (row.variantCount == null) missingData.push("变体数");
  row.hardReasons = [...new Set(hardReasons)];
  row.missingData = missingData;
  row.lowPriceWarning = row.price != null && row.price >= 9.9 && row.price <= 15;
  row.score = priceScore(row.price) + salesScore(row.monthlySales) + reviewScore(row.reviews) + marginScore(row.grossMargin) + weightScore(row.chargeableWeightLb) + ageScore(row.listingAgeDays);
  row.sameCategoryParents = categoryCounts.get(row.category) ?? 0;
  row.seasonalWarning = row.reviewFlags.includes("强季节待趋势验证");
  row.labels = [row.lowPriceWarning ? "低价待利润验证" : null, row.seasonalWarning ? "强季节待趋势验证" : null].filter(Boolean);
  row.quantTier = row.hardReasons.length ? "淘汰" : row.missingData.length || row.score < 11 ? "观察" : row.score >= 15 ? "优先进入第二轮" : "保留";
}

const order = {"优先进入第二轮":0,"保留":1,"观察":2,"淘汰":3};
parents.sort((a,b) => order[a.quantTier] - order[b.quantTier] || b.score - a.score || (b.monthlySales ?? 0) - (a.monthlySales ?? 0));
const counts = Object.fromEntries(["优先进入第二轮","保留","观察","淘汰"].map((k) => [k, parents.filter((r) => r.quantTier === k).length]));
const result = {
  source:{file:inputPath,sheet:sheet.name,sourceRows:rawRows.length,parentRows:parents.length},
  columns:{missingRequired,available:headers.filter(Boolean)},
  thresholds:{minPrice:9.9,minMonthlySales:200,maxReviews:200,minGrossMargin:0.35,maxAgeDays:365,maxChargeableWeightLb:3,maxVariantsExclusive:5,volumeDivisor:139},
  counts,
  candidates:parents.filter((r) => r.quantTier !== "淘汰").slice(0, Number.isFinite(topN) ? topN : 100),
  rejectedSummary:parents.filter((r) => r.quantTier === "淘汰").reduce((acc,r) => { for (const reason of r.hardReasons) acc[reason]=(acc[reason]??0)+1; return acc; },{}),
};
const json = JSON.stringify(result, null, 2);
if (outputPath) {
  await fs.mkdir(outputPath.split("/").slice(0,-1).join("/") || ".", { recursive:true });
  await fs.writeFile(outputPath, json, "utf8");
}
process.stdout.write(JSON.stringify({source:result.source,counts:result.counts,output:outputPath ?? null}) + "\n");
