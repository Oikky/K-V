/* Formulário de uma opção de voo: os campos da página de voo do documento antigo, na ordem em que aparecem no resumo escrito.
   Usado na tela de pesquisa (telas/orcamento.js) e na barra da extensão (barra.js), pra as duas ficarem sempre iguais.
   KVOpcao.html(trecho, valores, { dia }) desenha; KVOpcao.ler(raiz) pega o que está nos campos;
   KVOpcao.montar(valores, trecho) confere e devolve { erros, dados } no formato da ação op.salvar (sem orcamento e trecho);
   KVOpcao.deOpcao(opção) transforma uma opção gravada nos valores do formulário (editar, duplicar). */
(function () {
  const O = KVOrc, esc = O.esc;
  const DESTAQUES = ['‼️Opção mais barata‼️', '‼️Opção a noite‼️', '‼️Outra opção de volta‼️', '‼️Volta indisponível em milhas‼️', '‼️Voo indisponível‼️', '‼️Taxa total ida e volta‼️'];
  const CABINES = ['Econômica', 'Premium Economy', 'Executiva', 'Primeira classe'];
  // só sugestões; dá pra escrever qualquer nome
  const CONSOLIDADORAS = ['Rextur Advance', 'Flytour', 'Confiança', 'Esferatur'];
  const CIAS = ['Latam', 'GOL', 'Azul', 'TAP', 'KLM', 'Air France', 'Iberia', 'American', 'Delta', 'United', 'Copa', 'Avianca'];
  const COM_DINHEIRO = ['TudoAzul', 'Interline']; // sites que vendem pontos + dinheiro (igual a src/misturas.js)
  const eDinheiro = (s) => O.site(s).forma === 'dinheiro';
  const campo = (id, rotulo, html, cls = '') => `<div class="campo ${cls}"><label for="${id}">${rotulo}</label>${html}</div>`;
  const entrada = (f, attrs, valor) => `<input id="f-${f}" data-f="${f}" ${attrs} value="${esc(valor ?? '')}">`;

  // idas da consolidadora em que a volta do trecho ti pode estar incluída: trechos antes, do mesmo roteiro (menos = a que está sendo editada)
  const idasPara = (o, ti, menos) => (o.opcoes || []).filter((x) => x.site === 'Consolidadora' && !x.inclusa_em && x.id !== menos && x.trecho < ti
    && (o.trechos[x.trecho].roteiro || 0) === (o.trechos[ti].roteiro || 0));
  const idaTxt = (x) => `${O.dataCurta(x.data)} ${x.sai}${x.consolidadora ? ` · ${x.consolidadora}` : ''} · ${O.fmt.brl(x.preco)}`;

  // consolidadora: o trecho aberto e o par dele (roteiro com só ida e volta) → [índice da ida, da volta]; senão null
  const parDe = (o, ti) => { const r = o.trechos[ti].roteiro || 0, l = o.trechos.map((x, i) => i).filter((i) => (o.trechos[i].roteiro || 0) === r); return l.length === 2 ? l : null; };
  const junto = (r, par) => !!par && r.site === 'Consolidadora' && r.junto !== false;
  const PERNA = ['data', 'de', 'para', 'sai', 'chega', 'depois', 'duracao', 'voo', 'malaMao', 'bagagem', 'cabine', 'escalasOnde'];

  // escalas com local e tempo; pre = '' (formulário de um voo) ou 'p0.' / 'p1.' (ida / volta juntas)
  const escHtml = (escalas, pre) => `<h3 class="form-grupo">Escalas <span>${escalas.length ? `${escalas.length} escala${escalas.length > 1 ? 's' : ''}` : 'voo direto'}</span></h3>
      ${escalas.map(([l, tm], i) => `<div class="esc-linha">${campo(`f-${pre}el${i}`, `Escala ${i + 1}`, `<input id="f-${pre}el${i}" data-esc="${pre}${i}" data-q="l" placeholder="CGH ou São Paulo CGH" value="${esc(l)}">`)}
        ${campo(`f-${pre}et${i}`, 'Tempo', `<input id="f-${pre}et${i}" data-esc="${pre}${i}" data-q="t" placeholder="1h30m" value="${esc(tm)}">`)}
        <button type="button" class="btn icone" data-tira-esc="${pre}${i}" aria-label="Tirar a escala ${i + 1}"><i data-lucide="x"></i></button></div>`).join('')}
      ${escalas.length < 3 ? `<button type="button" class="btn" data-poe-esc="${pre}"><i data-lucide="plus"></i>Escala</button>` : ''}`;
  const malasHtml = (r, pre) => `<div class="duas">${campo(`f-${pre}mao`, 'Mala de mão', `<select id="f-${pre}mao" data-f="${pre}malaMao">${[['1', 'Inclusa'], ['0', 'Não inclusa'], ['', 'Não sei']].map(([v, n]) => `<option value="${v}" ${String(r.malaMao ?? '1') === v ? 'selected' : ''}>${n}</option>`).join('')}</select>`)}
        ${campo(`f-${pre}bagagem`, 'Mala despachada', `<select id="f-${pre}bagagem" data-f="${pre}bagagem">${[0, 1, 2, 3].map((n) => `<option value="${n}" ${+(r.bagagem || 0) === n ? 'selected' : ''}>${n ? `${n} inclusa${n > 1 ? 's' : ''}` : 'Não inclusa'}</option>`).join('')}</select>`)}</div>`;
  const cabineSel = (r, pre) => `<select id="f-${pre}cabine" data-f="${pre}cabine">${CABINES.map((c) => `<option ${c === (r.cabine || CABINES[0]) ? 'selected' : ''}>${c}</option>`).join('')}</select>`;
  const depoisSel = (dia, depois, pre) => { const d0 = (n) => { const d = new Date(dia + 'T12:00:00'); d.setDate(d.getDate() + n); return O.dataCurta(O.isoDia(d)); };
    return `<select id="f-${pre}depois" data-f="${pre}depois">${[0, 1, 2, 3].map((n) => `<option value="${n}" ${n === +(depois || 0) ? 'selected' : ''}>${n ? `${d0(n)} (+${n})` : 'Mesmo dia'}</option>`).join('')}</select>`; };
  const anotacoes = (r) => `<h3 class="form-grupo">Anotações</h3>
      ${campo('f-destaque', 'Destaque', entrada('destaque', 'list="l-destaques" placeholder="‼️Opção mais barata‼️" autocomplete="off"', r.destaque))}
      <datalist id="l-destaques">${DESTAQUES.map((d) => `<option value="${d}">`).join('')}</datalist>
      ${campo('f-obs', 'Observações', `<textarea id="f-obs" data-f="obs" rows="3" placeholder="Ex.: taxa total pra 4 pessoas">${esc(r.obs || '')}</textarea>`)}
      ${campo('f-link', 'Link do preço', entrada('link', 'placeholder="Colar link"', r.link))}`;
  const siteSel = (s) => `<select id="f-site" data-f="site">${[['Milhas', 'pontos'], ['Dinheiro', 'dinheiro']].map(([g, f]) => `<optgroup label="${g}">${O.sites.filter((x) => x.forma === f && (x.id !== 'Skyscanner' || x.id === s)).map((x) => `<option ${x.id === s ? 'selected' : ''}>${x.id}</option>`).join('')}</optgroup>`).join('')}</select>`;
  const consHtml = (r) => `${campo('f-consolidadora', 'Qual consolidadora', entrada('consolidadora', 'placeholder="Rextur, Flytour…" list="l-cons" autocomplete="off"', r.consolidadora))}<datalist id="l-cons">${CONSOLIDADORAS.map((c) => `<option value="${c}">`).join('')}</datalist>`;
  const juntoHtml = (r) => `<label class="junto"><input type="checkbox" data-f="junto" ${r.junto !== false ? 'checked' : ''}><span><b>Ida e volta juntas</b><small>${r.junto !== false ? 'Os dois voos são salvos de uma vez, com o preço final do site' : 'Só este trecho'}</small></span></label>`;

  // valores de uma perna (k = 0 ida, 1 volta): o que já foi escrito nela; a perna do trecho aberto começa com o que estava no formulário de um voo
  const pernaDe = (r, k, aberta, t) => { const v = {}; PERNA.forEach((c) => { v[c] = r[`p${k}.${c}`] ?? (aberta ? r[c] : undefined); });
    v.data = v.data || t.data; v.de = v.de || lugarEscala(t.de); v.para = v.para || lugarEscala(t.para); v.escalasOnde = v.escalasOnde || []; return v; };
  // versão escolhida pela pesquisa ("igual ao site"): uma caixa por voo, na ordem do trecho aberto, com tudo à vista; o preço final no fim
  function htmlPar(r, o, par, ti) {
    const ordem = par[0] === ti ? [0, 1] : [1, 0];
    const perna = (k) => { const t = o.trechos[par[k]], p = pernaDe(r, k, par[k] === ti, t), pre = `p${k}.`, ent = (c, attrs) => `<input id="f-p${k}-${c}" data-f="${pre}${c}" ${attrs} value="${esc(p[c] ?? '')}">`;
      return `<section class="perna"><h3 class="form-grupo"><i data-lucide="${k ? 'plane-landing' : 'plane-takeoff'}"></i>${k ? 'Volta' : 'Ida'} <span>${esc(t.de)} → ${esc(t.para)}${par[k] !== ti ? ' · cria sozinha no outro trecho' : ''}</span></h3>
        <div class="duas">${campo(`f-p${k}-data`, 'Dia', ent('data', 'type="date"'))}${campo(`f-p${k}-depois`, 'Chega no dia', depoisSel(p.data, p.depois, pre))}</div>
        <div class="duas">${campo(`f-p${k}-de`, 'Sai de', ent('de', ''))}${campo(`f-p${k}-para`, 'Chega em', ent('para', ''))}</div>
        <div class="tres">${campo(`f-p${k}-sai`, 'Saída', ent('sai', 'inputmode="numeric" placeholder="15:35"'))}${campo(`f-p${k}-chega`, 'Chegada', ent('chega', 'inputmode="numeric" placeholder="21:50"'))}${campo(`f-p${k}-duracao`, 'Duração', ent('duracao', 'placeholder="6h15m"'))}</div>
        ${escHtml(p.escalasOnde, pre)}
        ${malasHtml(p, pre)}
        <div class="duas">${campo(`f-p${k}-cabine`, 'Cabine', cabineSel(p, pre))}${campo(`f-p${k}-voo`, 'Voo <span class="opc">opcional</span>', ent('voo', 'placeholder="AD 4512"'))}</div></section>`; };
    return `<h3 class="form-grupo">Voo</h3>
      <div class="duas">${campo('f-site', 'Site', siteSel('Consolidadora'))}${consHtml(r)}</div>
      ${juntoHtml(r)}
      ${campo('f-cia', 'Companhia aérea <span class="opc">a mesma nos dois</span>', entrada('cia', 'placeholder="Latam, GOL, Azul…" list="l-cias" autocomplete="off"', r.cia))}
      <datalist id="l-cias">${CIAS.map((c) => `<option value="${c}">`).join('')}</datalist>
      ${ordem.map(perna).join('')}
      <h3 class="form-grupo">Preço final <span>ida e volta, de todos os passageiros</span></h3>
      ${campo('f-preco', 'O "Preço final" do site, com taxas', entrada('preco', 'inputmode="decimal" placeholder="R$"', r.preco))}
      ${anotacoes(r)}`;
  }

  function html(t, r = {}, { dia: diaPadrao, idas = [], o, ti, editando } = {}) {
    const s = r.site || 'Smiles', din = eDinheiro(s);
    const par = o && !editando ? parDe(o, ti) : null;
    if (junto(r, par)) return htmlPar(r, o, par, ti);
    const dia = r.data || diaPadrao || t.data, depois = +(r.depois || 0);
    const escalas = r.escalasOnde || [];
    if (COM_DINHEIRO.includes(s)) queueMicrotask(atualizarCmps); // quem chamou põe o HTML na tela agora; o resultado entra em seguida
    return `<h3 class="form-grupo">Voo</h3>
      <div class="duas">${campo('f-site', 'Site', siteSel(s))}
        ${campo('f-data', 'Dia', entrada('data', 'type="date"', dia))}</div>
      ${s === 'Consolidadora' ? consHtml(r) : ''}
      ${s === 'Consolidadora' && par ? juntoHtml(r) : ''}
      <div class="duas">${campo('f-cia', 'Companhia aérea', entrada('cia', 'placeholder="Latam, GOL, Azul…" list="l-cias" autocomplete="off"', r.cia))}${campo('f-voo', 'Voo', entrada('voo', 'placeholder="LA 8084"', r.voo))}</div>
      <datalist id="l-cias">${CIAS.map((c) => `<option value="${c}">`).join('')}</datalist>
      <div class="duas">${campo('f-de', 'Sai de', entrada('de', `placeholder="${esc(lugarEscala(t.de))}"`, r.de || lugarEscala(t.de)))}${campo('f-para', 'Chega em', entrada('para', `placeholder="${esc(lugarEscala(t.para))}"`, r.para || lugarEscala(t.para)))}</div>
      ${campo('f-cabine', 'Cabine', cabineSel(r, ''))}
      <div class="duas">${campo('f-sai', 'Horário de saída', entrada('sai', 'inputmode="numeric" placeholder="07:40"', r.sai))}${campo('f-chega', 'Horário de chegada', entrada('chega', 'inputmode="numeric" placeholder="19:10"', r.chega))}</div>
      <div class="duas">${campo('f-depois', 'Chega no dia', depoisSel(dia, depois, ''))}
        ${campo('f-duracao', 'Tempo de viagem', entrada('duracao', 'placeholder="7h10m"', r.duracao))}</div>
      ${escHtml(escalas, '')}
      <h3 class="form-grupo">Malas</h3>
      ${malasHtml(r, '')}
      <h3 class="form-grupo">${s === 'Consolidadora' ? 'Valor, de todos os passageiros' : 'Valores, por pessoa'}</h3>
      ${s === 'Consolidadora' && idas.length ? campo('f-inclusa', 'O valor desta volta', `<select id="f-inclusa" data-f="inclusaEm" data-combo="nao"><option value="">Tem valor próprio</option>${idas.map((x) => `<option value="${x.id}" ${String(r.inclusaEm || '') === String(x.id) ? 'selected' : ''}>Já está no valor da ida: ${esc(idaTxt(x))}</option>`).join('')}</select>`) : ''}
      ${din && s === 'Consolidadora' && r.inclusaEm && idas.some((x) => String(x.id) === String(r.inclusaEm)) ? '<p class="ajuda">A volta vai junto com essa ida na proposta, sem valor separado.</p>'
        : din ? campo('f-preco', s === 'Consolidadora' ? 'Valor total, com taxas' : 'Preço em dinheiro', entrada('preco', 'inputmode="decimal" placeholder="R$"', r.preco))
        : COM_DINHEIRO.includes(s) ? `<div class="cmp" data-site="${s}" data-pag="${o ? O.pagantes(o) : 1}">${cmpHtml({ ...r, site: s })}</div>
        ${campo('f-mmala', 'Milhas com mala despachada', entrada('milhasMala', 'inputmode="numeric" placeholder="Se o site cobra a mala à parte"', r.milhasMala))}`
        : `<div class="duas">${campo('f-milhas', 'Milhas', entrada('milhas', 'inputmode="numeric" placeholder="45.000"', r.milhas))}${campo('f-taxa', 'Taxa <span class="opc">pode pôr depois</span>', entrada('taxa', 'inputmode="decimal" placeholder="R$"', r.taxa))}</div>
        ${campo('f-mmala', 'Milhas com mala despachada', entrada('milhasMala', 'inputmode="numeric" placeholder="Se o site cobra a mala à parte"', r.milhasMala))}`}
      ${anotacoes(r)}`;
  }

  function ler(raiz) {
    const v = {};
    raiz.querySelectorAll('[data-f]').forEach((el) => { v[el.dataset.f] = el.type === 'checkbox' ? el.checked : el.value; });
    // escalas: data-esc="0" (um voo) ou "p1.0" (volta, nas duas juntas)
    v.escalasOnde = [];
    raiz.querySelectorAll('[data-f$="data"]').forEach((el) => { const pre = el.dataset.f.slice(0, -4); v[`${pre}escalasOnde`] = []; });
    raiz.querySelectorAll('[data-esc][data-q="l"]').forEach((el) => { const pre = el.dataset.esc.replace(/\d+$/, '');
      (v[`${pre}escalasOnde`] = v[`${pre}escalasOnde`] || []).push([el.value, (raiz.querySelector(`[data-esc="${el.dataset.esc}"][data-q="t"]`) || {}).value || '']); });
    return v;
  }

  const lerNum = (t) => { const n = +String(t || '').replace(/[^\d,.]/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.'); return isFinite(n) && n > 0 ? n : null; };
  const hora = (t) => { const mais = /\+/.test(t); const d = String(t || '').replace(/\D/g, '').slice(0, 4); if (d.length < 3) return null; const h = d.length === 3 ? '0' + d[0] : d.slice(0, 2), m = d.slice(-2); if (+h > 23 || +m > 59) return null; return `${h}:${m}${mais ? ' +1' : ''}`; };
  // "0215", "215" ou "2:15" → "2h15m"; o que já vem escrito ("2h", "16 hrs 41 min") fica como está
  const tempo = (t) => { const x = String(t || '').trim(); const m = /^(\d{1,2})[:h]?(\d{2})$/.exec(x); return m ? `${+m[1]}h${m[2]}m` : x; };
  // "cgh" → "São Paulo CGH"; texto livre fica como está
  const lugarEscala = (l) => { const x = String(l || '').trim(); if (!/^[a-z]{3}$/i.test(x)) return x; const c = x.toUpperCase(), n = O.cidadeCurta(c); return n === c ? c : `${n} ${c}`; };

  function montar(v, t) {
    const din = eDinheiro(v.site), erros = [];
    const sai = hora(v.sai), chegaH = hora(v.chega);
    // "06:10+" no horário ainda vale como dia seguinte
    const depois = Math.max(+v.depois || 0, chegaH && chegaH.endsWith('+1') ? 1 : 0);
    const chega = chegaH && `${chegaH.replace(' +1', '')}${depois ? ` +${depois}` : ''}`;
    const milhasMala = lerNum(v.milhasMala), milhas = lerNum(v.milhas);
    // nome livre ("São Paulo GRU"); sigla sozinha vira "Cidade SIGLA"
    const de = lugarEscala(v.de).slice(0, 60), para = lugarEscala(v.para).slice(0, 60);
    // taxa pode ser zero (emissão sem taxa) ou ficar vazia pra pôr depois (Azul e Smiles só mostram no fim)
    const taxa = String(v.taxa || '').trim() === '0' ? 0 : O.lerReais(v.taxa), preco = O.lerReais(v.preco);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(v.data || '')) erros.push('data');
    if (!sai) erros.push('sai'); if (!chega) erros.push('chega');
    // volta da consolidadora com o valor já na ida: sem preço próprio
    const inclusa = v.site === 'Consolidadora' && v.inclusaEm ? +v.inclusaEm : null;
    if (din && !inclusa && !preco) erros.push('preco'); if (!din && !milhas) erros.push('milhas');
    const mix = COM_DINHEIRO.includes(v.site) ? lerMix(v) : null;
    if (mix) mix.linhas.forEach((l) => { if (!l.vazia && !l.p) erros.push(`mix${l.k}.p`); else if (!l.vazia && !l.r) erros.push(`mix${l.k}.r`); else if (l.demais) erros.push(`mix${l.k}.p`); });
    if (erros.length) return { erros };
    const voo = String(v.voo || '').trim().toUpperCase();
    const escalasOnde = (v.escalasOnde || []).map(([l, tm]) => [lugarEscala(l), tempo(tm)]).filter(([l]) => l);
    return { erros, dados: { site: v.site, data: v.data, sai, chega, voo, cia: String(v.cia || '').trim() || voo.split(' ')[0] || v.site,
      escalas: escalasOnde.length, escalasOnde, bagagem: +v.bagagem || 0,
      milhas: din ? null : Math.round(milhas), taxa: din ? null : taxa, preco: din && !inclusa ? preco : null, inclusaEm: inclusa, ...misturasDe(mix), link: String(v.link || '').trim(),
      // aeroporto igual ao do trecho não precisa ficar guardado na opção
      de: de && de !== lugarEscala(t.de) ? de : null, para: para && para !== lugarEscala(t.para) ? para : null,
      cabine: v.cabine && v.cabine !== CABINES[0] ? v.cabine : null,
      duracao: tempo(v.duracao) || null, milhasMala: din || !milhasMala ? null : Math.round(milhasMala),
      malaMao: v.malaMao === '' ? null : v.malaMao === '1', destaque: String(v.destaque || '').trim() || null, obs: String(v.obs || '').trim(),
      consolidadora: v.site === 'Consolidadora' ? String(v.consolidadora || '').trim() || null : null } };
  }

  // ida e volta juntas → { erros (com o prefixo da perna: 'p1.sai'), ida, volta } no formato de op.salvarPar (sem orcamento e trecho)
  const COMUNS = ['site', 'consolidadora', 'cia', 'link'];
  function montarPar(v, o, par) {
    const erros = [], d = [0, 1].map((k) => { const t = o.trechos[par[k]], p = pernaDe(v, k, false, t), x = { ...p };
      COMUNS.forEach((c) => { x[c] = v[c]; });
      // o preço fica na ida; destaque e observações também (na volta apareceriam repetidos no resumo)
      if (k === 0) Object.assign(x, { preco: v.preco, destaque: v.destaque, obs: v.obs }); else x.inclusaEm = '1'; // só pra não pedir preço; o servidor liga a volta à ida
      const m = montar(x, t); m.erros.forEach((e) => erros.push(COMUNS.includes(e) || e === 'preco' ? e : `p${k}.${e}`));
      return m.dados && { ...m.dados, inclusaEm: null, trecho: par[k] }; });
    return erros.length ? { erros } : { erros, ida: d[0], volta: d[1] };
  }
  // + Escala e tirar escala: pre = '' ou 'p0.'; chave = data-tira-esc ('2' ou 'p1.0')
  const poeEsc = (v, pre) => { const k = `${pre}escalasOnde`; v[k] = [...(v[k] || []), ['', '']]; return `[data-esc="${pre}${v[k].length - 1}"][data-q="l"]`; };
  const tiraEsc = (v, chave) => { const pre = chave.replace(/\d+$/, ''); (v[`${pre}escalasOnde`] || []).splice(+chave.slice(pre.length), 1); return `[data-poe-esc="${pre}"]`; };

  // uma opção já gravada → valores do formulário (pra editar ou duplicar)
  const reais = (c) => c == null ? '' : (c / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const deOpcao = (op) => ({ ...mixDeOpcao(op), site: op.site, data: op.data, cia: op.cia === op.site ? '' : op.cia, voo: op.voo, de: op.de || '', para: op.para || '', sai: op.sai,
    chega: op.chega.replace(/ \+\d$/, ''), depois: (/ \+(\d)$/.exec(op.chega) || [])[1] || 0, duracao: op.duracao || '',
    escalasOnde: op.escalasOnde || Array.from({ length: op.escalas }, () => ['', '']), bagagem: op.bagagem, malaMao: op.mala_mao == null ? '' : String(op.mala_mao),
    cabine: op.cabine || '', milhas: op.milhas ? O.fmt.pts(op.misturas ? op.misturas[0][0] : op.milhas) : '', taxa: reais(op.taxa), preco: reais(op.preco), milhasMala: op.milhas_mala ? O.fmt.pts(op.milhas_mala) : '',
    destaque: op.destaque || '', obs: op.obs || '', link: op.link, consolidadora: op.consolidadora || '', inclusaEm: op.inclusa_em ? String(op.inclusa_em) : '' });

  // milhas: só número, com o ponto do milhar aparecendo enquanto escreve
  document.addEventListener('input', (e) => {
    const el = e.target;
    if (!el.matches || !el.matches('[data-f="milhas"], [data-f="milhasMala"], [data-f^="mix"][data-f$=".p"]')) return;
    const d = el.value.replace(/\D/g, '').replace(/^0+/, '').slice(0, 8);
    const f = d ? (+d).toLocaleString('pt-BR') : '';
    if (f === el.value) return;
    // mantém o cursor depois do mesmo número de dígitos
    const digAntes = el.value.slice(0, el.selectionStart).replace(/\D/g, '').length;
    el.value = f;
    let pos = 0; for (let n = 0; pos < f.length && n < digAntes; pos++) if (/\d/.test(f[pos])) n++;
    el.setSelectionRange(pos, pos);
  });

  // ---------- TudoAzul e Interline: lista de pontos + dinheiro (escolhida pelo usuário em 2026-12-25) ----------
  // Campos: milhas (só pontos), mix0.p / mix0.r (pontos / dinheiro de cada mistura), mixN (quantas linhas) e mixSel ('' = o que compensa; '0' = só pontos; '1'… = a mistura).
  // A lista cuida dos próprios botões aqui e avisa a tela com um 'input', então serve igual na tela de pesquisa e na barra.
  // site: na Azul a taxa entra na conta de só pontos (no dinheiro já vem inclusa); na Interline é igual em todos e fica fora
  function lerMix(v) {
    const azul = v.site === 'TudoAzul';
    const cheio = lerNum(v.milhas), linhas = Array.from({ length: Math.max(1, Math.min(5, +v.mixN || 1)) }, (_, k) => {
      const tp = String(v[`mix${k}.p`] || '').trim(), tr = String(v[`mix${k}.r`] || '').trim(), p = lerNum(tp), r = O.lerReais(tr);
      return { k, tp, tr, p, r, vazia: !tp && !tr, demais: !!(cheio && p && p >= cheio), ok: !!(cheio && p && r && p < cheio) }; });
    const boas = linhas.filter((l) => l.ok), sel = v.mixSel === '' || v.mixSel == null ? null : +v.mixSel;
    // escolha = posição na lista que vai pro servidor (linha vazia não conta)
    const pos = sel === 0 ? 0 : sel == null ? null : boas.findIndex((l) => l.k === sel - 1) + 1 || null;
    return { cheio, linhas, boas, taxa: (azul && O.lerReais(v.taxa)) || 0, semTaxa: azul && !String(v.taxa || '').trim(), escolha: pos, lista: cheio && boas.length ? [[Math.round(cheio), 0], ...boas.map((l) => [Math.round(l.p), l.r])] : null };
  }
  const misturasDe = (mix) => ({ misturas: mix ? mix.lista : null, escolha: mix && mix.lista ? mix.escolha : null });
  function mixDeOpcao(op) {
    if (!op.misturas) return {};
    const v = { mixN: String(op.misturas.length - 1), mixSel: String(Math.max(0, op.misturas.findIndex(([p, r]) => p === op.milhas && r === (op.dinheiro || 0)))) };
    op.misturas.slice(1).forEach(([p, r], k) => { v[`mix${k}.p`] = O.fmt.pts(p); v[`mix${k}.r`] = reais(r); });
    return v;
  }
  const assinaMix = (f) => (COM_DINHEIRO.includes(f.site) ? [lerMix(f).linhas.filter((l) => !l.vazia).map((l) => [l.tp, l.tr]), f.mixSel || ''] : []);

  function cmpHtml(r) {
    const { linhas } = lerMix(r), comValor = !!O.valorMilhaPadrao('azul');
    const rad = (i, rot) => `<button type="button" class="cmp-rad" role="radio" aria-checked="false" data-cmp-sel="${i}" aria-label="${rot}"><span></span></button>`;
    const ent = (f, id, v, ph, rot, modo) => `<input id="${id}" data-f="${f}" inputmode="${modo}" autocomplete="off" placeholder="${ph}" aria-label="${rot}" value="${esc(v)}">`;
    return `<input type="hidden" data-f="mixN" value="${linhas.length}"><input type="hidden" data-f="mixSel" value="${esc(r.mixSel ?? '')}">
      <div class="cmp-lista" role="radiogroup" aria-label="Qual jeito lançar"><div class="cmp-l cab"><span></span><span>Pontos</span><span>Dinheiro</span><span class="cmp-c">${comValor ? 'Sai por' : ''}</span><span></span></div>
        <div class="cmp-l" data-cmp-l="0">${rad(0, 'Lançar só pontos')}${ent('milhas', 'f-milhas', r.milhas || '', '60.000', 'Pontos, sem dinheiro', 'numeric')}<span class="cmp-so">só pontos</span><span class="cmp-c" data-cmp-c></span><span></span></div>
        ${linhas.map((l) => `<div class="cmp-l" data-cmp-l="${l.k + 1}">${rad(l.k + 1, `Lançar a mistura ${l.k + 1}`)}${ent(`mix${l.k}.p`, `f-mix${l.k}p`, l.tp, '32.000', `Pontos da mistura ${l.k + 1}`, 'numeric')}${ent(`mix${l.k}.r`, `f-mix${l.k}r`, l.tr, 'R$', `Dinheiro da mistura ${l.k + 1}`, 'decimal')}<span class="cmp-c" data-cmp-c></span>
          ${linhas.length > 1 ? `<button type="button" class="cmp-x" data-cmp-tira="${l.k}" aria-label="Tirar a mistura ${l.k + 1}"><i data-lucide="x"></i></button>` : '<span></span>'}</div>`).join('')}</div>
      ${linhas.length < 5 ? '<button type="button" class="cmp-mais" data-cmp-poe><i data-lucide="plus"></i>Outra mistura de pontos + dinheiro</button>' : ''}
      <div class="cmp-resp" role="status"></div>
      ${campo('f-taxa', `Taxa <span class="opc">${r.site === 'TudoAzul' ? 'de só pontos; no dinheiro já vem inclusa' : 'igual em todos, pode pôr depois'}</span>`, entrada('taxa', 'inputmode="decimal" placeholder="R$"', r.taxa))}`;
  }

  // quem não recebe o valor da milha pergunta ao servidor só qual compensa; a resposta fica guardada pela lista
  const respostas = new Map(); let perguntaTimer = null;
  function melhorDe(lista, taxa) {
    const vm = O.valorMilhaPadrao('azul');
    if (vm) { const c = lista.map(([p, r]) => Math.round(p * vm / 1e4) + (r || taxa)); return { custos: c, melhor: c.reduce((b, x, i) => (x < c[b] ? i : b), 0) }; }
    const k = `${lista.join('|')}|${taxa}`;
    if (respostas.has(k)) return { melhor: respostas.get(k) };
    clearTimeout(perguntaTimer);
    perguntaTimer = setTimeout(() => KVApi.comparar(lista, taxa).then((r) => r.melhor, () => 'erro').then((m) => {
      respostas.set(k, m); atualizarCmps(); if (m === 'erro') respostas.delete(k); // na próxima mudança tenta de novo
    }), 350);
    return { esperando: true };
  }
  const nomeMix = ([p, r]) => (r ? `${O.fmt.pts(p)} pts + ${O.fmt.brl(r)}` : `só ${O.fmt.pts(p)} pts`);
  function respostaCmp(mix, m, pag) {
    if (mix.linhas.some((l) => l.demais)) return ['av', 'triangle-alert', 'Confira os pontos', 'Com dinheiro junto, tem que usar menos pontos que a opção só em pontos.'];
    if (!mix.lista) return ['', 'scale', 'Preencha os dois jeitos pra comparar', 'Sem o segundo, lança só em pontos.'];
    if (m.esperando) return ['', 'scale', 'Comparando…', ''];
    if (m.melhor === 'erro') return ['', 'triangle-alert', 'Não deu pra comparar agora', 'Pode lançar assim mesmo: fica marcado o que compensa, ou o que você escolher.'];
    const L = mix.lista, b = m.melhor, e = mix.escolha ?? b, c = m.custos;
    if (e !== b && !(c && c[e] === c[b])) return ['av', 'triangle-alert', 'Você escolheu a mais cara', `${c ? `Sai ${O.fmt.brl(c[e] - c[b])} a mais por pessoa. ` : ''}A melhor é ${nomeMix(L[b])}.`];
    const t = b ? 'Compensa pontos + dinheiro' : 'Compensa só pontos';
    // a mistura se compara com só pontos; só pontos, com a mistura mais barata
    if (c) { const dif = (b ? c[0] : Math.min(...c.slice(1))) - c[b];
      return dif ? ['ok', 'circle-check', t, `Economiza ${O.fmt.brl(dif)} por pessoa${pag > 1 ? `, ${O.fmt.brl(dif * pag)} nos ${pag} pagantes` : ''}.`] : ['ok', 'equal', 'Dá na mesma', 'Os dois custam igual.']; }
    return ['ok', 'circle-check', t, b ? `Usa ${O.fmt.pts(L[0][0] - L[b][0])} pontos a menos por ${O.fmt.brl(L[b][1])}.` : 'O dinheiro pedido é caro pelos pontos que economiza.'];
  }
  // só o que depende da conta; os campos ficam quietos pra não perder o cursor
  function atualizarCmp(el) {
    const mix = lerMix({ ...ler(el), site: el.dataset.site }), m = mix.lista ? melhorDe(mix.lista, mix.taxa) : {}, pronto = mix.lista && Number.isInteger(m.melhor);
    const e = mix.escolha ?? (pronto ? m.melhor : mix.lista ? null : 0);
    el.querySelectorAll('[data-cmp-l]').forEach((linha) => {
      const n = +linha.dataset.cmpL, pos = n ? mix.boas.findIndex((l) => l.k === n - 1) + 1 : 0, ok = n ? pos > 0 : !!mix.cheio;
      const on = ok && e === pos, r = linha.querySelector('[role="radio"]');
      linha.classList.toggle('sel', on); r.setAttribute('aria-checked', on); r.setAttribute('aria-disabled', !ok);
      const vm = O.valorMilhaPadrao('azul'), custo = ok && vm ? (m.custos ? m.custos[pos] : Math.round(mix.cheio * vm / 1e4) + mix.taxa) : null;
      linha.querySelector('[data-cmp-c]').innerHTML = `${custo != null ? O.fmt.brl(custo) : ''}${pronto && ok && pos === m.melhor ? '<small>compensa</small>' : ''}`;
    });
    const [cls, ic, t, s0] = respostaCmp(mix, m, +el.dataset.pag), caixa = el.querySelector('.cmp-resp');
    // sem a taxa, só pontos parece mais barato do que é
    const s = pronto && mix.semTaxa ? `${s0} Falta a taxa de só pontos: a conta pode mudar.` : s0;
    caixa.className = `cmp-resp ${cls}`; caixa.innerHTML = `<i data-lucide="${ic}"></i><span><b>${t}</b>${s ? `<small>${s}</small>` : ''}</span>`;
    if (window.lucide) lucide.createIcons();
  }
  const atualizarCmps = () => document.querySelectorAll('.cmp').forEach(atualizarCmp);
  const mudou = (el) => el.dispatchEvent(new Event('input', { bubbles: true }));
  document.addEventListener('input', (e) => {
    const el = e.target, cmp = el.closest && el.closest('.cmp'); if (!cmp) return;
    // mudou o número: volta a sugerir o que compensa
    if (/^(milhas|mix\d\.[pr])$/.test(el.dataset.f)) { el.classList.remove('erro'); cmp.querySelector('[data-f="mixSel"]').value = ''; }
    atualizarCmp(cmp);
  }, true); // antes das telas, que leem o formulário neste mesmo evento
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-cmp-sel], [data-cmp-poe], [data-cmp-tira]'); if (!b) return;
    const cmp = b.closest('.cmp'), v = { ...ler(cmp), site: cmp.dataset.site }, sel = cmp.querySelector('[data-f="mixSel"]');
    if (b.dataset.cmpSel != null) { if (b.getAttribute('aria-disabled') !== 'true') { sel.value = b.dataset.cmpSel; mudou(sel); } return; }
    let n = +v.mixN;
    if (b.dataset.cmpPoe != null) { v[`mix${n}.p`] = ''; v[`mix${n}.r`] = ''; n++; }
    else { for (let k = +b.dataset.cmpTira; k < n - 1; k++) { v[`mix${k}.p`] = v[`mix${k + 1}.p`]; v[`mix${k}.r`] = v[`mix${k + 1}.r`]; } n--; v.mixSel = ''; }
    v.mixN = String(n); cmp.innerHTML = cmpHtml(v); mudou(cmp.querySelector('[data-f="mixN"]'));
    cmp.querySelector(`[data-f="mix${b.dataset.cmpPoe != null ? n - 1 : Math.min(+b.dataset.cmpTira, n - 1)}.p"]`).focus();
  });

  window.KVOpcao = { assinaMix, html, ler, montar, montarPar, parDe, junto, poeEsc, tiraEsc, deOpcao, idasPara, DESTAQUES, eDinheiro };
})();
