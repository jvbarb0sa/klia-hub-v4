/* ============================================================
   xlsx-parser.js — leitor de proposta KL Engenharia no navegador
   Descompacta o .xlsx (zip + deflate-raw), lê sharedStrings e a
   primeira planilha, e extrai o cabeçalho + a PLANILHA ORÇAMENTÁRIA
   (itens A1..An com QTD, descrição, sub-itens e valores).
   Sem dependências externas. Exposto como window.parseKLProposta(file).
   ============================================================ */
(function () {
  const rU16 = (a, o) => a[o] | (a[o + 1] << 8);
  const rU32 = (a, o) => (a[o] | (a[o + 1] << 8) | (a[o + 2] << 16) | (a[o + 3] << 24)) >>> 0;

  function decodeXmlText(s) {
    return s
      .replace(/<[^>]+>/g, '')
      .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"').replace(/&apos;/g, "'")
      .replace(/&#10;/g, ' ').replace(/&#13;/g, ' ')
      .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
      .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(parseInt(d, 10)));
  }

  async function unzip(buf) {
    let eocd = -1;
    for (let i = buf.length - 22; i >= 0; i--) { if (rU32(buf, i) === 0x06054b50) { eocd = i; break; } }
    if (eocd < 0) throw new Error('Arquivo .xlsx inválido (EOCD não encontrado).');
    const cdOffset = rU32(buf, eocd + 16), cdCount = rU16(buf, eocd + 10);
    let p = cdOffset; const entries = {};
    for (let i = 0; i < cdCount; i++) {
      const nameLen = rU16(buf, p + 28), extraLen = rU16(buf, p + 30), commentLen = rU16(buf, p + 32);
      const localOffset = rU32(buf, p + 42);
      const name = new TextDecoder().decode(buf.slice(p + 46, p + 46 + nameLen));
      entries[name] = localOffset;
      p += 46 + nameLen + extraLen + commentLen;
    }
    async function read(name) {
      if (!(name in entries)) return null;
      const lo = entries[name];
      const nameLen = rU16(buf, lo + 26), extraLen = rU16(buf, lo + 28);
      const method = rU16(buf, lo + 8), compSize = rU32(buf, lo + 18);
      const start = lo + 30 + nameLen + extraLen;
      const comp = buf.slice(start, start + compSize);
      if (method === 0) return new TextDecoder().decode(comp);
      const ds = new DecompressionStream('deflate-raw');
      return await new Response(new Blob([comp]).stream().pipeThrough(ds)).text();
    }
    return { entries, read };
  }

  function parseSharedStrings(xml) {
    if (!xml) return [];
    return [...xml.matchAll(/<si>([\s\S]*?)<\/si>/g)].map(m => {
      const parts = [...m[1].matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map(x => x[1]);
      return decodeXmlText(parts.join(''));
    });
  }

  function colLetters(ref) { return (ref.match(/^[A-Z]+/) || [''])[0]; }

  function parseSheet(xml, shared) {
    const rows = {};
    for (const rm of xml.matchAll(/<row[^>]*\sr="(\d+)"[^>]*>([\s\S]*?)<\/row>/g)) {
      const rIdx = parseInt(rm[1]);
      const cells = {};
      for (const cm of rm[2].matchAll(/<c\s+r="([A-Z]+\d+)"((?:[^>]*?))(?:\/>|>([\s\S]*?)<\/c>)/g)) {
        const ref = cm[1], attrs = cm[2] || '', inner = cm[3] || '';
        const tMatch = attrs.match(/\st="([^"]*)"/);
        const type = tMatch ? tMatch[1] : 'n';
        let val = null;
        if (type === 'inlineStr') {
          const im = inner.match(/<t[^>]*>([\s\S]*?)<\/t>/);
          val = im ? decodeXmlText(im[1]) : '';
        } else {
          const vm = inner.match(/<v>([\s\S]*?)<\/v>/);
          if (vm) {
            const raw = vm[1];
            val = type === 's' ? (shared[parseInt(raw)] ?? '') : decodeXmlText(raw);
          }
        }
        if (val != null) cells[colLetters(ref)] = typeof val === 'string' ? val.trim() : val;
      }
      rows[rIdx] = cells;
    }
    return rows;
  }

  function toNum(v) {
    if (v == null || v === '') return null;
    if (typeof v === 'number') return v;
    const s = String(v).replace(/[R$\s]/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.');
    const n = parseFloat(s);
    return isNaN(n) ? null : n;
  }

  // localiza o valor de um rótulo (ex.: "A/C.:") na coluna A, devolve coluna C da mesma linha
  function findLabel(rows, label) {
    for (const k of Object.keys(rows)) {
      const c = rows[k];
      if (c.A && c.A.toUpperCase().startsWith(label.toUpperCase())) return c;
    }
    return null;
  }

  function parseKLProposta(file) {
    return file.arrayBuffer().then(async (ab) => {
      const buf = new Uint8Array(ab);
      const zip = await unzip(buf);
      const shared = parseSharedStrings(await zip.read('xl/sharedStrings.xml'));
      // descobre a primeira planilha
      let sheetName = 'xl/worksheets/sheet1.xml';
      if (!(sheetName in zip.entries)) {
        const any = Object.keys(zip.entries).find(n => /^xl\/worksheets\/sheet\d+\.xml$/.test(n));
        if (any) sheetName = any;
      }
      const rows = parseSheet(await zip.read(sheetName), shared);
      const idxs = Object.keys(rows).map(Number).sort((a, b) => a - b);

      // ---- cabeçalho ----
      const head = {};
      const cli = findLabel(rows, 'À'); if (cli) head.destinatario = cli.C || '';
      const ac = findLabel(rows, 'A/C'); if (ac) head.ac = ac.C || '';
      const obra = findLabel(rows, 'OBRA'); if (obra) head.obra = obra.C || '';
      const cnpj = findLabel(rows, 'CNPJ'); if (cnpj) head.cnpj = cnpj.C || '';
      // nº proposta: célula logo abaixo do rótulo "N° Proposta"
      for (const k of idxs) {
        const c = rows[k];
        for (const col of Object.keys(c)) {
          if (typeof c[col] === 'string' && /N[°º]?\s*Proposta/i.test(c[col])) {
            const below = rows[k + 1];
            if (below && below[col]) head.proposta = String(below[col]);
          }
          if (typeof c[col] === 'string' && /^DATA:?$/i.test(c[col].trim())) {
            // data costuma estar à direita do rótulo
            const cols = Object.keys(c).sort();
            const ni = cols.indexOf(col);
            if (ni >= 0 && cols[ni + 1]) head.data = c[cols[ni + 1]];
          }
        }
      }

      // ---- localizar início da tabela (linha ITEM / QTD / DESCRIMINAÇÃO) ----
      let headerRow = -1;
      for (const k of idxs) {
        const c = rows[k];
        const vals = Object.values(c).map(v => String(v).toUpperCase());
        if (vals.some(v => v === 'ITEM') && vals.some(v => v.startsWith('QTD')) &&
            vals.some(v => v.includes('DESCRIMINA') || v.includes('DESCRIÇÃO') || v.includes('DESCRICAO') || v.includes('MATERIAL'))) {
          headerRow = k; break;
        }
      }

      const quadros = [];
      let totalLido = null;
      if (headerRow > 0) {
        let current = null;
        for (const k of idxs) {
          if (k <= headerRow) continue;
          const c = rows[k];
          const A = c.A != null ? String(c.A).trim() : '';
          const B = c.B != null ? String(c.B).trim() : '';
          const C = c.C != null ? String(c.C).trim() : '';
          const E = c.E, F = c.F;

          // fim da planilha: linha de TOTAL ou início das cláusulas
          const joined = (A + ' ' + C).toUpperCase();
          if (/^CLAUSULA|^CLÁUSULA/.test(A.toUpperCase())) break;
          const totalCell = Object.values(c).find(v => typeof v === 'string' && /TOTAL\s*:/.test(v));
          if (totalCell) {
            const cols = Object.keys(c).sort();
            for (const col of cols) { const n = toNum(c[col]); if (n != null) totalLido = n; }
            // não quebra ainda; pode haver linhas seguintes, mas geralmente é o fim
            continue;
          }

          const isMainItem = A && /^[A-Z]?\d+[A-Za-z]?$/.test(A.replace(/\s/g, ''));
          if (isMainItem) {
            const unit = toNum(E);
            const tot = toNum(F);
            const qtd = toNum(B) || 1;
            current = {
              id: A,
              codigo: C || `Item ${A}`,
              qtd,
              valorUnit: unit,
              valorTotal: tot != null ? tot : (unit != null ? unit * qtd : null),
              materiais: [],
              detalhado: false,
            };
            quadros.push(current);
          } else if (current && C) {
            // sub-item / componente do quadro
            if (/^[_\s]*$/.test(C)) continue;
            const m = C.match(/^(\d{1,3})\s*[-–]\s*(.+)$/);
            if (m) {
              current.materiais.push({ qtd: parseInt(m[1]), descricao: m[2].trim() });
            } else if (!/:$/.test(C)) {
              current.materiais.push({ qtd: 1, descricao: C });
            } else {
              // linha terminando em ":" é um rótulo de composição — anexa à descrição
              current.codigo = current.codigo ? current.codigo : C;
            }
            if (current.materiais.length) current.detalhado = true;
          }
        }
      }

      const somaItens = quadros.reduce((s, q) => s + (q.valorTotal || 0), 0);
      const valorNum = totalLido != null ? totalLido : somaItens;
      const totalSub = quadros.reduce((s, q) => s + q.materiais.length, 0);

      return {
        ok: quadros.length > 0,
        fileName: file.name,
        fileSize: file.size,
        obra: {
          proposta: head.proposta || (file.name.match(/(\d{2,4})/) || [])[1] || '—',
          cliente: head.destinatario || head.ac || '—',
          ac: head.ac || '',
          obra: head.obra || '—',
          cnpj: head.cnpj || '',
          data: head.data || '',
          valorNum,
          valorTotal: 'R$ ' + valorNum.toLocaleString('pt-BR', { minimumFractionDigits: 2 }),
          totalItens: quadros.length,
          totalSubitens: totalSub,
        },
        quadros,
      };
    });
  }

  window.parseKLProposta = parseKLProposta;

  /* ============================================================
     Normalização: proposta lida → dataset no formato do KL Control
     (Obra + Quadros + Materiais prontos para Obra/Compras/Estoque).
     Item recém-importado = nada em estoque/reservado → "Faltando".
     ============================================================ */
  const STOP = new Set(['DE', 'DA', 'DO', 'DOS', 'DAS', 'COM', 'PARA', 'CONFORME', 'PROJETO', 'E', 'A', 'O', 'C', 'P']);

  function deburr(s) { return (s || '').toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }

  function shortCode(desc) {
    const toks = (deburr(desc).match(/[A-Z0-9]+/g) || []).filter(t => !STOP.has(t));
    return (toks.slice(0, 4).join('-') || 'ITEM').slice(0, 24);
  }

  function tipoComponente(desc) {
    const d = deburr(desc);
    if (/^(CAIXA|COLUNA|QUADRO|GABINETE|MUFLA|CX)\b/.test(d)) return 'Caixa';
    if (/\bDISJ|DISJUNTOR/.test(d)) return 'Disjuntor';
    if (/\bDPS\b/.test(d)) return 'DPS';
    if (/BARRAMENTO|\bBARRA\b|BNH|FNH/.test(d)) return 'Barramento';
    if (/BOMBA/.test(d)) return 'Bomba';
    if (/CABO|FIO|FIACAO|CONDUTOR|KIT/.test(d)) return 'Kit fiação';
    if (/CONTATOR|RELE|BOBINA|TC\b|TRAFO|TRANSFORMADOR|PROTEC/.test(d)) return 'Proteção';
    if (/CAIXA|COLUNA|QUADRO|MUFLA|\bCX\b|GABINETE|POLI/.test(d)) return 'Caixa';
    return 'Acessório';
  }

  function fabricantePor(tipo) {
    switch (tipo) {
      case 'Disjuntor': case 'DPS': case 'Proteção': return 'WEG / ABB';
      case 'Caixa': return 'Cemar / KL';
      case 'Barramento': return 'KL';
      case 'Bomba': return 'Schneider';
      case 'Kit fiação': return 'Prysmian / KL';
      default: return 'A definir';
    }
  }

  function tipoQuadro(codigo) {
    const d = deburr(codigo);
    if (/TTA/.test(d)) return 'Conjunto TTA';
    if (/MEDIC|MEDIÇÃO|CJM|TR\b/.test(d)) return 'Conjunto de medição';
    if (/INCEND/.test(d)) return 'Quadro de incêndio';
    if (/QGE|QDG|QGBT|QGBE|\bQD\b|QUADRO|\bQ[A-Z]+-/.test(d)) return 'Quadro de Distribuição';
    return 'Quadro elétrico';
  }

  function shortObra(parsed) {
    const obraTxt = parsed.obra.obra && parsed.obra.obra !== '—' ? parsed.obra.obra : '';
    const chunks = obraTxt.split(/[-–•·]/).map(s => s.trim()).filter(Boolean);
    for (const c of chunks) {
      if (/[A-Za-zÀ-ÿ]{3,}/.test(c) && c.length <= 24) return c.toUpperCase();
    }
    const cli = (parsed.obra.cliente || '').replace(/\b(LTDA|S\.?A\.?|EIRELI|ME|EPP|INCORPORA[ÇC][AÃ]O|INCORPORADORA|EMPREENDIMENTOS|IMOBILI[ÁA]RIOS?|CONSTRUTORA|ENGENHARIA|PARTICIPA[ÇC][OÕ]ES)\b/gi, '').trim();
    const w = cli.split(/\s+/).filter(Boolean).slice(0, 2).join(' ');
    return (w || cli || 'PROPOSTA ' + parsed.obra.proposta).toUpperCase().slice(0, 24);
  }

  function klPropostaToDataset(parsed) {
    const quadros = parsed.quadros.map(q => {
      const fator = q.qtd || 1;
      // funde componentes idênticos dentro do mesmo quadro
      const byCode = {};
      (q.materiais || []).forEach(m => {
        const code = shortCode(m.descricao);
        const tipo = tipoComponente(m.descricao);
        if (!byCode[code]) {
          byCode[code] = {
            codigo: code, descricao: m.descricao, fabricante: fabricantePor(tipo), tipo,
            necessaria: 0, estoque: 0, reservado: 0, comprado: 0, prazo: null, status: 'faltando', baixa: false,
          };
        }
        byCode[code].necessaria += (m.qtd || 1) * fator;
      });
      const materiais = Object.values(byCode);
      // Item sem sub-itens (proposta simples): o próprio item é o componente comprável.
      if (materiais.length === 0 && q.codigo && !/:$/.test(q.codigo.trim())) {
        const tipo = tipoComponente(q.codigo);
        materiais.push({
          codigo: shortCode(q.codigo), descricao: q.codigo, fabricante: fabricantePor(tipo), tipo,
          necessaria: q.qtd || 1, estoque: 0, reservado: 0, comprado: 0, prazo: null, status: 'faltando', baixa: false,
        });
      }
      const tipo = tipoQuadro(q.codigo);
      return {
        id: q.id,
        codigo: q.codigo,
        tipo,
        qtd: q.qtd || 1,
        valorUnit: q.valorUnit,
        valorTotal: q.valorTotal,
        norma: /TTA|61439/.test(deburr(q.codigo)) ? 'NBR IEC 61439-1/3' : null,
        caixa: null,
        detalhado: materiais.length > 0,
        materiais,
      };
    });

    const o = parsed.obra;
    const codigo = shortObra(parsed);
    const obra = {
      proposta: o.proposta,
      codigo,
      nome: codigo + ' — Montagem de quadros elétricos',
      cliente: o.cliente,
      contato: o.ac ? ('A/C ' + o.ac) : (o.cnpj ? ('CNPJ ' + o.cnpj) : 'Contato a confirmar'),
      engResp: 'Engº Marcelo Lessa · CREA 17002/D-DF',
      valorTotal: o.valorTotal,
      valorNum: o.valorNum,
      percMaterial: 35,
      prazo: 'Conforme proposta',
      totalItens: quadros.length,
      local: o.obra && o.obra !== '—' ? o.obra : 'Brasília · DF',
      responsavel: 'Bancada KL · ADE',
      data: o.data || '',
    };
    return { obra, quadros };
  }

  window.klPropostaToDataset = klPropostaToDataset;
})();
