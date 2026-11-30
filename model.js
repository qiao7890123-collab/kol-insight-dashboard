/* Reusable KOL paid-media data model. No customer-specific sheet IDs or product rules. */
(function (root) {
  "use strict";

  const DEFINITIONS = {
    annual: {
      label: "年度投放", required: ["cost", "country", "product", "ad"],
      fields: {
        year: ["年度", "year", "report year", "年份"],
        month: ["月份", "month", "投放月份"],
        time: ["time", "统计时段", "投放时段", "日期", "date", "period", "reporting period"],
        phrase: ["phrase", "周期", "投放周期", "阶段标签"],
        country: ["country", "国家", "市场", "market", "国家地区"],
        category: ["category", "品类", "类目", "product category"],
        series: ["product series", "产品系列", "系列", "series"],
        product: ["product", "产品", "产品名", "产品型号", "落地页产品"],
        platform: ["platform", "渠道合并", "渠道", "投放平台", "媒体", "media"],
        objective: ["objective", "投放目标", "目标", "campaign objective"],
        creative: ["creative", "creative sub", "素材类型", "广告形式", "版位素材"],
        creator: ["kol", "kol name", "达人", "达人名", "达人名称", "creator", "influencer"],
        ad: ["ad name", "ad name(bv)", "广告名", "广告名称", "素材广告名", "ad"],
        materialId: ["素材id", "素材 id", "material id", "asset id", "video id", "视频id"],
        videoUrl: ["视频链接", "素材链接", "video url", "video link", "link", "url"],
        cost: ["cost", "spend", "amount spent", "消耗", "花费", "广告消耗"],
        impr: ["impr.", "impr", "impressions", "曝光", "展示", "展示次数"],
        clicks: ["clicks", "click", "点击", "点击数", "link clicks"],
        atc: ["atc", "add to cart", "加购", "加购数"],
        pur: ["pur", "purchase", "purchases", "购买", "购买数", "订单数"],
        revenue: ["revenue", "sales value", "成交金额", "收入", "营收", "销售额"],
        currency: ["currency", "币种", "货币"],
      },
    },
    promo: {
      label: "促销表现", required: ["cost", "country", "product", "ad"],
      fields: {
        year: ["年度", "year", "促销年度", "年份"],
        phase: ["phase", "promo phase", "促销阶段", "活动阶段", "event"],
        time: ["time", "统计时段", "投放时段", "日期", "date", "period"],
        eventStart: ["活动开始", "促销开始", "event start", "promo start", "start date"],
        eventEnd: ["活动结束", "促销结束", "event end", "promo end", "end date"],
        country: ["country", "国家", "市场", "market", "国家地区"],
        category: ["category", "品类", "类目", "product category"],
        series: ["产品系列", "product series", "系列", "series"],
        product: ["product", "产品", "产品名", "产品型号"],
        platform: ["platform", "渠道合并", "渠道", "投放平台", "媒体"],
        objective: ["objective", "投放目标", "目标"],
        creative: ["creative sub", "creative", "素材类型", "广告形式"],
        creator: ["kol", "kol name", "达人", "达人名", "达人名称", "creator", "influencer"],
        ad: ["ad name", "ad name(bv)", "广告名", "广告名称", "ad"],
        materialId: ["素材id", "素材 id", "material id", "asset id", "video id", "视频id"],
        videoUrl: ["视频链接", "素材链接", "video url", "video link", "link", "url"],
        cost: ["cost", "spend", "amount spent", "消耗", "花费", "广告消耗"],
        impr: ["impr.", "impr", "impressions", "曝光", "展示", "展示次数"],
        clicks: ["clicks", "click", "点击", "点击数", "link clicks"],
        atc: ["atc", "add to cart", "加购", "加购数"],
        pur: ["pur", "purchase", "purchases", "购买", "购买数", "订单数"],
        revenue: ["revenue", "sales value", "成交金额", "收入", "营收", "销售额"],
        currency: ["currency", "币种", "货币"],
      },
    },
    material: {
      label: "素材台账", required: [],
      fields: {
        year: ["年度", "year", "年份"],
        country: ["country", "国家", "市场", "market"],
        category: ["category", "品类", "类目"],
        product: ["product", "产品", "产品名", "产品型号"],
        platform: ["platform", "渠道", "投放平台", "媒体"],
        creative: ["creative", "素材类型", "横竖版", "orientation"],
        creator: ["kol name", "kol", "达人", "达人名", "达人名称", "creator"],
        ad: ["ad name(bv)", "ad name", "广告名", "广告名称", "素材名称", "asset name"],
        materialId: ["素材id", "素材 id", "material id", "asset id", "video id", "视频id"],
        videoUrl: ["link", "ytb link", "视频链接", "素材链接", "video url", "video link", "url"],
        startDate: ["开始投放日期", "开始投放时间", "投放开始日期", "start date", "launch date", "首次投放日期"],
      },
    },
    calendar: {
      label: "促销日历", required: ["year", "phase", "eventStart", "eventEnd"],
      fields: {
        year: ["年度", "year", "年份"],
        phase: ["phase", "促销阶段", "event", "活动"],
        eventStart: ["开始日期", "活动开始", "促销开始", "event start", "start date"],
        eventEnd: ["结束日期", "活动结束", "促销结束", "event end", "end date"],
      },
    },
  };
  const METRICS = ["cost", "impr", "clicks", "atc", "pur", "revenue"];
  const GROUP_DIMS = ["year", "country", "product", "platform", "objective", "phrase"];
  const FILTERS = {
    overview: ["year", "country", "category", "series", "product", "platform", "objective", "creative", "month", "phrase"],
    profile: ["year", "country", "category", "series", "product", "platform", "objective", "creative", "month", "phrase"],
    promo: ["year", "phase", "country", "category", "series", "product", "platform", "objective", "creative"],
  };
  const DIM_LABELS = { year: "年度", phase: "促销阶段", country: "国家", category: "品类", series: "系列", product: "产品", platform: "平台", objective: "投放目标", creative: "素材类型", month: "月份", phrase: "Phrase" };

  const str = value => value == null ? "" : String(value).trim();
  const key = value => str(value).normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
  const personKey = value => str(value).normalize("NFKD").toLowerCase().replace(/\p{M}/gu, "").replace(/[^\p{L}\p{N}]+/gu, "");
  const uniq = values => [...new Set(values)];
  const div = (top, bottom) => Number.isFinite(top) && Number.isFinite(bottom) && bottom > 0 ? top / bottom : null;
  function parseNumber(value) {
    if (typeof value === "number") return Number.isFinite(value) ? value : null;
    let text = str(value).replace(/[,$€£\s]/g, "");
    if (!text || /^[-—–]$/.test(text)) return null;
    if (/^\(.+\)$/.test(text)) text = "-" + text.slice(1, -1);
    if (/%$/.test(text)) return Number(text.slice(0, -1)) / 100;
    const number = Number(text);
    return Number.isFinite(number) ? number : null;
  }
  function dateISO(year, month, day) {
    const date = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
    if (date.getUTCFullYear() !== Number(year) || date.getUTCMonth() + 1 !== Number(month) || date.getUTCDate() !== Number(day)) return "";
    return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  }
  function parseDate(value, yearHint, date1904 = false) {
    if (typeof value === "number" && value > 1000 && value < 100000) {
      const date = new Date(Date.UTC(date1904 ? 1904 : 1899, date1904 ? 0 : 11, date1904 ? 1 : 30) + Math.floor(value) * 86400000);
      return date.toISOString().slice(0, 10);
    }
    const text = str(value);
    if (!text) return "";
    let match = /(20\d{2})[./年-]\s*(\d{1,2})[./月-]\s*(\d{1,2})/.exec(text);
    if (match) return dateISO(+match[1], +match[2], +match[3]);
    match = /^(\d{1,2})[./月-]\s*(\d{1,2})/.exec(text);
    if (match && yearHint) return dateISO(yearHint, +match[1], +match[2]);
    match = /^(\d{4})$/.exec(text);
    if (match && yearHint) return dateISO(yearHint, +text.slice(0, 2), +text.slice(2));
    return "";
  }
  function parseWindow(value, yearHint, date1904 = false) {
    if (typeof value === "number") {
      const date = parseDate(value, yearHint, date1904);
      return date ? { start: date, end: date } : null;
    }
    const text = str(value);
    if (!text) return null;
    const full = text.match(/20\d{2}[./年-]\s*\d{1,2}[./月-]\s*\d{1,2}/g);
    if (full?.length >= 2) {
      const start = parseDate(full[0], yearHint), end = parseDate(full[1], yearHint);
      return start && end && end >= start ? { start, end } : null;
    }
    const compact = text.replace(/\s/g, "");
    let match = /^(\d{1,2})[./月](\d{1,2})\D+(\d{1,2})[./月](\d{1,2})/.exec(compact);
    if (!match) match = /^(\d{2})(\d{2})[-~–—至]+(\d{2})(\d{2})$/.exec(compact);
    if (match && yearHint) {
      const start = dateISO(yearHint, +match[1], +match[2]);
      const end = dateISO(yearHint + (+match[3] < +match[1] ? 1 : 0), +match[3], +match[4]);
      return start && end && end >= start ? { start, end } : null;
    }
    match = /^(?:(20\d{2})[-/年])?(\d{1,2})月$/.exec(compact);
    if (match && (match[1] || yearHint)) {
      const year = +(match[1] || yearHint), month = +match[2];
      if (month < 1 || month > 12) return null;
      return { start: dateISO(year, month, 1), end: dateISO(year, month, new Date(Date.UTC(year, month, 0)).getUTCDate()) };
    }
    const date = parseDate(text, yearHint, date1904);
    return date ? { start: date, end: date } : null;
  }
  function parseYear(value, fallback = "") {
    const text = str(value);
    let match = /(20\d{2})/.exec(text);
    if (match) return +match[1];
    match = /(?:^|\D)(\d{2})\s*['’]?\s*(?:PD|PF|BF)?(?:$|\D)/i.exec(text);
    if (match) return 2000 + +match[1];
    return fallback ? parseYear(fallback) : null;
  }
  function parsePhase(value) {
    const match = /(?:^|[^A-Z])(PD|PF|BF)(?:$|[^A-Z])/i.exec(str(value));
    return match ? match[1].toUpperCase() : "";
  }
  function parseMonth(value, time = "") {
    const numeric = Number(value);
    if (Number.isInteger(numeric) && numeric >= 1 && numeric <= 12) return numeric;
    let match = /(?:^|[-/年])(\d{1,2})月?$/.exec(str(value));
    if (match && +match[1] >= 1 && +match[1] <= 12) return +match[1];
    match = /(?:20\d{2}[-/年])?(\d{1,2})[./月]/.exec(str(time));
    return match && +match[1] >= 1 && +match[1] <= 12 ? +match[1] : null;
  }
  function safeVideoUrl(value) {
    try {
      const url = new URL(str(value));
      if (!["https:", "http:"].includes(url.protocol) || url.username || url.password) return "";
      if (/^(docs\.google\.com|script\.google\.com|sheets\.google\.com)$/.test(url.hostname.toLowerCase())) return "";
      return url.href;
    } catch { return ""; }
  }
  function videoIdentity(url) {
    if (!url) return "";
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, "").toLowerCase();
    let match;
    if (host === "youtu.be") return `youtube:${parsed.pathname.split("/").filter(Boolean)[0]}`;
    if (host.endsWith("youtube.com")) return `youtube:${parsed.searchParams.get("v") || parsed.pathname.match(/\/(?:shorts|embed)\/([^/]+)/)?.[1] || parsed.pathname}`;
    if (host.endsWith("instagram.com") && (match = /\/(?:reel|p)\/([^/]+)/.exec(parsed.pathname))) return `instagram:${match[1]}`;
    if (host.endsWith("tiktok.com") && (match = /\/video\/(\d+)/.exec(parsed.pathname))) return `tiktok:${match[1]}`;
    return `${host}${parsed.pathname.replace(/\/$/, "")}`;
  }

  function mappingFor(headers, role) {
    const result = {}, used = new Set();
    const fields = DEFINITIONS[role]?.fields || {};
    for (const [field, aliases] of Object.entries(fields)) {
      const candidate = headers.findIndex((header, index) => !used.has(index) && [field, ...aliases].some(alias => key(header) === key(alias)));
      if (candidate >= 0) { result[field] = candidate; used.add(candidate); }
    }
    for (const [field, aliases] of Object.entries(fields)) {
      if (result[field] != null) continue;
      const candidate = headers.findIndex((header, index) => !used.has(index) && aliases.some(alias => key(alias).length >= 4 && key(header).startsWith(key(alias))));
      if (candidate >= 0) { result[field] = candidate; used.add(candidate); }
    }
    return result;
  }
  function scoreRole(sheetName, headers, role) {
    const map = mappingFor(headers, role);
    const name = key(sheetName);
    let score = Object.keys(map).length;
    if (role === "annual") {
      if (/到站|年度投放|paidperformance|annualperformance|adperformance/.test(name)) score += 12;
      if (map.cost != null && map.ad != null && map.atc != null) score += 3;
    } else if (role === "promo") {
      if (/促销表现|促销投放|promoperformance|promotionperformance/.test(name)) score += 15;
      if (map.phase != null || /促销|promo/.test(name)) score += 4;
    } else if (role === "material") {
      if (/pgc|素材台账|素材库|materialledger|assetlibrary|creativelibrary/.test(name)) score += 15;
      if (map.videoUrl != null || map.materialId != null) score += 3;
      if (map.startDate != null) score += 2;
    } else if (role === "calendar") {
      if (/促销日历|promocalendar|eventcalendar/.test(name)) score += 16;
      if (map.eventStart != null && map.eventEnd != null) score += 5;
    }
    for (const required of DEFINITIONS[role].required) if (map[required] == null) score -= 3;
    if (role === "annual" && /促销|promo|pgc|素材/.test(name)) score -= 18;
    if (role === "promo" && /到站|pgc|素材/.test(name)) score -= 15;
    if (role === "material" && /到站|促销表现/.test(name)) score -= 15;
    return { score, mapping: map };
  }
  function prepareSheet(fileName, sheet, id) {
    let best = { score: -Infinity, role: "ignore", headerRow: 0, mapping: {} };
    for (let row = 0; row < Math.min(16, sheet.grid.length); row++) {
      const headers = (sheet.grid[row] || []).map(str);
      for (const role of Object.keys(DEFINITIONS)) {
        const candidate = scoreRole(sheet.name, headers, role);
        if (candidate.score > best.score) best = { ...candidate, role, headerRow: row, mapping: candidate.mapping };
      }
    }
    const role = best.score >= 7 ? best.role : "ignore";
    return { id, fileName, sheetName: sheet.name, grid: sheet.grid, date1904: sheet.date1904 || false,
      role, headerRow: best.headerRow, mapping: role === "ignore" ? {} : best.mapping, confidence: best.score };
  }
  function setSheetRole(source, role) {
    source.role = DEFINITIONS[role] ? role : "ignore";
    source.mapping = source.role === "ignore" ? {} : mappingFor(source.grid[source.headerRow] || [], source.role);
  }
  function setHeaderRow(source, row) {
    source.headerRow = Math.max(0, Math.min(source.grid.length - 1, row));
    source.mapping = source.role === "ignore" ? {} : mappingFor(source.grid[source.headerRow] || [], source.role);
  }
  function parseAliases(text) {
    const maps = { country: new Map(), product: new Map(), creator: new Map(), platform: new Map() };
    const errors = [];
    const fieldNames = { country: "country", 国家: "country", product: "product", 产品: "product", creator: "creator", kol: "creator", 达人: "creator", platform: "platform", 平台: "platform" };
    str(text).split(/\r?\n/).forEach((line, index) => {
      const raw = line.trim();
      if (!raw || raw.startsWith("#")) return;
      const match = /^([^:：]+)[:：]\s*([^=＝]+)\s*[=＝]\s*(.+)$/.exec(raw);
      if (!match || !fieldNames[match[1].trim().toLowerCase()]) { errors.push(`第 ${index + 1} 行无法读取：${raw}`); return; }
      maps[fieldNames[match[1].trim().toLowerCase()]].set(key(match[2]), match[3].trim());
    });
    return { maps, errors };
  }
  function canonical(value, field, aliases) {
    const original = str(value);
    return aliases.maps[field]?.get(key(original)) || original;
  }
  function get(row, mapping, field) { return mapping[field] == null ? "" : row[mapping[field]] ?? ""; }
  function metricValues(row, mapping, quality, sourceId, rowNumber) {
    const output = { present: {} };
    for (const name of METRICS) {
      const raw = get(row, mapping, name);
      const numeric = parseNumber(raw);
      output[name] = numeric ?? 0;
      output.present[name] = mapping[name] != null && str(raw) !== "" && numeric != null;
      if (str(raw) !== "" && numeric == null) quality.invalidMetric.push(`${sourceId} 第 ${rowNumber} 行 ${name}: ${str(raw).slice(0, 30)}`);
    }
    return output;
  }
  function sourceRows(source) {
    const headers = source.grid[source.headerRow] || [];
    const rows = [];
    for (let index = source.headerRow + 1; index < Math.min(source.grid.length, source.headerRow + 1 + 120000); index++) {
      const row = source.grid[index] || [];
      if (!row.some(value => str(value))) continue;
      const summaryLabels = new Set(["合计", "总计", "汇总", "subtotal", "total", "grandtotal"]);
      if (row.slice(0, 4).some(value => summaryLabels.has(key(value)))) continue;
      if (key(row[0]) === key(headers[0]) && row.filter((value, i) => key(value) === key(headers[i])).length >= 3) continue;
      rows.push({ row, rowNumber: index + 1 });
    }
    return rows;
  }
  function normalizeAd(source, entry, role, aliases, quality) {
    const map = source.mapping, row = entry.row, id = `${source.fileName} / ${source.sheetName}`;
    const yearRaw = get(row, map, "year");
    const year = parseYear(yearRaw, source.sheetName) || parseYear(get(row, map, "time"));
    const phase = role === "promo" ? parsePhase(get(row, map, "phase")) || parsePhase(yearRaw) || parsePhase(source.sheetName) : "";
    const costRaw = get(row, map, "cost"), cost = parseNumber(costRaw);
    const country = canonical(get(row, map, "country"), "country", aliases).toUpperCase();
    const product = canonical(get(row, map, "product"), "product", aliases);
    const ad = str(get(row, map, "ad"));
    if (!country || !product || !ad || cost == null || !year || (role === "promo" && !phase)) {
      quality.skipped.push(`${id} 第 ${entry.rowNumber} 行：缺少国家、产品、广告名、Cost、年度${role === "promo" ? "或促销阶段" : ""}`);
      return null;
    }
    const currency = str(get(row, map, "currency")).toUpperCase();
    if (currency && !["USD", "US$", "$"].includes(currency)) {
      quality.nonUSD.push(`${id} 第 ${entry.rowNumber} 行：${currency}`);
      return null;
    }
    const metrics = metricValues(row, map, quality, id, entry.rowNumber);
    const time = str(get(row, map, "time"));
    const window = parseWindow(time, year, source.date1904);
    const explicitStart = parseDate(get(row, map, "eventStart"), year, source.date1904);
    const explicitEnd = parseDate(get(row, map, "eventEnd"), year, source.date1904);
    const creator = canonical(get(row, map, "creator"), "creator", aliases);
    const videoUrl = safeVideoUrl(get(row, map, "videoUrl"));
    return { id: `${source.id}:${entry.rowNumber}`, sourceId: source.id, sourceName: id, sourceRow: entry.rowNumber,
      type: role, year, phase, eventCode: phase ? `${year}${phase}` : "",
      month: parseMonth(get(row, map, "month"), time || window?.start), time,
      periodStart: explicitStart || window?.start || "", periodEnd: explicitEnd || window?.end || "",
      phrase: str(get(row, map, "phrase")) || "未填写",
      country, category: str(get(row, map, "category")) || "未分类", series: str(get(row, map, "series")) || "未填写",
      product, platform: canonical(get(row, map, "platform"), "platform", aliases) || "未填写",
      objective: str(get(row, map, "objective")) || "未填写", creative: str(get(row, map, "creative")) || "未填写",
      creator, creatorKey: personKey(creator), ad, materialIdRaw: str(get(row, map, "materialId")), videoUrl,
      materialIds: [], materialStatus: "unmatched", matchMethod: "", ...metrics };
  }
  function normalizeMaterial(source, entry, aliases) {
    const map = source.mapping, row = entry.row;
    const ad = str(get(row, map, "ad"));
    const videoUrl = safeVideoUrl(get(row, map, "videoUrl"));
    const rawId = str(get(row, map, "materialId"));
    if (!ad && !videoUrl && !rawId) return null;
    const identity = rawId ? `id:${key(rawId)}` : videoUrl ? `video:${videoIdentity(videoUrl)}` : "";
    const year = parseYear(get(row, map, "year"), source.sheetName) || parseYear(get(row, map, "startDate"));
    const creator = canonical(get(row, map, "creator"), "creator", aliases);
    return { id: identity || `row:${source.id}:${entry.rowNumber}`, countable: Boolean(identity), rawId,
      sourceId: source.id, sourceName: `${source.fileName} / ${source.sheetName}`, sourceRow: entry.rowNumber,
      year, country: canonical(get(row, map, "country"), "country", aliases).toUpperCase(),
      category: str(get(row, map, "category")), product: canonical(get(row, map, "product"), "product", aliases),
      platform: canonical(get(row, map, "platform"), "platform", aliases), creative: str(get(row, map, "creative")),
      creator, creatorKey: personKey(creator), ad, videoUrl,
      startDate: parseDate(get(row, map, "startDate"), year, source.date1904) };
  }
  function normalizeCalendar(source, entry) {
    const map = source.mapping, row = entry.row;
    const year = parseYear(get(row, map, "year")), phase = parsePhase(get(row, map, "phase"));
    const start = parseDate(get(row, map, "eventStart"), year, source.date1904);
    const end = parseDate(get(row, map, "eventEnd"), year, source.date1904);
    return year && phase && start && end && end >= start ? { year, phase, eventCode: `${year}${phase}`, start, end } : null;
  }
  function materialIndex(materials) {
    const index = { id: new Map(), url: new Map(), exact: new Map(), crossPlatform: new Map(), unnamed: new Map() };
    function add(map, keyValue, material) {
      if (!keyValue) return;
      if (!map.has(keyValue)) map.set(keyValue, []);
      map.get(keyValue).push(material);
    }
    for (const material of materials) {
      add(index.id, key(material.rawId), material);
      add(index.url, material.videoUrl ? videoIdentity(material.videoUrl) : "", material);
      const base = [key(material.country), key(material.creator), key(material.product), key(material.ad)];
      add(index.exact, JSON.stringify([...base, key(material.platform)]), material);
      add(index.crossPlatform, JSON.stringify(base), material);
      if (!material.creator) add(index.unnamed, JSON.stringify([key(material.country), key(material.product), key(material.ad)]), material);
    }
    return index;
  }
  function attachMaterial(record, index) {
    const base = [key(record.country), key(record.creator), key(record.product), key(record.ad)];
    const tiers = [
      ["素材 ID", record.materialIdRaw ? index.id.get(key(record.materialIdRaw)) : null],
      ["视频链接", record.videoUrl ? index.url.get(videoIdentity(record.videoUrl)) : null],
      ["完整字段", index.exact.get(JSON.stringify([...base, key(record.platform)]))],
      ["跨平台同一广告", index.crossPlatform.get(JSON.stringify(base))],
      ["台账无达人名", index.unnamed.get(JSON.stringify([key(record.country), key(record.product), key(record.ad)]))],
    ];
    for (const [method, source] of tiers) {
      const matches = (source || []).filter(material =>
        (!material.year || material.year <= record.year) &&
        (!material.startDate || !record.periodEnd || material.startDate <= record.periodEnd) &&
        (method !== "台账无达人名" || !material.creator)
      );
      if (!matches.length) continue;
      const ids = uniq(matches.filter(material => material.countable).map(material => material.id));
      if (!ids.length) { record.materialStatus = "unverifiable"; record.matchMethod = method; return; }
      record.materialIds = ids;
      record.materialStatus = "matched";
      record.matchMethod = method;
      return;
    }
  }
  function inferEventWindows(promo, calendar) {
    const windows = new Map();
    for (const row of promo) {
      if (!row.periodStart || !row.periodEnd) continue;
      const item = windows.get(row.eventCode) || { start: row.periodStart, end: row.periodEnd, source: "促销表现 Time" };
      item.start = row.periodStart < item.start ? row.periodStart : item.start;
      item.end = row.periodEnd > item.end ? row.periodEnd : item.end;
      windows.set(row.eventCode, item);
    }
    for (const row of calendar) windows.set(row.eventCode, { start: row.start, end: row.end, source: "促销日历" });
    return windows;
  }
  function classifyPromo(record, materialMap, window) {
    if (!record.materialIds.length || !window) return "unknown";
    const labels = record.materialIds.map(id => {
      const items = materialMap.get(id) || [];
      const dates = items.map(item => item.startDate).filter(Boolean).sort();
      if (!dates.length) return "unknown";
      return dates[0] >= window.start && dates[0] <= window.end ? "promo" : dates[0] < window.start ? "nonpromo" : "unknown";
    });
    return uniq(labels).length === 1 ? labels[0] : labels.includes("promo") && labels.includes("nonpromo") ? "mixed" : "unknown";
  }
  function normalizeSources(sources, aliasText = "") {
    const aliases = parseAliases(aliasText);
    const quality = { sheets: [], skipped: [], nonUSD: [], invalidMetric: [], aliasErrors: aliases.errors,
      annualRows: 0, promoRows: 0, materialRows: 0, calendarRows: 0, unmatchedAnnual: 0, unmatchedPromo: 0,
      unverifiableAnnual: 0, promoTypeUnknown: 0, missingMetricColumns: [] };
    const annual = [], promo = [], materials = [], calendar = [];
    for (const source of sources) {
      const role = source.role;
      const entries = role === "ignore" ? [] : sourceRows(source);
      const item = { id: source.id, fileName: source.fileName, sheetName: source.sheetName, role,
        sourceRows: entries.length, accepted: 0, missing: [], truncated: source.grid.length > 120000 };
      if (DEFINITIONS[role]) {
        item.missing = DEFINITIONS[role].required.filter(field => source.mapping[field] == null);
        if (role === "annual" || role === "promo") for (const field of METRICS) {
          if (source.mapping[field] == null) quality.missingMetricColumns.push(`${source.fileName} / ${source.sheetName}: ${field}`);
        }
      }
      if (role !== "ignore" && !item.missing.length) for (const entry of entries) {
        let normalized;
        if (role === "annual" || role === "promo") normalized = normalizeAd(source, entry, role, aliases, quality);
        else if (role === "material") normalized = normalizeMaterial(source, entry, aliases);
        else if (role === "calendar") normalized = normalizeCalendar(source, entry);
        if (!normalized) continue;
        ({ annual, promo, material: materials, calendar }[role]).push(normalized);
        item.accepted++;
      }
      quality.sheets.push(item);
    }
    quality.annualRows = annual.length; quality.promoRows = promo.length;
    quality.materialRows = materials.length; quality.calendarRows = calendar.length;
    const index = materialIndex(materials);
    const materialMap = new Map();
    for (const material of materials) {
      if (!materialMap.has(material.id)) materialMap.set(material.id, []);
      materialMap.get(material.id).push(material);
    }
    for (const row of [...annual, ...promo]) {
      attachMaterial(row, index);
      // A source row can identify its video without a separate material ledger.
      if (row.materialStatus !== "matched" && (row.materialIdRaw || row.videoUrl)) {
        row.materialIds = [row.materialIdRaw ? `id:${key(row.materialIdRaw)}` : `video:${videoIdentity(row.videoUrl)}`];
        row.materialStatus = "matched";
        row.matchMethod = "投放明细素材标识";
      }
      if (row.videoUrl) for (const id of row.materialIds) {
        if (!materialMap.has(id)) materialMap.set(id, []);
        if (!materialMap.get(id).some(item => item.videoUrl === row.videoUrl)) {
          materialMap.get(id).push({ id, videoUrl: row.videoUrl, startDate: "" });
        }
      }
    }
    const eventWindows = inferEventWindows(promo, calendar);
    for (const row of promo) {
      const window = eventWindows.get(row.eventCode);
      row.eventStart = window?.start || ""; row.eventEnd = window?.end || "";
      row.promoType = classifyPromo(row, materialMap, window);
      if (row.promoType === "unknown") quality.promoTypeUnknown++;
    }
    quality.unmatchedAnnual = annual.filter(row => row.materialStatus === "unmatched").length;
    quality.unmatchedPromo = promo.filter(row => row.materialStatus === "unmatched").length;
    quality.unverifiableAnnual = annual.filter(row => row.materialStatus === "unverifiable").length;
    return { annual, promo, materials, materialMap, eventWindows, quality };
  }

  function summarize(rows) {
    const output = { cost: 0, impr: 0, clicks: 0, atc: 0, pur: 0, revenue: 0,
      present: {}, creators: new Set(), materials: new Set(), unmatchedRows: 0, sourceRows: rows.length };
    for (const field of METRICS) output.present[field] = 0;
    for (const row of rows) {
      for (const field of METRICS) {
        output[field] += Number(row[field]) || 0;
        if (row.present?.[field]) output.present[field]++;
      }
      if (row.creatorKey) output.creators.add(row.creatorKey);
      if (row.materialStatus === "matched") row.materialIds.forEach(id => output.materials.add(id));
      else output.unmatchedRows++;
    }
    output.cpc = output.present.cost && output.present.clicks ? div(output.cost, output.clicks) : null;
    output.ctr = output.present.clicks && output.present.impr ? div(output.clicks, output.impr) : null;
    output.cpa = output.present.cost && output.present.atc ? div(output.cost, output.atc) : null;
    output.roas = output.present.revenue && output.present.cost ? div(output.revenue, output.cost) : null;
    return output;
  }
  function creatorsFor(rows) {
    const map = new Map();
    for (const row of rows) {
      if (!row.creatorKey) continue;
      if (!map.has(row.creatorKey)) map.set(row.creatorKey, { key: row.creatorKey, name: row.creator, rows: [] });
      map.get(row.creatorKey).rows.push(row);
    }
    const result = [...map.values()].map(person => ({ ...person, ...summarize(person.rows) }));
    const eligible = result.filter(person => person.atc > 0 && person.cpa != null)
      .sort((a, b) => a.cpa - b.cpa || b.atc - a.atc || a.name.localeCompare(b.name, "zh-CN"));
    const quarter = eligible.length >= 4 ? Math.max(1, Math.round(eligible.length * .25)) : 0;
    eligible.forEach((person, index) => { person.zone = !quarter ? "small" : index < quarter ? "recommended" : index >= eligible.length - quarter ? "notrecommended" : "optional"; });
    result.forEach(person => { if (!person.zone) person.zone = "zero"; });
    return result;
  }
  function comparisonGroups(rows) {
    const groups = new Map();
    for (const row of rows) {
      const id = JSON.stringify(GROUP_DIMS.map(dim => row[dim] ?? ""));
      if (!groups.has(id)) groups.set(id, { id, label: GROUP_DIMS.map(dim => row[dim] || "—").join(" / "), rows: [], cost: 0 });
      groups.get(id).rows.push(row);
      groups.get(id).cost += row.cost;
    }
    return [...groups.values()].sort((a, b) => b.cost - a.cost);
  }
  function filterRows(rows, filters) {
    return rows.filter(row => Object.entries(filters || {}).every(([field, selected]) => !selected?.size || selected.has(String(row[field] ?? ""))));
  }
  function videoLinks(ids, materialMap) {
    return uniq(ids.flatMap(id => (materialMap.get(id) || []).map(material => material.videoUrl).filter(Boolean)));
  }
  const api = { DEFINITIONS, METRICS, FILTERS, DIM_LABELS, GROUP_DIMS, str, key, personKey, parseNumber,
    parseDate, parseWindow, parseYear, parsePhase, safeVideoUrl, videoIdentity, mappingFor, prepareSheet,
    setSheetRole, setHeaderRow, parseAliases, normalizeSources, summarize, creatorsFor, comparisonGroups,
    filterRows, videoLinks, div };
  root.KolModel = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
