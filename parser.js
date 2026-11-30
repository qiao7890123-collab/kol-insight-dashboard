/* CSV / XLSX files are parsed in the visitor's browser. */
(function (root) {
  "use strict";
  const MAX_BYTES = 35 * 1024 * 1024;
  const MAX_ROWS = 120000;
  const MAX_COLS = 180;
  const MAX_SHEETS = 40;

  function csvRows(input, delimiter = ",") {
    const rows = [];
    let row = [], cell = "", quoted = false;
    for (let i = 0; i < input.length; i++) {
      const char = input[i];
      if (char === '"') {
        if (quoted && input[i + 1] === '"') { cell += '"'; i++; }
        else quoted = !quoted;
      } else if (!quoted && char === delimiter) {
        row.push(cell); cell = "";
      } else if (!quoted && (char === "\r" || char === "\n")) {
        row.push(cell); rows.push(row); row = []; cell = "";
        if (char === "\r" && input[i + 1] === "\n") i++;
        if (rows.length > MAX_ROWS + 20) break;
      } else cell += char;
    }
    if (cell || row.length) { row.push(cell); rows.push(row); }
    return rows;
  }

  function delimiterOf(text, suffix) {
    if (suffix === ".tsv") return "\t";
    const first = text.split(/\r?\n/, 1)[0] || "";
    const choices = [",", "\t", ";"];
    const score = choices.map(delimiter => {
      let count = 0, quoted = false;
      for (const char of first) {
        if (char === '"') quoted = !quoted;
        else if (!quoted && char === delimiter) count++;
      }
      return count;
    });
    return choices[score.indexOf(Math.max(...score))];
  }

  async function readCsv(file, suffix) {
    const bytes = new Uint8Array(await file.arrayBuffer());
    let content;
    if (bytes[0] === 0xff && bytes[1] === 0xfe) content = new TextDecoder("utf-16le").decode(bytes);
    else if (bytes[0] === 0xfe && bytes[1] === 0xff) content = new TextDecoder("utf-16be").decode(bytes);
    else {
      try { content = new TextDecoder("utf-8", { fatal: true }).decode(bytes); }
      catch { content = new TextDecoder("gb18030").decode(bytes); }
    }
    content = content.replace(/^\ufeff/, "");
    return [{ name: file.name.replace(/\.[^.]+$/, ""), grid: csvRows(content, delimiterOf(content, suffix)), date1904: false }];
  }

  function xmlDoc(xml) {
    const doc = new DOMParser().parseFromString(xml, "application/xml");
    if (doc.querySelector("parsererror")) throw new Error("Excel 文件结构无法解析");
    return doc;
  }
  const nodes = (node, name) => Array.from(node.getElementsByTagNameNS("*", name));
  const first = (node, name) => nodes(node, name)[0];
  function resolvePath(base, target) {
    if (target.startsWith("/")) return target.slice(1);
    const parts = base.split("/"); parts.pop();
    for (const part of target.replace(/\\/g, "/").split("/")) {
      if (part === "..") parts.pop(); else if (part && part !== ".") parts.push(part);
    }
    return parts.join("/");
  }
  function columnIndex(ref) {
    let result = 0;
    for (const char of (String(ref).match(/^[A-Z]+/i)?.[0] || "").toUpperCase()) result = result * 26 + char.charCodeAt(0) - 64;
    return result - 1;
  }

  async function readXlsx(file) {
    const JSZip = root.JSZip;
    if (!JSZip) throw new Error("Excel 解析组件未加载");
    const zip = await JSZip.loadAsync(await file.arrayBuffer());
    const bookFile = zip.file("xl/workbook.xml");
    if (!bookFile) throw new Error("不是有效的 .xlsx 工作簿");
    const book = xmlDoc(await bookFile.async("text"));
    const date1904 = first(book, "workbookPr")?.getAttribute("date1904") === "1";
    const relFile = zip.file("xl/_rels/workbook.xml.rels");
    const relations = new Map();
    if (relFile) for (const rel of nodes(xmlDoc(await relFile.async("text")), "Relationship")) {
      relations.set(rel.getAttribute("Id"), resolvePath("xl/workbook.xml", rel.getAttribute("Target") || ""));
    }
    const sharedFile = zip.file("xl/sharedStrings.xml");
    const shared = sharedFile ? nodes(xmlDoc(await sharedFile.async("text")), "si").map(node => node.textContent || "") : [];
    const result = [];
    for (const [index, sheet] of nodes(book, "sheet").slice(0, MAX_SHEETS).entries()) {
      const id = sheet.getAttribute("r:id") || sheet.getAttributeNS("http://schemas.openxmlformats.org/officeDocument/2006/relationships", "id");
      const path = relations.get(id) || `xl/worksheets/sheet${index + 1}.xml`;
      const entry = zip.file(path);
      if (!entry) continue;
      if (entry._data?.uncompressedSize > 90 * 1024 * 1024) throw new Error(`工作表“${sheet.getAttribute("name")}”过大，请拆分文件`);
      const doc = xmlDoc(await entry.async("text"));
      const grid = [];
      for (const rowNode of nodes(doc, "row")) {
        const row = [];
        let next = 0;
        for (const cell of nodes(rowNode, "c")) {
          const column = cell.getAttribute("r") ? columnIndex(cell.getAttribute("r")) : next;
          if (column < 0 || column >= MAX_COLS) continue;
          next = column + 1;
          const type = cell.getAttribute("t");
          const raw = type === "inlineStr" ? first(cell, "is")?.textContent : first(cell, "v")?.textContent;
          let value = raw ?? "";
          if (type === "s") value = shared[Number(raw)] ?? "";
          else if (type === "n" || (!type && raw !== undefined)) {
            const numeric = Number(raw); if (Number.isFinite(numeric)) value = numeric;
          }
          row[column] = value;
        }
        grid.push(row);
        if (grid.length > MAX_ROWS + 20) break;
      }
      result.push({ name: sheet.getAttribute("name") || `工作表 ${index + 1}`, grid, date1904 });
    }
    return result;
  }

  async function parseFile(file) {
    if (!file || !file.size) throw new Error("文件为空");
    if (file.size > MAX_BYTES) throw new Error("单文件不能超过 35 MB，请拆分后导入");
    const suffix = file.name.slice(file.name.lastIndexOf(".")).toLowerCase();
    let sheets;
    if (suffix === ".csv" || suffix === ".tsv") sheets = await readCsv(file, suffix);
    else if (suffix === ".xlsx" || suffix === ".xlsm") sheets = await readXlsx(file);
    else throw new Error("支持 CSV、TSV、XLSX、XLSM；旧版 .xls 请另存为 .xlsx");
    return { fileName: file.name, fileSize: file.size, sheets };
  }

  const api = { parseFile, csvRows, delimiterOf, MAX_ROWS, MAX_COLS };
  root.KolParser = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
