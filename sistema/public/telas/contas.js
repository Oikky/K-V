/* Tela: Lista de contas de pontos. Endereço: /contas.html
   Uma linha por pessoa (como no Coda): cada programa tem saldo, situação e CPFs. Clicar no nome das colunas ordena por várias delas, na ordem
   dos cliques. A busca entende frases ("smiles 50 mil sem clube", regras em shared/busca-contas.js); a conta que bate ganha fundo.
   Filtro e ordem ficam no endereço (?f= e ?ord=), então o voltar desfaz um de cada vez. Sem valor em R$. Só o dono.
   O estilo desta tela está em telas/contas.css. */
KVTelas['contas'] = function () {
  let app = null, pessoas = [], filtro = KVBusca.novo(), ord = [];
  const { fmt, esc } = KV, B = KVBusca;
  const $ = (s) => app.querySelector(s);
  const temVagas = (g) => g.regra !== 'nenhuma';

  // contas do banco → uma pessoa com as contas dela por programa (formato que a busca usa)
  function montarPessoas() {
    const m = new Map();
    KV.contas().forEach((c) => {
      const b = KV.beneficiarios(c), lote = c.lotes.find((l) => l.vence), v = KV.vencendo(c);
      if (!m.has(c.titularId)) m.set(c.titularId, { nome: c.titular, contas: {}, total: 0 });
      const p = m.get(c.titularId); p.total += c.saldo;
      p.contas[c.programaId] = { id: c.id, prog: c.programaId, saldo: c.saldo, clube: c.clube || 0, marca: c.marca || '', cat: c.categoria, usados: b ? b.usados : 0, limite: b ? b.limite : 0,
        vence: lote ? { dias: KV.diasAte(lote.vence), pontos: v.pontos } : null };
    });
    return [...m.values()];
  }

  // ---------- filtro e ordem no endereço ----------
  const colunas = () => ['nome', ...KV.programas().flatMap((g) => [g.id, 'cpf-' + g.id])];
  function lerUrl() {
    ord = (KVShell.param('ord') || '').split(',').map((t) => { const [col, dir] = t.split(':'); return { col, dir: dir === 'asc' ? 1 : -1 }; }).filter((o) => colunas().includes(o.col));
    try { filtro = JSON.parse(KVShell.param('f')) || B.novo(); pessoas.forEach((p) => B.passa(p, filtro)); B.fichas(filtro); } catch (e) { filtro = B.novo(); } // endereço mexido à mão
  }
  const filtrar = (f) => { KVShell.irPara({ f: B.vazio(f) ? null : JSON.stringify(f) }); lerUrl(); aplicar(); };
  // cada coluna clicada entra na fila: 1º clique ordena (texto A→Z, número maior→menor), 2º inverte, 3º tira
  function clicaColuna(col) {
    const n = ord.map((o) => ({ ...o })), i = n.findIndex((o) => o.col === col), ini = col === 'nome' ? 1 : -1;
    if (i < 0) n.push({ col, dir: ini }); else if (n[i].dir === ini) n[i].dir = -ini; else n.splice(i, 1);
    KVShell.irPara({ ord: n.length ? n.map((o) => `${o.col}:${o.dir > 0 ? 'asc' : 'desc'}`).join(',') : null }); lerUrl(); pintarLista();
  }
  // sem ordem escolhida: quem tem mais pontos no programa filtrado; senão, nome A–Z
  const ordemAtual = () => { if (ord.length) return ord; const g = B.progs(filtro); return g.length ? [{ col: g[0], dir: -1 }] : [{ col: 'nome', dir: 1 }]; };
  const valor = (p, col) => { const cpf = col.startsWith('cpf-'), c = p.contas[col.replace('cpf-', '')]; return !c ? -1 : !cpf ? c.saldo : c.limite ? c.usados / c.limite : -1; };
  const az = (a, b) => a.nome.localeCompare(b.nome, 'pt-BR');
  function visiveis() {
    const o = ordemAtual();
    return pessoas.filter((p) => B.passa(p, filtro)).sort((a, b) => { for (const { col, dir } of o) { const d = (col === 'nome' ? az(a, b) : valor(a, col) - valor(b, col)) * dir; if (d) return d; } return az(a, b); });
  }

  // ---------- tabela ----------
  const clsVaga = (c) => { const l = c.limite - c.usados; return l <= 0 ? 'danger' : l <= 2 ? 'warn' : ''; };
  const chips = (c) => [c.marca && `<span class="chip ${KV.marcas[c.marca].cor}">${KV.marcas[c.marca].nome}</span>`,
    c.vence && c.vence.dias <= 60 && `<span class="chip warn" title="${fmt.pts(c.vence.pontos)} pontos vencem até 60 dias">${c.vence.dias < 0 ? 'Venceu' : `Vence ${c.vence.dias}d`}</span>`,
    c.clube && `<span class="chip ok" title="${fmt.pts(c.clube)} pontos por mês">Clube</span>`].filter(Boolean).join('');
  const th = (col, rot, cls = '') => { const at = ordemAtual(), i = at.findIndex((o) => o.col === col), o = at[i];
    return `<th class="ord ${cls} ${o ? 'ativa' : ''}" ${i === 0 ? `aria-sort="${o.dir > 0 ? 'ascending' : 'descending'}"` : ''}><button data-col="${col}" title="Clique pra ordenar; clique em outra coluna pra somar">${rot}${o ? `<i class="seta" data-lucide="arrow-${o.dir > 0 ? 'up' : 'down'}"></i>${at.length > 1 ? `<span class="prio" aria-label="prioridade ${i + 1}">${i + 1}</span>` : ''}` : ''}</button></th>`; };
  function bloco(p, g) {
    const c = p.contas[g.id]; if (!c) return `<td class="ini nao-tem" colspan="${temVagas(g) ? 3 : 2}">não tem</td>`;
    const b = !B.vazio(filtro) && B.contaBate(p, c, filtro) ? 'bate' : '', ir = `data-ir="${c.id}"`;
    return `<td class="dir num ini ${b}" ${ir}><a class="abre-conta" href="conta.html?id=${c.id}" aria-label="${esc(`${g.nome} de ${p.nome}: ${fmt.pts(c.saldo)} pontos`)}"><b class="${c.saldo ? '' : 'zero'}">${fmt.pts(c.saldo)}</b></a></td><td class="${b}" ${ir}><span class="chips">${chips(c)}</span></td>
      ${temVagas(g) ? `<td class="${b}" ${ir}><span class="vg"><span class="cpf num ${clsVaga(c)}">${c.usados}/${c.limite}</span><span class="barra ${clsVaga(c)}"><i style="width:${Math.min(100, c.usados / c.limite * 100)}%"></i></span></span></td>` : ''}`;
  }
  function pintarLista() {
    const ps = visiveis(), f = !B.vazio(filtro), gs = KV.programas();
    const soma = B.progs(filtro).map((id) => `<b class="num">${fmt.pts(ps.reduce((t, p) => t + (p.contas[id] ? p.contas[id].saldo : 0), 0))}</b> na ${KV.programa(id).nome}`).join(' · ');
    // se todas as contas da tela batem (ex.: "sem clube"), pintar tudo não destaca nada
    const destaca = f && ps.some((p) => Object.values(p.contas).some((c) => !B.contaBate(p, c, filtro)));
    $('#resultado').innerHTML = `<span><b>${ps.length}</b> ${ps.length === 1 ? 'pessoa' : 'pessoas'}${f ? ` de ${pessoas.length}` : ''}${soma ? ' · ' + soma : ''}</span>${f ? '<button class="limpa" data-limpa>Limpar filtro</button>' : ''}`;
    const w = $('.tabela-wrap'), x = w ? w.scrollLeft : 0;
    $('#lista').innerHTML = !ps.length ? `<div class="vazio">${f ? 'Ninguém bate com esse filtro. Tire uma das condições.' : 'Nenhuma conta cadastrada ainda.'}</div>` : `<div class="tabela-wrap" tabindex="0" role="region" aria-label="Contas por pessoa"><table class="${destaca ? 'filtrada' : ''}">
      <colgroup><col class="c-nome">${gs.map((g) => `<col class="c-saldo"><col>${temVagas(g) ? '<col class="c-cpf">' : ''}`).join('')}</colgroup>
      <thead><tr><th></th>${gs.map((g) => `<th class="g ini" colspan="${temVagas(g) ? 3 : 2}"><span class="prog" data-p="${g.id}">${esc(g.nome)}</span></th>`).join('')}</tr>
      <tr>${th('nome', 'Nome')}${gs.map((g) => th(g.id, 'Saldo', 'dir ini') + '<th>Situação</th>' + (temVagas(g) ? th('cpf-' + g.id, 'CPFs') : '')).join('')}</tr></thead>
      <tbody>${ps.map((p) => `<tr><td title="${esc(p.nome)}"><b>${esc(p.nome)}</b></td>${gs.map((g) => bloco(p, g)).join('')}</tr>`).join('')}</tbody></table></div>`;
    if ($('.tabela-wrap')) $('.tabela-wrap').scrollLeft = x;
    KVShell.icones();
  }

  // ---------- busca ----------
  let inp, ul, itens = [], sel = 0, tiras = [];
  const maiuscula = (t) => t[0].toUpperCase() + t.slice(1);
  function pintarFichas() {
    const fs = B.fichas(filtro); tiras = [];
    $('[data-fichas]').innerHTML = fs.map((x) => x.ou ? '<span class="ou">ou</span>' : `<span class="ficha">${x.partes.map((p, i) => { tiras.push(p.tira); return `<span>${esc(i ? p.t : maiuscula(p.t))}<button data-tira="${tiras.length - 1}" aria-label="Tirar ${esc(p.t)}"><i data-lucide="x"></i></button></span>`; }).join('')}</span>`).join('');
    inp.placeholder = fs.length ? 'Somar outro filtro' : innerWidth < 760 ? 'Nome ou “sem clube”' : 'Nome, ou algo como “smiles 50 mil sem clube”'; KVShell.icones();
  }
  const aplicar = () => { pintarFichas(); pintarLista(); };
  function sugerir() {
    const txt = inp.value.trim(), nomes = pessoas.map((p) => p.nome), e = B.entende(txt, nomes);
    const item = (x) => { const f = B.soma(filtro, x); return { t: B.emTexto(B.soma(B.novo(), { ...x, comOu: false })), f, n: pessoas.filter((p) => B.passa(p, f)).length }; };
    itens = [...(e.achou && !e.sobra.length ? [item(e)] : []), ...B.completa(txt, nomes).map((c) => item(B.entende(c, nomes)))];
    itens = itens.filter((x, i) => itens.findIndex((y) => y.t === x.t) === i);
    if (!itens.length) { if (e.achou) itens.push(item(e)); itens.push({ aviso: `Não entendi “${e.sobra.join(' ') || txt}”.${e.achou ? '' : ' Tente um nome, “latam até 30 mil” ou “sem vaga”.'}` }); }
    sel = 0; mostrar(true);
  }
  function mostrar(ab) {
    ul.hidden = !ab; inp.setAttribute('aria-expanded', ab); if (!ab) return inp.removeAttribute('aria-activedescendant');
    ul.innerHTML = itens.map((i, n) => i.aviso ? `<li class="aviso" role="option" aria-disabled="true">${esc(i.aviso)}</li>` : `<li role="option" id="s${n}" data-i="${n}" aria-selected="${n === sel}"><span>${esc(maiuscula(i.t))}</span><small>${i.n} ${i.n === 1 ? 'pessoa' : 'pessoas'}</small></li>`).join('');
    inp.setAttribute('aria-activedescendant', 's' + sel);
  }
  const usar = (i) => { if (!i || !i.f) return; inp.value = ''; mostrar(false); filtrar(i.f); };
  const tirar = (n) => { tiras[n](); filtrar(B.soma(filtro, { alts: B.novo() })); }; // somar nada limpa as partes que ficaram vazias
  function ligarBusca() {
    inp = $('.caixa input'); ul = $('.sug');
    inp.oninput = sugerir; inp.onclick = sugerir; inp.onblur = () => mostrar(false);
    inp.onkeydown = (e) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (ul.hidden) return sugerir(); sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + itens.length) % itens.length; mostrar(true); ul.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' }); }
      else if (e.key === 'Enter' && !ul.hidden) usar(itens[sel]); else if (e.key === 'Escape') mostrar(false);
      else if (e.key === 'Backspace' && !inp.value && tiras.length) { tirar(tiras.length - 1); sugerir(); }
    };
    ul.onpointerdown = (e) => e.preventDefault(); ul.onclick = (e) => { const li = e.target.closest('[data-i]'); if (li) usar(itens[li.dataset.i]); };
    $('.caixa').onclick = (e) => { const b = e.target.closest('[data-tira]'); if (b) tirar(+b.dataset.tira); else if (e.target !== inp) { inp.focus(); sugerir(); } };
  }

  function desenhar() {
    app.innerHTML = `<div class="topo"><div><h1>Contas de pontos</h1><div class="muted">${pessoas.length} titulares · ${KV.contas().length} contas</div></div>
        <div class="acoes"><a class="btn" href="entrada.html"><i data-lucide="plus"></i>Entrada</a><a class="btn primario" href="nova-conta.html"><i data-lucide="wallet"></i>Nova conta</a></div></div>
      <div class="esperta"><div class="caixa"><i data-lucide="search"></i><span style="display:contents" data-fichas></span><input role="combobox" aria-expanded="false" aria-controls="sug" aria-autocomplete="list" autocomplete="off" aria-label="Buscar pessoa ou filtrar"></div><ul class="sug" id="sug" role="listbox" hidden></ul></div>
      <div class="resultado" id="resultado" aria-live="polite"></div><div id="lista"></div>`;
    ligarBusca(); aplicar();
    $('#resultado').onclick = (e) => { if (e.target.closest('[data-limpa]')) filtrar(B.novo()); };
    $('#lista').onclick = (e) => { const b = e.target.closest('[data-col]'), td = e.target.closest('[data-ir]'); if (b) clicaColuna(b.dataset.col); else if (td && !e.target.closest('a')) KVRota.ir('conta.html?id=' + td.dataset.ir); };
  }
  (async function iniciar() {
    document.body.insertAdjacentHTML('afterbegin', '<p class="carregando area">Carregando…</p>');
    try {
      const est = await KV.carregar();
      if (!(est.eu.papel === 'dono' || est.eu.papel === 'admin')) { KVRota.trocar('orcamentos.html'); return; }
      pessoas = montarPessoas();
      document.querySelector('.carregando').remove();
      app = KVShell.montar('contas', { dono: true });
      lerUrl(); desenhar();
      KVShell.aoVoltar(() => { lerUrl(); aplicar(); });
    } catch (e) { const c = document.querySelector('.carregando'); if (c) c.textContent = e.message; }
  })();
};
