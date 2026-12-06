// Export condiviso dalle app di Cinema: da una o più tabelle fa PDF (la stampa dell'app), Excel (.xlsx), Word (.docx), CSV e Markdown.
// Ogni app passa le sue tabelle; i formati propri (JSON, EDL, FCPXML…) arrivano come «extra». Nessuna libreria: xlsx e docx sono zip scritti qui.
// Uso: CinemaExport.open({name, title, tables: () => [{name, rows: [[intestazione…], [riga…]]}], pdf, extra: [{label, note, run}]})
(() => {
  const L = {
    it: {pdft: 'Report impaginato con tutte le tabelle: stampa o salva in PDF', pg: 'Pagina', t: 'Esporta', close: 'Chiudi', pdf: 'Da stampare o salvare in PDF', xlsx: 'Un foglio per tabella, per Excel o Numbers', docx: 'Documento con le tabelle, per Word o Pages', csv: 'Per Excel, Numbers o Google Fogli', md: 'Testo con tabelle, leggibile anche da Claude', empty: 'Ancora niente da esportare'},
    en: {pdft: 'Formatted report with every table: print or save as PDF', pg: 'Page', t: 'Export', close: 'Close', pdf: 'To print or save as PDF', xlsx: 'One sheet per table, for Excel or Numbers', docx: 'Document with the tables, for Word or Pages', csv: 'For Excel, Numbers or Google Sheets', md: 'Text with tables, readable by Claude too', empty: 'Nothing to export yet'},
    es: {pdft: 'Informe maquetado con todas las tablas: imprimir o guardar en PDF', pg: 'Página', t: 'Exportar', close: 'Cerrar', pdf: 'Para imprimir o guardar en PDF', xlsx: 'Una hoja por tabla, para Excel o Numbers', docx: 'Documento con las tablas, para Word o Pages', csv: 'Para Excel, Numbers o Hojas de cálculo de Google', md: 'Texto con tablas, legible también por Claude', empty: 'Aún no hay nada que exportar'},
    fr: {pdft: 'Rapport mis en page avec tous les tableaux : imprimer ou enregistrer en PDF', pg: 'Page', t: 'Exporter', close: 'Fermer', pdf: 'À imprimer ou enregistrer en PDF', xlsx: 'Une feuille par tableau, pour Excel ou Numbers', docx: 'Document avec les tableaux, pour Word ou Pages', csv: 'Pour Excel, Numbers ou Google Sheets', md: 'Texte avec tableaux, lisible aussi par Claude', empty: 'Rien à exporter pour l’instant'},
    de: {pdft: 'Gestalteter Bericht mit allen Tabellen: drucken oder als PDF sichern', pg: 'Seite', t: 'Exportieren', close: 'Schließen', pdf: 'Zum Drucken oder als PDF sichern', xlsx: 'Ein Blatt pro Tabelle, für Excel oder Numbers', docx: 'Dokument mit den Tabellen, für Word oder Pages', csv: 'Für Excel, Numbers oder Google Tabellen', md: 'Text mit Tabellen, auch für Claude lesbar', empty: 'Noch nichts zu exportieren'},
    pt: {pdft: 'Relatório paginado com todas as tabelas: imprimir ou guardar em PDF', pg: 'Página', t: 'Exportar', close: 'Fechar', pdf: 'Para imprimir ou guardar em PDF', xlsx: 'Uma folha por tabela, para Excel ou Numbers', docx: 'Documento com as tabelas, para Word ou Pages', csv: 'Para Excel, Numbers ou Google Sheets', md: 'Texto com tabelas, legível também pelo Claude', empty: 'Ainda nada para exportar'},
    zh: {pdft: '包含所有表格的排版报告：打印或存为 PDF', pg: '页', t: '导出', close: '关闭', pdf: '打印或存为 PDF', xlsx: '每个表格一个工作表，适用于 Excel 或 Numbers', docx: '含表格的文档，适用于 Word 或 Pages', csv: '适用于 Excel、Numbers 或 Google 表格', md: '带表格的文本，Claude 也能读', empty: '暂无可导出的内容'},
  };
  const lang = () => (document.documentElement.lang || 'it').slice(0, 2);
  const tr = k => (L[lang()] || L.it)[k];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const safe = s => String(s || 'Cinema').replace(/[^\p{L}\p{N}]+/gu, '_').replace(/^_|_$/g, '') || 'Cinema';
  const num = v => typeof v === 'number' && isFinite(v);
  const show = v => v == null ? '' : num(v) ? v.toLocaleString(lang(), {useGrouping: 'always', maximumFractionDigits: 6}) : String(v); // 'always': anche 7.500 col punto, come 10.320

  // ---------- CSV: separatore e decimali come il foglio di calcolo della lingua ----------
  function csv(rows) {
    const comma = (1.5).toLocaleString(lang()).includes(','), sep = comma ? ';' : ',';
    const cell = v => { const s = num(v) ? String(v).replace('.', comma ? ',' : '.') : String(v ?? ''); return /[",;\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
    return '﻿' + rows.map(r => r.map(cell).join(sep)).join('\r\n');
  }

  // ---------- Markdown ----------
  function md(title, tables) {
    const c = v => show(v).replace(/\|/g, '\\|').replace(/\r?\n/g, '<br>');
    return `# ${title}\n` + tables.map(t => {
      const [h = [], ...b] = t.rows;
      return `\n## ${t.name}\n\n| ${h.map(c).join(' | ')} |\n| ${h.map(() => '---').join(' | ')} |\n` + b.map(r => `| ${h.map((_, i) => c(r[i])).join(' | ')} |`).join('\n') + '\n';
    }).join('');
  }

  // ---------- zip senza compressione (basta per xlsx e docx) ----------
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc32 = b => { let c = 0xffffffff; for (const x of b) c = CRC[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  function zip(files) {
    const enc = new TextEncoder(), parts = [], cen = []; let off = 0;
    for (const [name, text] of Object.entries(files)) {
      const n = enc.encode(name), d = enc.encode(text), crc = crc32(d);
      const h = new DataView(new ArrayBuffer(30)); h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x800, true);
      h.setUint16(10, 0, true); h.setUint16(12, 0x21, true); h.setUint32(14, crc, true); h.setUint32(18, d.length, true); h.setUint32(22, d.length, true); h.setUint16(26, n.length, true);
      const c = new DataView(new ArrayBuffer(46)); c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x800, true);
      c.setUint16(14, 0x21, true); c.setUint32(16, crc, true); c.setUint32(20, d.length, true); c.setUint32(24, d.length, true); c.setUint16(28, n.length, true); c.setUint32(42, off, true);
      parts.push(h, n, d); cen.push(c, n); off += 30 + n.length + d.length;
    }
    const size = cen.reduce((s, x) => s + x.byteLength, 0), e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, cen.length / 2, true); e.setUint16(10, cen.length / 2, true); e.setUint32(12, size, true); e.setUint32(16, off, true);
    return new Blob([...parts, ...cen, e]);
  }
  const x = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c])).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');
  const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';

  // ---------- Excel: una scheda per tabella, prima riga in grassetto, numeri come numeri ----------
  function xlsx(tables) {
    const col = i => { let s = ''; for (i++; i; i = (i - 1) / 26 | 0) s = String.fromCharCode(65 + (i - 1) % 26) + s; return s; };
    const used = new Set(), names = tables.map(t => { let n = String(t.name || 'Foglio').replace(/[\[\]:*?/\\]/g, ' ').slice(0, 31).trim() || 'Foglio', k = 2; while (used.has(n.toLowerCase())) n = n.slice(0, 28) + ' ' + k++; used.add(n.toLowerCase()); return n; });
    const f = {
      '[Content_Types].xml': XML + `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${tables.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`,
      '_rels/.rels': XML + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>',
      'xl/workbook.xml': XML + `<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${names.map((n, i) => `<sheet name="${x(n)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`,
      'xl/_rels/workbook.xml.rels': XML + `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${tables.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${tables.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`,
      'xl/styles.xml': XML + '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>',
    };
    tables.forEach((t, i) => {
      const w = (t.rows[0] || []).map((_, c) => Math.min(60, Math.max(8, ...t.rows.map(r => show(r[c]).length + 2))));
      f[`xl/worksheets/sheet${i + 1}.xml`] = XML + `<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>${w.length ? `<cols>${w.map((v, c) => `<col min="${c + 1}" max="${c + 1}" width="${v}" customWidth="1"/>`).join('')}</cols>` : ''}<sheetData>${t.rows.map((r, ri) => `<row r="${ri + 1}">${r.map((v, c) => {
        const ref = col(c) + (ri + 1), s = ri ? '' : ' s="1"';
        return num(v) ? `<c r="${ref}"${s}><v>${v}</v></c>` : v == null || v === '' ? '' : `<c r="${ref}" t="inlineStr"${s}><is><t xml:space="preserve">${x(v)}</t></is></c>`;
      }).join('')}</row>`).join('')}</sheetData></worksheet>`;
    });
    return zip(f);
  }

  // ---------- Word: titolo, poi ogni tabella col suo nome ----------
  function docx(title, tables) {
    const run = (t, o = '') => `<w:r>${o ? `<w:rPr>${o}</w:rPr>` : ''}<w:t xml:space="preserve">${x(t)}</w:t></w:r>`;
    const para = (t, o = '', sp = '') => `<w:p>${sp ? `<w:pPr>${sp}</w:pPr>` : ''}${String(t).split(/\r?\n/).map((l, i) => (i ? '<w:r><w:br/></w:r>' : '') + run(l, o)).join('')}</w:p>`;
    const B = '<w:tblBorders>' + ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(s => `<w:${s} w:val="single" w:sz="4" w:color="999999"/>`).join('') + '</w:tblBorders>';
    const table = rows => rows.length ? `<w:tbl><w:tblPr><w:tblW w:w="5000" w:type="pct"/>${B}<w:tblCellMar><w:left w:w="80" w:type="dxa"/><w:right w:w="80" w:type="dxa"/></w:tblCellMar></w:tblPr>${rows.map((r, ri) => `<w:tr>${ri ? '' : '<w:trPr><w:tblHeader/></w:trPr>'}${(rows[0] || r).map((_, c) => `<w:tc>${ri ? '' : '<w:tcPr><w:shd w:val="clear" w:color="auto" w:fill="EEEEEE"/></w:tcPr>'}${para(show(r[c]), ri ? '<w:sz w:val="18"/>' : '<w:b/><w:sz w:val="18"/>')}</w:tc>`).join('')}</w:tr>`).join('')}</w:tbl>` : '';
    const wide = tables.some(t => (t.rows[0] || []).length > 6);
    const body = para(title, '<w:b/><w:sz w:val="36"/>', '<w:spacing w:after="200"/>') + tables.map(t => para(t.name, '<w:b/><w:sz w:val="26"/>', '<w:spacing w:before="240" w:after="120"/>') + table(t.rows)).join('')
      + `<w:sectPr><w:pgSz w:w="${wide ? 16838 : 11906}" w:h="${wide ? 11906 : 16838}"${wide ? ' w:orient="landscape"' : ''}/><w:pgMar w:top="1000" w:right="900" w:bottom="1000" w:left="900" w:header="500" w:footer="500" w:gutter="0"/></w:sectPr>`;
    return zip({
      '[Content_Types].xml': XML + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
      '_rels/.rels': XML + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
      'word/document.xml': XML + `<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${body}</w:body></w:document>`,
    });
  }

  // ---------- PDF: un report impaginato dalle tabelle, stampato dalla pagina stessa (funziona anche su iPhone, dove la stampa di un iframe non va) ----------
  const BASE = new URL('.', document.currentScript?.src || location.href).href; // cartella assets/, per il carattere dei titoli
  const isTot = r => r.some(v => typeof v === 'string' && /^(sub)?tot|^gesamt|^zwischensumme|^小计|^总计|^netto|^net\b|^líquido|^neto/i.test(v.trim()));
  function pdf(title, tables, o = {}) {
    const cs = getComputedStyle(document.documentElement), acc = (cs.getPropertyValue('--a') || '#e8513a').trim();
    const wide = tables.some(t => (t.rows[0] || []).length > 6), app = o.app || document.title.split(' · ')[0];
    const when = new Date().toLocaleDateString(lang() === 'zh' ? 'zh-CN' : lang(), {day: 'numeric', month: 'long', year: 'numeric'});
    const fmt = (v, f) => !f ? show(v) : f.code ? String(v) : v.toLocaleString(lang(), {useGrouping: 'always', minimumFractionDigits: f.dec, maximumFractionDigits: f.dec});
    const cell = (v, h, f) => `<${h ? 'th' : 'td'}${num(v) ? ' class="n"' : ''}>${esc(num(v) ? fmt(v, f) : show(v)).replace(/\r?\n/g, '<br>')}</${h ? 'th' : 'td'}>`;
    const table = t => { const [h = [], ...b] = t.rows; let k = 0;
      // per colonna: i codici (conto, numero) senza separatore; gli altri numeri con lo stesso numero di decimali, così si leggono in colonna
      const grp = h.map((x, i) => { const v = b.map(r => r[i]).filter(num);
        return {code: /^(conto|account|cuenta|poste|konto|rubrica|科目|cod(ice)?|code|n\.?|#|n°)$/i.test(String(x).trim()), dec: Math.min(2, Math.max(0, ...v.map(n => (String(n).split('.')[1] || '').length)))}; });
      return `<section><h2>${esc(t.name)}<small>${b.filter(r => r.length).length}</small></h2><table><thead><tr>${h.map(v => cell(v, 1)).join('')}</tr></thead><tbody>${b.map(r => {
        if (!r.length || r.every(v => v === '' || v == null)) { k = 0; return `<tr class="gap"><td colspan="${h.length}"></td></tr>`; }
        return `<tr class="${isTot(r) ? 'tot' : k++ % 2 ? 'z' : ''}">${h.map((_, i) => cell(r[i], 0, grp[i])).join('')}</tr>`; }).join('')}</tbody></table></section>`; };
    const box = document.createElement('div'); box.id = 'cx-print';
    box.innerHTML = `<header><div class="rib">${['#efebe2', '#4fc4b8', '#7ccf6a', '#a98be8', '#f2c230', '#5aa6e8', '#f08a3a', '#ee7fb0', '#e8513a', '#b9b4aa'].map(c => `<i style="background:${c}"></i>`).join('')}</div>
      <p class="k">${esc(app)}</p><h1>${esc(title.startsWith(app + ' · ') ? title.slice(app.length + 3) : title)}</h1><p class="m">${esc(when)}</p></header>${tables.map(table).join('')}
      <footer>Cinema Production Studio · mariomele.github.io/cinema</footer>`;
    const st = document.createElement('style'); st.id = 'cx-print-css';
    st.textContent = `@font-face{font-family:CXB;src:url(${BASE}bc-700.woff2) format("woff2");font-weight:700}
#cx-print{display:none}
@media print{@page{size:A4 ${wide ? 'landscape' : 'portrait'};margin:12mm 11mm 14mm;@bottom-left{content:"${esc(title).replace(/"/g, '')}";font:8pt -apple-system,Helvetica,Arial,sans-serif;color:#777}@bottom-right{content:"${tr('pg')} " counter(page) " / " counter(pages);font:8pt -apple-system,Helvetica,Arial,sans-serif;color:#777}}
html,body{background:#fff!important;color:#111!important;height:auto!important;overflow:visible!important}
body>*:not(#cx-print){display:none!important}
#cx-print{display:block!important;font:9pt/1.35 -apple-system,BlinkMacSystemFont,"Segoe UI",Helvetica,Arial,sans-serif;color:#111;-webkit-print-color-adjust:exact;print-color-adjust:exact}
#cx-print header{margin:0 0 16pt;padding-bottom:10pt;border-bottom:2pt solid ${acc}}
#cx-print .rib{display:flex;height:4pt;margin-bottom:12pt}#cx-print .rib i{flex:1}
#cx-print .k{margin:0;font:700 10pt/1 CXB,"Arial Narrow",sans-serif;letter-spacing:.08em;text-transform:uppercase;color:${acc}}
#cx-print h1{margin:4pt 0 0;font:700 24pt/1 CXB,"Arial Narrow",sans-serif;text-transform:uppercase;letter-spacing:.01em}
#cx-print .m{margin:5pt 0 0;color:#666}
#cx-print section{margin:0 0 16pt}
#cx-print h2{margin:0 0 6pt;font:700 13pt/1 CXB,"Arial Narrow",sans-serif;text-transform:uppercase;letter-spacing:.03em;break-after:avoid;display:flex;gap:6pt;align-items:baseline}
#cx-print h2 small{font:600 8pt -apple-system,Helvetica,Arial,sans-serif;color:#888}
#cx-print table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}
#cx-print thead{display:table-header-group}
#cx-print th{text-align:left;font-weight:700;font-size:7.5pt;text-transform:uppercase;letter-spacing:.04em;color:#444;padding:4pt 5pt;border-bottom:1.2pt solid #111;vertical-align:bottom}
#cx-print td{padding:3.5pt 5pt;border-bottom:.5pt solid #ddd;vertical-align:top;overflow-wrap:anywhere}
#cx-print tr{break-inside:avoid}
#cx-print tr.z td{background:#f5f4f1}
#cx-print tr.tot td{font-weight:700;border-top:1pt solid #111;border-bottom:none;background:#fff}
#cx-print tr.gap td{border:none;padding:3pt}
#cx-print .n{text-align:right;white-space:nowrap}
#cx-print footer{margin-top:18pt;padding-top:6pt;border-top:.5pt solid #ccc;font-size:7.5pt;color:#888}}`;
    document.head.append(st); document.body.append(box);
    const done = () => { box.remove(); st.remove(); removeEventListener('afterprint', done); };
    addEventListener('afterprint', done);
    (document.fonts?.load('700 10pt CXB') || Promise.resolve()).catch(() => {}).finally(() => setTimeout(() => window.print(), 60));
  }

  // ---------- consegna: scarica il file ----------
  function save(name, data, type) {
    const blob = data instanceof Blob ? new Blob([data], {type}) : new Blob([data], {type: type + ';charset=utf-8'});
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  // ---------- il pannello «Esporta» ----------
  let dlg;
  function open(o) {
    if (!dlg) {
      dlg = document.createElement('dialog'); dlg.className = 'cx';
      const st = document.createElement('style');
      st.textContent = `.cx .cx-l{list-style:none;margin:14px 0 0;padding:0;display:grid;gap:8px}
.cx .cx-b{display:grid;grid-template-columns:116px minmax(0,1fr);gap:12px;align-items:center;width:100%;min-height:56px;padding:10px 14px;text-align:left;font:inherit;color:inherit;background:var(--s2,#24272b);border:1px solid var(--line,#33373c);border-radius:12px;cursor:pointer}
.cx .cx-b:hover{border-color:var(--ink,#f3f1ec)}.cx .cx-b:active{transform:translateY(1px)}.cx .cx-b:focus-visible{outline:2px solid var(--ink,#f3f1ec);outline-offset:2px}
.cx .cx-b b{font:700 20px/1 BC,"Arial Narrow",sans-serif;text-transform:uppercase;letter-spacing:.02em}
.cx .cx-b span{color:var(--mute,#9aa0a6);font-size:14.5px;line-height:1.3}
.cx .cx-f{display:flex;justify-content:flex-end;margin-top:14px}
.cx .cx-x{font:inherit;min-height:44px;padding:0 18px;border-radius:999px;border:1px solid var(--line,#33373c);background:transparent;color:inherit;cursor:pointer}
.cx .cx-e{color:var(--mute,#9aa0a6);margin:12px 0 0}`;
      document.head.append(st); document.body.append(dlg);
      dlg.addEventListener('click', e => { if (e.target === dlg || e.target.closest('.cx-x')) dlg.close(); });
    }
    const tables = (o.tables?.() || []).filter(t => t && t.rows && t.rows.length > 1);
    const title = o.title || o.name, base = safe(o.name || title);
    const items = [
      o.pdf && {label: 'PDF', note: tr('pdf'), run: o.pdf},
      tables.length && {label: o.pdf ? 'PDF report' : 'PDF', note: tr('pdft'), run: () => pdf(title, tables)},
      tables.length && {label: 'Excel', note: tr('xlsx'), run: () => save(base + '.xlsx', xlsx(tables), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')},
      tables.length && {label: 'Word', note: tr('docx'), run: () => save(base + '.docx', docx(title, tables), 'application/vnd.openxmlformats-officedocument.wordprocessingml.document')},
      tables.length && {label: 'CSV', note: tr('csv') + (tables.length > 1 ? ` · ${tables[0].name}` : ''), run: () => save(base + '.csv', csv(tables[0].rows), 'text/csv')},
      tables.length && {label: 'Markdown', note: tr('md'), run: () => save(base + '.md', md(title, tables), 'text/markdown')},
      ...(o.extra || []),
    ].filter(Boolean);
    dlg.innerHTML = `<h2>${esc(tr('t'))}</h2><p class="cx-e notr">${esc(title)}</p>${items.length ? `<ul class="cx-l">${items.map((it, i) => `<li><button type="button" class="cx-b" data-i="${i}"><b>${esc(it.label)}</b><span>${esc(it.note || '')}</span></button></li>`).join('')}</ul>` : `<p class="cx-e">${esc(tr('empty'))}</p>`}<div class="cx-f"><button type="button" class="cx-x">${esc(tr('close'))}</button></div>`;
    dlg.querySelectorAll('.cx-b').forEach(b => b.addEventListener('click', () => { const it = items[+b.dataset.i]; dlg.close(); setTimeout(() => it.run(), 50); }));
    dlg.showModal();
  }

  self.CinemaExport = {open, pdf, csv, md, xlsx, docx, zip, save, crc32};

  // self-check: CRC-32 noto, CSV con virgolette, Markdown con barra verticale
  console.assert(crc32(new TextEncoder().encode('123456789')) === 0xcbf43926, 'crc32');
  console.assert(csv([['a', 'b"c']]).endsWith('"b""c"'), 'csv quote');
  console.assert(md('T', [{name: 'N', rows: [['x'], ['a|b']]}]).includes('a\\|b'), 'md pipe');
})();
