(function () {
  "use strict";
  const M = window.KolModel, P = window.KolParser;
  const PAGE_SIZE = 15;
  const $ = id => document.getElementById(id);
  const esc = value => String(value ?? "").replace(/[&<>"']/g, char => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" })[char]);
  const num = value => value == null ? "—" : new Intl.NumberFormat("zh-CN", { maximumFractionDigits: 0 }).format(value);
  const money = value => value == null ? "—" : new Intl.NumberFormat("en-US", { style:"currency", currency:"USD", maximumFractionDigits:2 }).format(value);
  const percent = value => value == null ? "—" : (value * 100).toFixed(2) + "%";
  const ratio = value => value == null ? "—" : value.toFixed(2);
  const state = {
    sources: [], data: M.normalizeSources([]), aliasText: "", demo: false, page: "import", scroll: {},
    filters: { overview:{}, profile:{}, promo:{} }, groupId: "", topSide: "good", zone: "all",
    creatorSearch: "", materialSearch: "", profileCreator: "", profileDimension: "material",
    promoType: "all", promoSearch: "", compareMode: "samePhase", comparePair: "", compareA: "", compareB: "",
    pages: {}, sorts: {}, detailTargets: new Map(), drawer: null, drawerPages: {annual:1,promo:1},
  };
  const KPI = {
    overview: [["creators","投放达人数"],["cost","Cost 总消耗"],["cpc","CPC"],["ctr","CTR"],["atc","加购数"],["pur","购买数"],["revenue","Revenue"],["cpa","加购成本"],["roas","ROAS"]],
    profile: [["collabs","合作次数"],["cost","Cost 总消耗"],["atc","加购数"],["cpa","加购成本"],["pur","购买数"],["revenue","Revenue"],["roas","ROAS"]],
    promo: [["creators","合作达人数"],["materials","在投素材数"],["cost","Cost 总消耗"],["cpc","CPC"],["ctr","CTR"],["atc","加购数"],["pur","购买数"],["revenue","Revenue"],["cpa","加购成本"],["roas","ROAS"]],
  };
  const ZONE_LABEL = { recommended:"推荐", optional:"可选", notrecommended:"不推荐", zero:"零加购", small:"人数不足" };
  const PROMO_LABEL = { promo:"促销素材", nonpromo:"非促销素材", mixed:"两类素材", unknown:"暂无" };
  const FIELD_LABEL = {year:"年度",month:"月份",time:"统计时段",phrase:"Phrase",phase:"促销阶段",eventStart:"促销开始日期",eventEnd:"促销结束日期",country:"国家",category:"品类",series:"产品系列",product:"产品",platform:"平台",objective:"投放目标",creative:"素材类型",creator:"达人",ad:"广告／素材名",materialId:"素材 ID",videoUrl:"视频链接",startDate:"素材开始投放日期",cost:"Cost 消耗",impr:"Impr. 展示",clicks:"Clicks 点击",atc:"ATC 加购",pur:"Pur 购买",revenue:"Revenue 收入",currency:"币种"};

  function notify(message, error = false) {
    const box = $("notice"); box.hidden = false; box.textContent = message;
    box.classList.toggle("error", error);
    clearTimeout(notify.timer); notify.timer = setTimeout(() => { box.hidden = true; }, 6500);
  }
  function pageRows(page) { return page === "promo" ? state.data.promo : state.data.annual; }
  function selectedRows(page, excluded = []) {
    const filters = Object.fromEntries(Object.entries(state.filters[page] || {}).filter(([field]) => !excluded.includes(field)));
    return M.filterRows(pageRows(page), filters);
  }
  function formatMetric(summary, name) {
    if (name === "creators") return num(summary.creators.size);
    if (name === "materials") return summary.unmatchedRows ? `≥ ${num(summary.materials.size)}` : num(summary.materials.size);
    if (name === "collabs") return summary.unmatchedRows ? `≥ ${num(summary.materials.size)}` : num(summary.materials.size);
    if (["cost","revenue","impr","clicks","atc","pur"].includes(name) && !summary.present[name]) return "—";
    if (["cost","revenue","cpc","cpa"].includes(name)) return money(summary[name]);
    if (name === "ctr") return percent(summary.ctr);
    if (name === "roas") return ratio(summary.roas);
    return num(summary[name]);
  }
  function cards(rows, names) {
    const summary = M.summarize(rows);
    return `<div class="kpi-grid">${names.map(([field,label]) => {
      const note = (field === "collabs" || field === "materials") && summary.unmatchedRows ? "有未关联素材，显示已确认下限" : "";
      return `<div class="kpi-card"><div class="kpi-label">${esc(label)}</div><div class="kpi-value">${esc(formatMetric(summary, field))}</div>${note ? `<div class="kpi-note">${esc(note)}</div>` : ""}</div>`;
    }).join("")}</div>`;
  }
  function sourceStatus() {
    const q = state.data.quality;
    $("dataBadge").textContent = state.sources.length ? `${state.demo ? "虚构示例 · " : ""}${num(q.annualRows)} 条年度投放 · ${num(q.promoRows)} 条促销` : "尚未导入数据";
    $("dataBadge").classList.toggle("ready", !!state.sources.length);
  }
  function resetAfterImport() {
    state.filters = { overview:{}, profile:{}, promo:{} };
    state.groupId = ""; state.pages = {}; state.sorts = {}; state.comparePair = "";
    const creators = M.creatorsFor(state.data.annual);
    if (!creators.some(person => person.key === state.profileCreator)) state.profileCreator = creators[0]?.key || "";
    for (const page of ["overview","profile","promo"]) { $(page + "Filters").innerHTML = ""; }
  }
  function rebuild(reset = false) {
    state.data = M.normalizeSources(state.sources, state.aliasText);
    if (reset) resetAfterImport();
    sourceStatus(); renderImport(); renderQuality(); renderPage(state.page);
  }
  function addParsed(parsed) {
    state.sources = state.sources.filter(source => source.fileName !== parsed.fileName);
    parsed.sheets.forEach((sheet, index) => {
      const id = `${parsed.fileName}:${index}:${Date.now()}`;
      state.sources.push(M.prepareSheet(parsed.fileName, sheet, id));
    });
  }
  async function importFiles(files) {
    if (!files.length) return;
    notify(`正在读取 ${files.length} 个文件…`);
    let loaded = 0;
    for (const file of files) {
      try { addParsed(await P.parseFile(file)); loaded++; }
      catch (error) { notify(`${file.name}：${error.message}`, true); }
    }
    state.demo = false; rebuild(true);
    if (loaded) notify(`已读取 ${loaded} 个文件。请核对工作表类型及字段；分析结果已更新。`);
  }
  function sourceHeaders(source) { return (source.grid[source.headerRow] || []).map((value, index) => String(value ?? "").trim() || `列 ${index + 1}`); }
  function renderImport() {
    const expanded = new Set([...document.querySelectorAll("#sourceList .sheet-card")]
      .filter(card => card.querySelector("details[open]"))
      .map(card => card.dataset.sourceId));
    $("clearAll").hidden = !state.sources.length;
    $("aliasInput").value = state.aliasText;
    if (!state.sources.length) { $("sourceList").className = "empty-state"; $("sourceList").textContent = "还没有导入文件。也可以先用下方虚构示例体验。"; return; }
    $("sourceList").className = "sheet-list";
    $("sourceList").innerHTML = state.sources.map(source => {
      const report = state.data.quality.sheets.find(item => item.id === source.id);
      const headers = sourceHeaders(source);
      const options = [["ignore","不使用"], ...Object.entries(M.DEFINITIONS).map(([id,definition]) => [id,definition.label])];
      const missing = report?.missing || [];
      const fields = M.DEFINITIONS[source.role]?.fields || {};
      return `<article class="sheet-card ${missing.length ? "invalid" : ""}" data-source-id="${esc(source.id)}">
        <div class="sheet-top"><div><div class="sheet-title">${esc(source.sheetName)} <span class="pill ${source.role === "ignore" ? "" : missing.length ? "warn" : "good"}">${esc(M.DEFINITIONS[source.role]?.label || "未使用")}</span></div>
          <div class="sheet-meta">${esc(source.fileName)} · ${num(report?.sourceRows || 0)} 行可读 · ${num(report?.accepted || 0)} 行纳入${source.grid.length > P.MAX_ROWS ? " · 已达到行数上限" : ""}</div></div>
          <div class="sheet-controls"><select aria-label="工作表类型" data-source-role="${esc(source.id)}">${options.map(([id,label]) => `<option value="${id}" ${id === source.role ? "selected" : ""}>${esc(label)}</option>`).join("")}</select>
          <button type="button" class="button text small" data-remove-source="${esc(source.id)}">移除</button></div></div>
        ${missing.length ? `<p class="warning-note">缺少字段：${missing.map(field=>esc(FIELD_LABEL[field]||field)).join("、")}。请展开字段对应检查。</p>` : ""}
        ${source.role !== "ignore" ? `<details><summary>核对字段对应 ${Object.keys(source.mapping).length} 项 · 表头第 ${source.headerRow + 1} 行</summary>
          <div class="mapping-toolbar"><label>表头位于第 <select data-header-row="${esc(source.id)}">${Array.from({length:Math.min(16,source.grid.length)},(_,i) => `<option value="${i}" ${i === source.headerRow ? "selected" : ""}>${i+1}</option>`).join("")}</select> 行</label><span>必需字段标有 *</span></div>
          <div class="mapping-grid">${Object.keys(fields).map(field => `<label>${esc(FIELD_LABEL[field]||field)}${M.DEFINITIONS[source.role].required.includes(field) ? " *" : ""}<select data-map-source="${esc(source.id)}" data-map-field="${field}"><option value="">不对应</option>${headers.map((header,index) => `<option value="${index}" ${source.mapping[field] === index ? "selected" : ""}>${esc(header)}</option>`).join("")}</select></label>`).join("")}</div>
          </details>` : ""}</article>`;
    }).join("");
    $("sourceList").querySelectorAll(".sheet-card").forEach(card => { if (expanded.has(card.dataset.sourceId)) card.querySelector("details")?.setAttribute("open", ""); });
  }

  function filterOptions(page, field) {
    const unique = new Set(pageRows(page).map(row => String(row[field] ?? "")).filter(Boolean));
    return [...unique].sort((a,b) => field === "year" || field === "month" ? Number(a)-Number(b) : a.localeCompare(b,"zh-CN"));
  }
  function filterSummary(page, field) {
    const selection = state.filters[page][field];
    return selection?.size ? `已选 ${selection.size}` : "全部";
  }
  function renderFilters(page) {
    const target = $(page + "Filters");
    if (target.innerHTML) return;
    target.innerHTML = `<section class="panel filters-panel"><div class="filter-heading"><strong>筛选分析范围</strong><button type="button" class="button small secondary" data-reset-filters="${page}">重置全部</button></div>
      <div class="filter-grid">${M.FILTERS[page].map(field => {
        const choices = filterOptions(page, field), selected = state.filters[page][field];
        return `<details class="filter-dropdown"><summary><span>${esc(M.DIM_LABELS[field])}</span><b data-filter-badge="${page}:${field}">${filterSummary(page,field)}</b></summary>
          <div class="filter-menu"><div class="filter-menu-actions"><button type="button" data-filter-action="all" data-filter-page="${page}" data-filter-field="${field}">全选</button><button type="button" data-filter-action="clear" data-filter-page="${page}" data-filter-field="${field}">清空</button></div>
            <input type="search" class="filter-search" placeholder="搜索选项" data-filter-search><div class="filter-options">${choices.length ? choices.map(value => `<label><input type="checkbox" data-filter-page="${page}" data-filter-field="${field}" value="${esc(value)}" ${selected?.has(value) ? "checked" : ""}><span>${esc(value)}</span></label>`).join("") : `<div class="table-empty">暂无选项</div>`}</div></div></details>`;
      }).join("")}</div></section>`;
  }
  function renderScope(page) {
    const selected = Object.entries(state.filters[page]).filter(([,set]) => set?.size);
    $(page + "Scope").innerHTML = `<strong>当前范围</strong>${selected.length ? selected.map(([field,set]) => `<span>${esc(M.DIM_LABELS[field])}：${esc([...set].slice(0,3).join("、"))}${set.size>3 ? ` 等 ${set.size} 项` : ""}</span>`).join("") : `<span>全部数据</span>`}`;
  }
  function refreshFilterBadges(page) {
    for (const field of M.FILTERS[page]) {
      const badge = document.querySelector(`[data-filter-badge="${page}:${field}"]`);
      if (badge) badge.textContent = filterSummary(page,field);
    }
    renderScope(page); renderPageContent(page);
  }

  function sortValue(value) { return value == null ? null : typeof value === "string" ? value.toLowerCase() : value; }
  function table(id, sourceRows, columns, empty = "当前范围没有数据。", defaultSort = null, size = PAGE_SIZE) {
    const sort = state.sorts[id] || defaultSort || { key: columns[0]?.key, dir:"asc" };
    state.sorts[id] = sort;
    const sorted = [...sourceRows];
    const column = columns.find(item => item.key === sort.key);
    if (column) sorted.sort((a,b) => {
      const av = sortValue(column.value(a)), bv = sortValue(column.value(b));
      if (av == null && bv != null) return 1; if (bv == null && av != null) return -1;
      const compare = typeof av === "string" ? String(av).localeCompare(String(bv),"zh-CN") : (av ?? 0) - (bv ?? 0);
      return (sort.dir === "asc" ? compare : -compare) || 0;
    });
    const count = Math.max(1,Math.ceil(sorted.length/size));
    const page = state.pages[id] = Math.max(1,Math.min(state.pages[id] || 1,count));
    const rows = sorted.slice((page-1)*size,page*size);
    return `<div class="table-wrap"><table><thead><tr>${columns.map(item => `<th class="${item.numeric ? "num" : ""}"><button type="button" class="sort-btn" data-sort-table="${esc(id)}" data-sort-key="${esc(item.key)}">${esc(item.label)} ${sort.key === item.key ? sort.dir === "asc" ? "↑" : "↓" : "↕"}</button></th>`).join("")}</tr></thead>
      <tbody>${rows.length ? rows.map(row => `<tr>${columns.map(item => `<td class="${item.numeric ? "num" : ""} ${item.wide ? "wide" : ""}">${item.cell(row)}</td>`).join("")}</tr>`).join("") : `<tr><td colspan="${columns.length}" class="table-empty">${esc(empty)}</td></tr>`}</tbody></table></div>
      ${sorted.length > size ? `<div class="pagination"><button type="button" data-page-table="${esc(id)}" data-page-direction="-1" ${page<=1?"disabled":""}>← 上一页</button><span>${num(sorted.length)} 条 · 第 ${page} / ${count} 页</span><button type="button" data-page-table="${esc(id)}" data-page-direction="1" ${page>=count?"disabled":""}>下一页 →</button><label>第 <input type="number" min="1" max="${count}" value="${page}" data-page-jump="${esc(id)}" aria-label="跳转页码"> 页</label></div>` : ""}`;
  }
  function zoneTag(zone) { return `<span class="tag ${zone}">${esc(ZONE_LABEL[zone] || "—")}</span>`; }
  function promoTag(type) { return `<span class="tag ${type}">${esc(PROMO_LABEL[type] || "暂无")}</span>`; }
  function registerDetail(target, prefix) {
    const id = `${prefix}:${state.detailTargets.size}`; state.detailTargets.set(id,target); return id;
  }
  function videoButton(ids) {
    const links = M.videoLinks(ids, state.data.materialMap);
    if (!links.length) return `<span class="muted">暂无</span>`;
    if (links.length === 1) return `<a class="button small secondary" target="_blank" rel="noopener noreferrer" href="${esc(links[0])}">播放视频 ↗</a>`;
    return `<span class="pill good">${links.length} 条视频</span>`;
  }
  function materialGroupKey(row) { return JSON.stringify([row.creatorKey, M.key(row.ad), M.key(row.country), M.key(row.product)]); }
  function groupMaterialRows(rows, prefix, byEvent = false) {
    const map = new Map();
    for (const row of rows) {
      const key = (byEvent ? row.eventCode + ":" : "") + materialGroupKey(row);
      if (!map.has(key)) map.set(key,{key,creator:row.creator || "混剪",ad:row.ad,country:row.country,product:row.product,
        eventCode:row.eventCode,rows:[],periods:new Set(),materialIds:new Set(),promoTypes:new Set()});
      const item = map.get(key); item.rows.push(row); item.periods.add(row.time || row.periodStart || "—");
      row.materialIds.forEach(id => item.materialIds.add(id)); if (row.promoType) item.promoTypes.add(row.promoType);
    }
    return [...map.values()].map(group => {
      group.summary = M.summarize(group.rows);
      group.detailId = registerDetail({ label:group.ad, subtitle:`${group.creator} · ${group.country} · ${group.product}`, rows:group.rows, materialIds:[...group.materialIds] },prefix);
      group.promoType = group.promoTypes.size === 1 ? [...group.promoTypes][0] : group.promoTypes.has("promo") && group.promoTypes.has("nonpromo") ? "mixed" : "unknown";
      return group;
    });
  }
  function creatorButton(person) { return `<button type="button" class="link-button" data-open-creator="${esc(person.key)}">${esc(person.name)}</button>`; }
  function openMaterialButton(group,label="查看表现") { return `<button type="button" class="link-button" data-open-detail="${esc(group.detailId)}">${esc(label)} →</button>`; }
  function timeLabel(group) { const values = [...group.periods].filter(Boolean); return values.length === 1 ? values[0] : values.length ? `${values[0]} 等 ${values.length} 段` : "—"; }

  function renderOverview() {
    const rows = selectedRows("overview");
    renderScope("overview");
    $("overviewSummary").innerHTML = cards(rows,KPI.overview);
    state.detailTargets.clear();
    const groups = M.comparisonGroups(rows);
    if (!groups.some(group => group.id === state.groupId)) state.groupId = groups[0]?.id || "";
    const group = groups.find(item => item.id === state.groupId);
    const people = M.creatorsFor(group?.rows || []);
    state.overviewPeople = people;
    renderRanking(groups, group, people);
    renderCreators(people);
    renderOverviewMaterials(rows);
  }
  function renderRanking(groups, group, people) {
    const eligible = people.filter(person => person.cpa != null).sort((a,b) => state.topSide === "good" ? a.cpa-b.cpa : b.cpa-a.cpa);
    const limit = Math.min(12,Math.max(3,Math.ceil(eligible.length*.1)));
    const ranked = eligible.slice(0,limit).map((person,index) => ({...person, rank:index+1}));
    const columns = [
      {key:"rank",label:"名次",value:item=>item.rank,cell:item=>num(item.rank)},
      {key:"name",label:"达人",value:item=>item.name,cell:creatorButton},
      {key:"cpa",label:"加购成本",numeric:true,value:item=>item.cpa,cell:item=>`<strong class="rank-highlight">${money(item.cpa)}</strong>`},
      {key:"atc",label:"加购数",numeric:true,value:item=>item.atc,cell:item=>num(item.atc)},
      {key:"cost",label:"Cost",numeric:true,value:item=>item.cost,cell:item=>money(item.cost)},
      {key:"pur",label:"购买数",numeric:true,value:item=>item.pur,cell:item=>formatMetric(item,"pur")},
      {key:"roas",label:"ROAS",numeric:true,value:item=>item.roas,cell:item=>ratio(item.roas)},
    ];
    const zero = people.filter(person => person.atc <= 0 && person.cost > 0).sort((a,b)=>b.cost-a.cost);
    $("overviewRanking").innerHTML = `<section class="panel"><div class="panel-head"><div><h2>达人加购成本榜</h2><p>先选相同投放条件，再按加购成本看高低；ROAS 辅助判断购买结果。</p></div>
      <div class="controls"><label class="mini-controls">对比组 <select id="groupSelect">${groups.map(item=>`<option value="${esc(item.id)}" ${item.id===state.groupId?"selected":""}>${esc(item.label)}</option>`).join("")}</select></label>
        <div class="segmented"><button type="button" data-top-side="good" class="${state.topSide==="good"?"active":""}">成本最低</button><button type="button" data-top-side="bad" class="${state.topSide==="bad"?"active":""}">成本最高</button></div></div></div>
      ${groups.length>1 ? `<div class="warning-note">上方指标汇总全部筛选结果；这里默认显示消耗最高的一组。切换对比组，可避免不同国家、产品和投放条件直接混排。</div>` : ""}
      ${table("ranking",ranked,columns,"当前组没有可计算加购成本的达人。",{key:"rank",dir:"asc"},12)}
      ${state.topSide==="bad"&&zero.length ? `<div class="subsection"><h3>有消耗但零加购</h3><p class="summary-line">这些达人无法计算加购成本，单独展示。</p>${zero.map(person=>`<span class="pill bad">${esc(person.name)} · ${money(person.cost)}</span>`).join(" ")}</div>`:""}
      <p class="helper">榜单人数随样本量调整，最多 12 位。若当前组少于 4 位达人，仍可看名次，但不做前后 25% 分区。</p></section>`;
  }
  function renderCreators(people) {
    const query = state.creatorSearch.trim().toLowerCase();
    const shown = people.filter(person => (state.zone==="all"||person.zone===state.zone) && person.name.toLowerCase().includes(query));
    const columns = [
      {key:"name",label:"达人",value:p=>p.name,cell:creatorButton},
      {key:"zone",label:"分区",value:p=>({recommended:1,optional:2,notrecommended:3,zero:4,small:5})[p.zone],cell:p=>zoneTag(p.zone)},
      {key:"cpa",label:"加购成本",numeric:true,value:p=>p.cpa,cell:p=>money(p.cpa)},
      {key:"atc",label:"加购数",numeric:true,value:p=>p.atc,cell:p=>num(p.atc)},
      {key:"cost",label:"Cost",numeric:true,value:p=>p.cost,cell:p=>money(p.cost)},
      {key:"pur",label:"购买数",numeric:true,value:p=>p.pur,cell:p=>formatMetric(p,"pur")},
      {key:"roas",label:"ROAS",numeric:true,value:p=>p.roas,cell:p=>ratio(p.roas)},
      {key:"collabs",label:"合作次数",numeric:true,value:p=>p.materials.size,cell:p=>p.unmatchedRows?`≥ ${num(p.materials.size)}`:num(p.materials.size)},
    ];
    $("overviewCreators").innerHTML = `<section class="panel"><div class="panel-head"><div><h2>达人总库</h2><p>在所选对比组内按加购成本排序；前 25% 推荐，中间可选，后 25% 不推荐。</p></div><div class="controls mini-controls">
      <input class="search-field" type="search" id="creatorSearch" placeholder="搜索达人" value="${esc(state.creatorSearch)}"><select id="zoneSelect"><option value="all">全部分区</option>${Object.entries(ZONE_LABEL).map(([id,label])=>`<option value="${id}" ${state.zone===id?"selected":""}>${esc(label)}</option>`).join("")}</select></div></div>
      ${table("creators",shown,columns,"当前条件下没有达人。",{key:"cpa",dir:"asc"})}
      <p class="helper">合作次数＝当前范围内实际投放过的不同视频素材数。同一素材多次投放只计一次；“≥”表示仍有投放未关联到视频，数字为已确认下限。</p></section>`;
  }
  function renderOverviewMaterials(rows) {
    const query = state.materialSearch.trim().toLowerCase();
    const groups = groupMaterialRows(rows,"overview",false).filter(group => `${group.creator} ${group.ad} ${group.product}`.toLowerCase().includes(query));
    const columns = [
      {key:"creator",label:"达人",value:g=>g.creator,cell:g=>esc(g.creator)},
      {key:"ad",label:"素材／广告名",wide:true,value:g=>g.ad,cell:g=>openMaterialButton(g,g.ad)},
      {key:"product",label:"产品",value:g=>g.product,cell:g=>esc(g.product)},
      {key:"period",label:"统计时段",value:g=>[...g.periods][0],cell:g=>esc(timeLabel(g))},
      {key:"cost",label:"Cost",numeric:true,value:g=>g.summary.cost,cell:g=>money(g.summary.cost)},
      {key:"atc",label:"加购数",numeric:true,value:g=>g.summary.atc,cell:g=>num(g.summary.atc)},
      {key:"cpa",label:"加购成本",numeric:true,value:g=>g.summary.cpa,cell:g=>money(g.summary.cpa)},
      {key:"roas",label:"ROAS",numeric:true,value:g=>g.summary.roas,cell:g=>ratio(g.summary.roas)},
      {key:"video",label:"素材链接",value:g=>g.materialIds.size,cell:g=>videoButton([...g.materialIds])},
    ];
    $("overviewMaterials").innerHTML = `<section class="panel"><div class="panel-head"><div><h2>全周期素材库</h2><p>查看年度投放中每条广告的表现；点击名称可对照促销表现和各时段记录。</p></div><input class="search-field" type="search" id="materialSearch" placeholder="搜索达人、素材、产品" value="${esc(state.materialSearch)}"></div>
      ${table("overviewMaterials",groups,columns,"当前范围没有素材投放记录。",{key:"cost",dir:"desc"})}
      <p class="helper">此处来自年度投放明细；促销数据来自独立的促销表现文件。两份文件可能覆盖同一投放，不能直接相加。</p></section>`;
  }

  function monthsOf(rows) {
    return [...new Set(rows.map(row => row.month ? `${row.year}-${String(row.month).padStart(2,"0")}` : row.periodStart ? row.periodStart.slice(0,7) : "").filter(Boolean))].sort();
  }
  function monthsText(rows) {
    const months = monthsOf(rows);
    return months.length <= 3 ? months.join("、") || "暂无" : `${months.slice(0,3).join("、")} 等 ${months.length} 个月`;
  }
  function renderProfile() {
    const people = M.creatorsFor(state.data.annual).sort((a,b)=>a.name.localeCompare(b.name,"zh-CN"));
    if (!people.some(person=>person.key===state.profileCreator)) state.profileCreator = people[0]?.key || "";
    $("profilePicker").innerHTML = `<section class="panel"><div class="panel-head"><div><h2>选择达人</h2><p>可从表现总览点击达人名称，或在这里直接选择。</p></div><select id="profileSelect">${people.length ? people.map(person=>`<option value="${esc(person.key)}" ${person.key===state.profileCreator?"selected":""}>${esc(person.name)}</option>`).join("") : `<option value="">暂无达人</option>`}</select></div></section>`;
    renderProfileContent();
  }
  function renderProfileContent() {
    renderScope("profile");
    state.detailTargets.clear();
    const rows = selectedRows("profile").filter(row => row.creatorKey===state.profileCreator);
    if (!state.profileCreator || !rows.length) {
      $("profileSummary").innerHTML = `<div class="empty-state">${state.data.annual.length ? "当前筛选范围下，这位达人没有投放记录。" : "请先导入年度投放明细。"}</div>`;
      $("profileProducts").innerHTML = ""; $("profileBreakdown").innerHTML = ""; return;
    }
    $("profileSummary").innerHTML = cards(rows,KPI.profile) + `<p class="helper">合作次数按已投放的不同素材计；Cost 为实际消耗。CPC、CTR 等流量指标可在下面按产品和其他维度查看。</p>`;
    renderProfileProducts(rows); renderProfileBreakdown(rows);
  }
  function renderProfileProducts(rows) {
    const total = M.summarize(rows);
    const map = new Map();
    for (const row of rows) {
      const id = JSON.stringify([row.category,row.product]);
      if (!map.has(id)) map.set(id,{category:row.category,product:row.product,rows:[]});
      map.get(id).rows.push(row);
    }
    const groups = [...map.values()].map(group => ({...group, summary:M.summarize(group.rows), months:monthsText(group.rows)}));
    const columns = [
      {key:"category",label:"品类",value:g=>g.category,cell:g=>esc(g.category)},
      {key:"product",label:"产品",value:g=>g.product,cell:g=>esc(g.product)},
      {key:"months",label:"在投月份",value:g=>g.months,cell:g=>esc(g.months)},
      {key:"cost",label:"Cost",numeric:true,value:g=>g.summary.cost,cell:g=>money(g.summary.cost)},
      {key:"share",label:"消耗占比",numeric:true,value:g=>M.div(g.summary.cost,total.cost),cell:g=>percent(M.div(g.summary.cost,total.cost))},
      {key:"cpc",label:"CPC",numeric:true,value:g=>g.summary.cpc,cell:g=>money(g.summary.cpc)},
      {key:"ctr",label:"CTR",numeric:true,value:g=>g.summary.ctr,cell:g=>percent(g.summary.ctr)},
      {key:"cpa",label:"加购成本",numeric:true,value:g=>g.summary.cpa,cell:g=>money(g.summary.cpa)},
      {key:"roas",label:"ROAS",numeric:true,value:g=>g.summary.roas,cell:g=>ratio(g.summary.roas)},
    ];
    $("profileProducts").innerHTML = `<section class="panel"><div class="panel-head"><div><h2>产品投放分布</h2><p>看达人在哪些产品上投入、何时在投，以及产品之间的效率差异。</p></div></div>
      ${table("profileProducts",groups,columns,"当前范围没有产品数据。",{key:"cost",dir:"desc"})}</section>`;
  }
  function renderProfileBreakdown(rows) {
    const dimension = state.profileDimension;
    const map = new Map();
    for (const row of rows) {
      const value = dimension === "material" ? materialGroupKey(row) : dimension === "month" ? (row.month ? `${row.year}-${String(row.month).padStart(2,"0")}` : row.periodStart?.slice(0,7) || "暂无") : String(row[dimension] || "暂无");
      if (!map.has(value)) map.set(value,{key:value,label:dimension==="material"?row.ad:value,rows:[],ids:new Set()});
      const group = map.get(value); group.rows.push(row); row.materialIds.forEach(id=>group.ids.add(id));
    }
    const groups = [...map.values()].map(group => {
      group.summary=M.summarize(group.rows); group.months=monthsText(group.rows);
      group.detailId=registerDetail({label:group.label,subtitle:`${rows[0].creator} · ${group.rows.length} 条投放明细`,rows:group.rows,materialIds:[...group.ids]},"profile");
      return group;
    });
    const label = {material:"素材／广告",country:"国家",platform:"平台",month:"月份",phrase:"Phrase"}[dimension];
    const columns = [
      {key:"label",label,value:g=>g.label,wide:true,cell:g=>`<button class="link-button" type="button" data-open-detail="${esc(g.detailId)}">${esc(g.label)} →</button>`},
      {key:"months",label:"在投月份",value:g=>g.months,cell:g=>esc(g.months)},
      {key:"cost",label:"Cost",numeric:true,value:g=>g.summary.cost,cell:g=>money(g.summary.cost)},
      {key:"cpc",label:"CPC",numeric:true,value:g=>g.summary.cpc,cell:g=>money(g.summary.cpc)},
      {key:"ctr",label:"CTR",numeric:true,value:g=>g.summary.ctr,cell:g=>percent(g.summary.ctr)},
      {key:"atc",label:"加购数",numeric:true,value:g=>g.summary.atc,cell:g=>num(g.summary.atc)},
      {key:"cpa",label:"加购成本",numeric:true,value:g=>g.summary.cpa,cell:g=>money(g.summary.cpa)},
      {key:"roas",label:"ROAS",numeric:true,value:g=>g.summary.roas,cell:g=>ratio(g.summary.roas)},
      {key:"video",label:"素材链接",value:g=>g.ids.size,cell:g=>dimension==="material"?videoButton([...g.ids]):"—"},
    ];
    $("profileBreakdown").innerHTML = `<section class="panel"><div class="panel-head"><div><h2>效果拆分</h2><p>选择一个维度，找出这位达人在哪些素材、市场或投放月份表现更好。</p></div><div class="controls mini-controls"><label>查看维度 <select id="profileDimension">${[["material","素材／广告"],["country","国家"],["platform","平台"],["month","月份"],["phrase","Phrase"]].map(([id,text])=>`<option value="${id}" ${id===dimension?"selected":""}>${text}</option>`).join("")}</select></label></div></div>
      ${table("profileBreakdown",groups,columns,"当前范围没有可拆分的投放。",{key:"cost",dir:"desc"})}
      <p class="helper">点击一行查看具体统计时段。素材无法关联视频时，投放指标仍保留，素材链接显示“暂无”。</p></section>`;
  }

  function eventCodes(rows) {
    return [...new Set(rows.map(row=>row.eventCode).filter(Boolean))].sort();
  }
  function eventPairs(codes, mode) {
    const pairs=[];
    for (let i=0;i<codes.length;i++) for(let j=i+1;j<codes.length;j++) {
      const a=codes[i],b=codes[j];
      if (mode==="samePhase" && a.slice(4)!==b.slice(4)) continue;
      if (mode==="sameYear" && a.slice(0,4)!==b.slice(0,4)) continue;
      pairs.push({a,b,key:`${a}|${b}`});
    }
    return pairs;
  }
  function compareValue(summary,field) {
    if (field==="creators") return summary.creators.size;
    if (field==="materials") return summary.materials.size;
    return summary[field];
  }
  function compareChange(a,b) { return a != null && b != null && a!==0 ? (b-a)/Math.abs(a) : null; }
  function compareClass(field, change) {
    if (change==null || ["cost","creators","materials"].includes(field)) return "";
    const lowerBetter=["cpc","cpa"].includes(field);
    return (lowerBetter ? change<0 : change>0) ? "change-good" : change===0 ? "" : "change-bad";
  }
  function eventPeriod(code) {
    const window=state.data.eventWindows.get(code);
    return window ? `${window.start} 至 ${window.end}` : "日期暂无";
  }
  function renderPromo() {
    const rows=selectedRows("promo");
    renderScope("promo"); state.detailTargets.clear();
    $("promoSummary").innerHTML=cards(rows,KPI.promo)+`<p class="helper">促销指标只取促销表现文件；不会与年度投放指标相加。素材数为已关联视频的确认下限。</p>`;
    renderPromoCompare(); renderPromoMaterials(rows);
  }
  function renderPromoCompare() {
    const base=selectedRows("promo",["year","phase"]);
    const codes=eventCodes(base), mode=state.compareMode;
    const pairs=eventPairs(codes,mode);
    if (!pairs.some(pair=>pair.key===state.comparePair)) state.comparePair=pairs[0]?.key||"";
    if (!codes.includes(state.compareA)) state.compareA=codes[0]||"";
    if (!codes.includes(state.compareB) || state.compareB===state.compareA) state.compareB=codes.find(code=>code!==state.compareA)||"";
    const selected=mode==="custom" ? {a:state.compareA,b:state.compareB} : pairs.find(pair=>pair.key===state.comparePair);
    const aRows=base.filter(row=>row.eventCode===selected?.a),bRows=base.filter(row=>row.eventCode===selected?.b);
    const a=M.summarize(aRows),b=M.summarize(bRows);
    const comparisons=[...KPI.promo];
    const cells=selected?.a&&selected?.b&&selected.a!==selected.b ? comparisons.map(([field,label])=>{
      const av=compareValue(a,field),bv=compareValue(b,field),change=compareChange(av,bv);
      return `<tr><td>${esc(label)}</td><td>${esc(formatMetric(a,field))}</td><td>${esc(formatMetric(b,field))}</td><td class="${compareClass(field,change)}">${percent(change)}</td></tr>`;
    }).join("") : "";
    $("promoCompare").innerHTML=`<section class="panel"><div class="panel-head"><div><h2>促销阶段对比</h2><p>对比同一促销的不同年度，或同一年内不同促销的投放结果。</p></div></div>
      <div class="compare-picks"><label>对比方式<select id="compareMode"><option value="samePhase" ${mode==="samePhase"?"selected":""}>同促销跨年</option><option value="sameYear" ${mode==="sameYear"?"selected":""}>同年跨促销</option><option value="custom" ${mode==="custom"?"selected":""}>自选两个阶段</option></select></label>
        ${mode==="custom" ? `<label>A 阶段<select id="compareA">${codes.map(code=>`<option value="${esc(code)}" ${code===state.compareA?"selected":""}>${esc(code)} · ${esc(eventPeriod(code))}</option>`).join("")}</select></label><label>B 阶段<select id="compareB">${codes.map(code=>`<option value="${esc(code)}" ${code===state.compareB?"selected":""}>${esc(code)} · ${esc(eventPeriod(code))}</option>`).join("")}</select></label>`
          : `<label>阶段组合<select id="comparePair">${pairs.map(pair=>`<option value="${esc(pair.key)}" ${pair.key===state.comparePair?"selected":""}>${esc(pair.a)} → ${esc(pair.b)}</option>`).join("")}</select></label><div></div>`}</div>
      ${cells ? `<div class="table-wrap"><table class="compare-table"><thead><tr><th>指标</th><th>${esc(selected.a)}<br>${esc(eventPeriod(selected.a))}</th><th>${esc(selected.b)}<br>${esc(eventPeriod(selected.b))}</th><th>B 相对 A</th></tr></thead><tbody>${cells}</tbody></table></div>` : `<div class="empty-state">${codes.length<2?"当前其他筛选条件下不足两个促销阶段。":"没有符合所选方式的阶段组合，可切换为自选两个阶段。"}</div>`}
      <p class="helper">对比沿用国家、产品等筛选，但允许重新选择 A/B 年度和阶段；B 相对 A =（B − A）÷ A。A 为 0 或指标缺失时显示“—”。</p></section>`;
  }
  function renderPromoMaterials(rows) {
    const query=state.promoSearch.trim().toLowerCase();
    const groups=groupMaterialRows(rows,"promo",true).filter(group=>
      (state.promoType==="all"||group.promoType===state.promoType) && `${group.creator} ${group.ad} ${group.product} ${group.eventCode}`.toLowerCase().includes(query));
    const columns=[
      {key:"eventCode",label:"促销阶段",value:g=>g.eventCode,cell:g=>esc(g.eventCode)},
      {key:"period",label:"统计时段",value:g=>[...g.periods][0],cell:g=>esc(timeLabel(g))},
      {key:"creator",label:"达人",value:g=>g.creator,cell:g=>esc(g.creator)},
      {key:"ad",label:"素材／广告名",wide:true,value:g=>g.ad,cell:g=>openMaterialButton(g,g.ad)},
      {key:"promoType",label:"素材归类",value:g=>g.promoType,cell:g=>promoTag(g.promoType)},
      {key:"cost",label:"Cost",numeric:true,value:g=>g.summary.cost,cell:g=>money(g.summary.cost)},
      {key:"atc",label:"加购数",numeric:true,value:g=>g.summary.atc,cell:g=>num(g.summary.atc)},
      {key:"cpa",label:"加购成本",numeric:true,value:g=>g.summary.cpa,cell:g=>money(g.summary.cpa)},
      {key:"roas",label:"ROAS",numeric:true,value:g=>g.summary.roas,cell:g=>ratio(g.summary.roas)},
      {key:"video",label:"素材链接",value:g=>g.materialIds.size,cell:g=>videoButton([...g.materialIds])},
    ];
    $("promoMaterials").innerHTML=`<section class="panel"><div class="panel-head"><div><h2>促销期素材表现</h2><p>看促销阶段投过哪些素材、是否为促销期新开始投放，以及它们在全周期的结果。</p></div><div class="controls mini-controls">
      <select id="promoType"><option value="all">全部归类</option>${Object.entries(PROMO_LABEL).map(([id,label])=>`<option value="${id}" ${state.promoType===id?"selected":""}>${esc(label)}</option>`).join("")}</select>
      <input class="search-field" type="search" id="promoSearch" placeholder="搜索达人、素材、产品" value="${esc(state.promoSearch)}"></div></div>
      ${table("promoMaterials",groups,columns,"当前条件下没有促销素材记录。",{key:"cost",dir:"desc"})}
      <p class="helper">“促销素材”＝素材台账中的开始投放日期落在该促销期；更早开始投放的是“非促销素材”。日期或视频关联不足时显示“暂无”。</p></section>`;
  }

  function qualityIssue(title,count,body,samples=[]) {
    return `<li><strong>${esc(title)} · ${num(count)}</strong><div class="muted">${esc(body)}</div>${samples.length?`<details><summary class="details-inline">查看示例</summary><div class="details-inline-content">${samples.slice(0,12).map(esc).join("<br>")}${samples.length>12?"<br>…":""}</div></details>`:""}</li>`;
  }
  function renderQuality() {
    const q=state.data.quality;
    const missing=q.sheets.filter(sheet=>sheet.missing.length);
    const columns=[
      {key:"file",label:"文件",value:item=>item.fileName,cell:item=>esc(item.fileName)},
      {key:"sheet",label:"工作表",value:item=>item.sheetName,cell:item=>esc(item.sheetName)},
      {key:"role",label:"用途",value:item=>item.role,cell:item=>esc(M.DEFINITIONS[item.role]?.label||"未使用")},
      {key:"sourceRows",label:"可读行",numeric:true,value:item=>item.sourceRows,cell:item=>num(item.sourceRows)},
      {key:"accepted",label:"纳入分析",numeric:true,value:item=>item.accepted,cell:item=>num(item.accepted)},
      {key:"missing",label:"缺少字段",value:item=>item.missing.length,cell:item=>item.missing.length?`<span class="tag zero">${esc(item.missing.map(field=>FIELD_LABEL[field]||field).join("、"))}</span>`:"—"},
    ];
    $("qualityContent").innerHTML=`<div class="quality-cards"><div class="quality-card"><span>年度投放</span><b>${num(q.annualRows)}</b></div><div class="quality-card"><span>促销表现</span><b>${num(q.promoRows)}</b></div><div class="quality-card"><span>素材台账</span><b>${num(q.materialRows)}</b></div><div class="quality-card"><span>年度投放未关联素材</span><b>${num(q.unmatchedAnnual+q.unverifiableAnnual)}</b></div></div>
      <section class="panel"><div class="panel-head"><div><h2>文件读取情况</h2><p>未使用的工作表不会进入任何计算；可回到导入页更改类型或字段。</p></div></div>${table("qualitySources",q.sheets,columns,"尚未导入数据。",{key:"file",dir:"asc"})}</section>
      <section class="panel"><div class="panel-head"><div><h2>需要关注的问题</h2><p>这些问题会影响对应的数值或素材链接；投放明细可以正常统计时仍会保留。</p></div></div><ul class="issue-list">
      ${qualityIssue("工作表缺少必需字段",missing.length,"该表整张暂不纳入分析；在导入页指定正确的表头和字段。",missing.map(item=>`${item.fileName} / ${item.sheetName}: ${item.missing.map(field=>FIELD_LABEL[field]||field).join("、")}`))}
      ${qualityIssue("明细行缺少关键内容",q.skipped.length,"缺少年度、国家、产品、广告名或 Cost 的行无法确定分析范围，已跳过。",q.skipped)}
      ${qualityIssue("币种不是 USD",q.nonUSD.length,"尚无自动汇率换算；这些行暂不计入美元指标。请先换算为 USD。",q.nonUSD)}
      ${qualityIssue("年度投放没有关联视频",q.unmatchedAnnual,"仍计入 Cost、ATC 等投放指标；合作素材数与素材链接可能不完整。",state.data.annual.filter(row=>row.materialStatus==="unmatched").map(row=>`${row.sourceName} 第 ${row.sourceRow} 行：${row.creator || "无达人名"} / ${row.ad}`))}
      ${qualityIssue("台账视频身份无法确认",q.unverifiableAnnual,"找到台账行，但没有视频链接或素材 ID，无法可靠去重计合作次数。",state.data.annual.filter(row=>row.materialStatus==="unverifiable").map(row=>`${row.sourceName} 第 ${row.sourceRow} 行：${row.ad}`))}
      ${qualityIssue("促销投放没有关联视频",q.unmatchedPromo,"仍计入促销指标，但素材链接和素材归类可能暂无。",state.data.promo.filter(row=>row.materialStatus==="unmatched").map(row=>`${row.sourceName} 第 ${row.sourceRow} 行：${row.ad}`))}
      ${qualityIssue("促销素材归类暂无",q.promoTypeUnknown,"需要关联到素材视频、台账开始投放日期以及可识别的促销日期。",[])}
      ${qualityIssue("缺少指标列",q.missingMetricColumns.length,"缺少列时，相应指标显示“—”；不会把缺失当成 0。",q.missingMetricColumns)}
      ${qualityIssue("无法读取的数值",q.invalidMetric.length,"文字或错误格式的数值没有计入该指标，请检查源文件。",q.invalidMetric)}
      ${qualityIssue("名称对应规则格式有误",q.aliasErrors.length,"正确格式为：产品: 原写法 = 统一写法。",q.aliasErrors)}</ul></section>
      <section class="panel"><div class="panel-head"><div><h2>统一计算口径</h2><p>所有效率指标都从筛选后的原始分子、分母重新计算。</p></div></div>
      <div class="method-grid"><div class="method-item"><strong>CPC / CTR</strong><p>CPC = Cost ÷ Clicks；CTR = Clicks ÷ Impressions。</p></div><div class="method-item"><strong>加购成本 / ROAS</strong><p>加购成本 = Cost ÷ ATC；ROAS = Revenue ÷ Cost。比率不取逐行平均。</p></div>
      <div class="method-item"><strong>合作次数</strong><p>当前范围内实际投过的不同视频素材数。同视频多条投放记录只计一次；未关联部分显示已确认下限。</p></div><div class="method-item"><strong>达人分区</strong><p>相同年度、国家、产品、平台、目标和 Phrase 内按加购成本排序。至少 4 位达人时，前后各约 25% 分别为推荐和不推荐；ROAS 辅助阅读。</p></div>
      <div class="method-item"><strong>促销素材</strong><p>素材台账的开始投放日期落在促销阶段日期内，即为促销素材。阶段日期优先取促销日历，否则由促销表现 Time 推断。</p></div><div class="method-item"><strong>两套投放来源</strong><p>全周期取年度投放，促销阶段取促销表现。两表可能重叠，只对照，不相加。</p></div></div>
      <p class="helper">文件只在当前浏览器处理，不上传到本站服务器。刷新或关闭页面后需重新导入；网页代码公开部署时，访客也不会看到他人的导入数据。</p></section>`;
  }

  function drawerTable(rows, type) {
    const size=15, page=state.drawerPages[type]=Math.max(1,Math.min(state.drawerPages[type]||1,Math.max(1,Math.ceil(rows.length/size))));
    const shown=rows.slice((page-1)*size,page*size);
    const columns=["年度","统计时段","阶段 / Phrase","国家","产品","平台","Cost","点击","CTR","加购","加购成本","购买","Revenue","ROAS"];
    return rows.length?`<div class="table-wrap"><table><thead><tr>${columns.map((label,index)=>`<th class="${index>=6?"num":""}">${label}</th>`).join("")}</tr></thead><tbody>${shown.map(row=>{
      const summary=M.summarize([row]);
      const cells=[row.year,row.time||[row.periodStart,row.periodEnd].filter(Boolean).join(" 至 ")||"—",row.phase||row.phrase,row.country,row.product,row.platform,
        money(row.cost),formatMetric(summary,"clicks"),percent(summary.ctr),formatMetric(summary,"atc"),money(summary.cpa),formatMetric(summary,"pur"),formatMetric(summary,"revenue"),ratio(summary.roas)];
      return `<tr>${cells.map((cell,index)=>`<td class="${index>=6?"num":""}">${esc(cell)}</td>`).join("")}</tr>`;
    }).join("")}</tbody></table></div>${rows.length>size?`<div class="pagination"><button type="button" data-drawer-page="${type}" data-drawer-direction="-1" ${page<=1?"disabled":""}>← 上一页</button><span>第 ${page} / ${Math.ceil(rows.length/size)} 页</span><button type="button" data-drawer-page="${type}" data-drawer-direction="1" ${page>=Math.ceil(rows.length/size)?"disabled":""}>下一页 →</button><label>第 <input type="number" min="1" max="${Math.ceil(rows.length/size)}" value="${page}" data-drawer-jump="${type}"> 页</label></div>`:""}`:`<div class="empty-state">当前已导入数据中没有对应记录。</div>`;
  }
  function openDrawer(id) {
    const target=state.detailTargets.get(id);
    if (!target) return;
    state.drawer=target; state.drawerPages={annual:1,promo:1}; renderDrawer();
    $("drawerLayer").hidden=false; document.body.style.overflow="hidden";
  }
  function closeDrawer() { $("drawerLayer").hidden=true; document.body.style.overflow=""; state.drawer=null; }
  function renderDrawer() {
    const target=state.drawer; if (!target) return;
    const ids=new Set(target.materialIds||[]);
    const annual=ids.size?state.data.annual.filter(row=>row.materialIds.some(id=>ids.has(id))):target.rows.filter(row=>row.type==="annual");
    const promo=ids.size?state.data.promo.filter(row=>row.materialIds.some(id=>ids.has(id))):target.rows.filter(row=>row.type==="promo");
    const links=M.videoLinks([...ids],state.data.materialMap);
    $("drawerTitle").textContent=target.label; $("drawerSubtitle").textContent=target.subtitle;
    $("drawerContent").innerHTML=`${links.length?`<section class="panel"><div class="panel-head"><div><h2>素材链接</h2><p>直接打开视频页面。</p></div></div><div class="template-links">${links.map(link=>`<a target="_blank" rel="noopener noreferrer" href="${esc(link)}">${esc(new URL(link).hostname)} · 播放视频 ↗</a>`).join("")}</div></section>`:""}
      ${ids.size>1?`<p class="warning-note">这条广告关联了多条视频。下方是广告的整体投放指标，不能按视频拆分。</p>`:""}
      <section class="panel"><div class="panel-head"><div><h2>全周期 · 年度投放</h2><p>来自年度投放明细，展示已导入的全部对应时段。</p></div><span class="pill">${num(annual.length)} 条</span></div>${drawerTable(annual,"annual")}</section>
      <section class="panel"><div class="panel-head"><div><h2>促销阶段 · 促销表现</h2><p>来自促销表现文件，可与上方对照，但两表可能重叠。</p></div><span class="pill">${num(promo.length)} 条</span></div>${drawerTable(promo,"promo")}</section>`;
  }

  function renderPageContent(page) {
    if (page==="overview") renderOverview();
    else if (page==="profile") renderProfileContent();
    else if (page==="promo") renderPromo();
  }
  function renderPage(page) {
    if (page==="import") renderImport();
    else if (page==="quality") renderQuality();
    else { renderFilters(page); page==="profile" ? renderProfile() : renderPageContent(page); }
  }
  function showPage(page, keepHash=false) {
    if (!["import","overview","profile","promo","quality"].includes(page)) page="import";
    state.scroll[state.page]=window.scrollY;
    state.page=page;
    for (const name of ["import","overview","profile","promo","quality"]) {
      $(name+"Page").hidden=name!==page;
      document.querySelector(`.nav-item[data-nav="${name}"]`)?.classList.toggle("active",name===page);
    }
    renderPage(page);
    if (!keepHash) history.replaceState(null,"",`#${page}`);
    requestAnimationFrame(()=>window.scrollTo(0,state.scroll[page]||0));
  }
  function rerenderPreservePosition(page=state.page) {
    const position=window.scrollY; renderPageContent(page); requestAnimationFrame(()=>window.scrollTo(0,position));
  }

  document.addEventListener("click", event => {
    const nav=event.target.closest("[data-nav]"); if (nav) { showPage(nav.dataset.nav); return; }
    if (event.target.closest("#chooseFiles")) { $("fileInput").click(); return; }
    if (event.target.closest("#clearAll")) { state.sources=[];state.demo=false;state.aliasText="";rebuild(true);notify("已清空本页导入的数据。");return; }
    if (event.target.closest("#loadDemo")) {
      state.sources=[];window.KolDemo.forEach(addParsed);state.demo=true;state.aliasText="";rebuild(true);notify("已载入虚构示例，可进入三个子看板体验。");return;
    }
    if (event.target.closest("#applyAliases")) { state.aliasText=$("aliasInput").value;rebuild(true);notify("名称对应规则已应用。");return; }
    const remove=event.target.closest("[data-remove-source]"); if (remove) {state.sources=state.sources.filter(source=>source.id!==remove.dataset.removeSource);rebuild(true);return;}
    const reset=event.target.closest("[data-reset-filters]"); if(reset){state.filters[reset.dataset.resetFilters]={};$(reset.dataset.resetFilters+"Filters").innerHTML="";renderFilters(reset.dataset.resetFilters);rerenderPreservePosition(reset.dataset.resetFilters);return;}
    const action=event.target.closest("[data-filter-action]"); if(action){
      const page=action.dataset.filterPage,field=action.dataset.filterField,options=filterOptions(page,field);
      state.filters[page][field]=action.dataset.filterAction==="all"?new Set(options):new Set();
      action.closest(".filter-menu").querySelectorAll(`input[data-filter-field="${field}"]`).forEach(box=>{box.checked=state.filters[page][field].has(box.value);});
      state.pages={};refreshFilterBadges(page);return;
    }
    const top=event.target.closest("[data-top-side]");if(top){state.topSide=top.dataset.topSide;state.sorts.ranking={key:"rank",dir:"asc"};renderOverview();return;}
    const creator=event.target.closest("[data-open-creator]");if(creator){state.profileCreator=creator.dataset.openCreator;showPage("profile");return;}
    const detail=event.target.closest("[data-open-detail]");if(detail){openDrawer(detail.dataset.openDetail);return;}
    if(event.target.closest("[data-close-drawer]")){closeDrawer();return;}
    const sort=event.target.closest("[data-sort-table]");if(sort){
      const id=sort.dataset.sortTable,key=sort.dataset.sortKey,current=state.sorts[id];
      state.sorts[id]={key,dir:current?.key===key&&current.dir==="asc"?"desc":"asc"};state.pages[id]=1;rerenderPreservePosition();return;
    }
    const pager=event.target.closest("[data-page-table]");if(pager){
      const id=pager.dataset.pageTable;state.pages[id]=(state.pages[id]||1)+Number(pager.dataset.pageDirection);rerenderPreservePosition();return;
    }
    const drawerPager=event.target.closest("[data-drawer-page]");if(drawerPager){
      const id=drawerPager.dataset.drawerPage;state.drawerPages[id]+=Number(drawerPager.dataset.drawerDirection);renderDrawer();return;
    }
    if(!event.target.closest(".filter-dropdown")) document.querySelectorAll(".filter-dropdown[open]").forEach(item=>{item.open=false;});
  });
  document.addEventListener("change", event => {
    const sourceRole=event.target.closest("[data-source-role]");if(sourceRole){const source=state.sources.find(item=>item.id===sourceRole.dataset.sourceRole);M.setSheetRole(source,sourceRole.value);rebuild();return;}
    const header=event.target.closest("[data-header-row]");if(header){const source=state.sources.find(item=>item.id===header.dataset.headerRow);M.setHeaderRow(source,Number(header.value));rebuild();return;}
    const map=event.target.closest("[data-map-source]");if(map){const source=state.sources.find(item=>item.id===map.dataset.mapSource);if(map.value==="")delete source.mapping[map.dataset.mapField];else source.mapping[map.dataset.mapField]=Number(map.value);rebuild();return;}
    const filter=event.target.closest("input[data-filter-page][data-filter-field]");if(filter){
      const page=filter.dataset.filterPage,field=filter.dataset.filterField;
      if(!state.filters[page][field])state.filters[page][field]=new Set();
      filter.checked?state.filters[page][field].add(filter.value):state.filters[page][field].delete(filter.value);
      state.pages={};refreshFilterBadges(page);return;
    }
    if(event.target.id==="groupSelect"){state.groupId=event.target.value;state.pages={};renderOverview();return;}
    if(event.target.id==="zoneSelect"){state.zone=event.target.value;state.pages.creators=1;renderCreators(state.overviewPeople||[]);return;}
    if(event.target.id==="profileSelect"){state.profileCreator=event.target.value;state.pages={};renderProfileContent();return;}
    if(event.target.id==="profileDimension"){state.profileDimension=event.target.value;state.pages.profileBreakdown=1;renderProfileContent();return;}
    if(event.target.id==="promoType"){state.promoType=event.target.value;state.pages.promoMaterials=1;renderPromoMaterials(selectedRows("promo"));return;}
    if(event.target.id==="compareMode"){state.compareMode=event.target.value;state.comparePair="";renderPromoCompare();return;}
    if(event.target.id==="comparePair"){state.comparePair=event.target.value;renderPromoCompare();return;}
    if(event.target.id==="compareA"){state.compareA=event.target.value;renderPromoCompare();return;}
    if(event.target.id==="compareB"){state.compareB=event.target.value;renderPromoCompare();return;}
    const jump=event.target.closest("[data-page-jump]");if(jump){state.pages[jump.dataset.pageJump]=Number(jump.value)||1;rerenderPreservePosition();return;}
    const drawerJump=event.target.closest("[data-drawer-jump]");if(drawerJump){state.drawerPages[drawerJump.dataset.drawerJump]=Number(drawerJump.value)||1;renderDrawer();return;}
  });
  document.addEventListener("input", event => {
    if(event.target.matches("[data-filter-search]")){
      const query=event.target.value.toLowerCase();event.target.closest(".filter-menu").querySelectorAll(".filter-options label").forEach(label=>{label.hidden=!label.textContent.toLowerCase().includes(query);});return;
    }
    const ids={creatorSearch:["creatorSearch",()=>renderCreators(state.overviewPeople||[])],materialSearch:["materialSearch",()=>renderOverviewMaterials(selectedRows("overview"))],promoSearch:["promoSearch",()=>renderPromoMaterials(selectedRows("promo"))]};
    const update=ids[event.target.id];if(update){const pos=event.target.selectionStart;state[update[0]]=event.target.value;state.pages[update[0]==="creatorSearch"?"creators":update[0]==="materialSearch"?"overviewMaterials":"promoMaterials"]=1;update[1]();const next=$(event.target.id);next?.focus();next?.setSelectionRange(pos,pos);}
  });
  $("fileInput").addEventListener("change",event=>{importFiles([...event.target.files]);event.target.value="";});
  const drop=$("dropZone");
  drop.addEventListener("click",event=>{if(!event.target.closest("#chooseFiles"))$("fileInput").click();});
  drop.addEventListener("keydown",event=>{if(event.key==="Enter"||event.key===" "){event.preventDefault();$("fileInput").click();}});
  for(const name of ["dragenter","dragover"])drop.addEventListener(name,event=>{event.preventDefault();drop.classList.add("drag");});
  for(const name of ["dragleave","drop"])drop.addEventListener(name,event=>{event.preventDefault();drop.classList.remove("drag");});
  drop.addEventListener("drop",event=>importFiles([...event.dataTransfer.files]));
  window.addEventListener("keydown",event=>{if(event.key==="Escape"){if(state.drawer)closeDrawer();else document.querySelectorAll(".filter-dropdown[open]").forEach(item=>{item.open=false;});}});
  window.addEventListener("hashchange",()=>{const page=location.hash.slice(1);if(page!==state.page)showPage(page,true);});
  sourceStatus();showPage(location.hash.slice(1)||"import",true);
})();
