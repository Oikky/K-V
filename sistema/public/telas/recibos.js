/* Tela: Recibos. Endereço: /recibos.html (com ?recibo=N ou ?recibo=novo, a janela do recibo aberta)
   Todos os recibos por mês, o mais novo em cima: os feitos no orçamento (passo Recibo da emissão) e os avulsos, feitos aqui.
   Rascunho escolhido: _rascunhos/v2/recibos.html versão A (lista por mês + janela). Quem vê: todos da equipe.
   O formulário, a prévia e o PDF são os mesmos do orçamento (shared/recibo.js); salvar grava pela ação recibo.salvar.
   O estilo desta tela está em telas/recibos.css (o do formulário e da folha, em shared/recibo.css). */
KVTelas['recibos'] = function () {
  const { esc } = KVOrc;
  const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  const lerReais = (s) => KVOrc.lerReais(s) || 0;
  const brl = (c) => (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const tira = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  let app = null, dono = false, lista = [], busca = '', filtro = 'todos';
  let aberto = null, sujo = false; // aberto = { id, orcamento_id, feito_em, dados } (id null = novo, ainda não salvo)

  // ---------- a lista ----------
  const visiveis = () => lista.filter((r) => (filtro === 'todos' || (filtro === 'orc' ? r.orcamento_id : !r.orcamento_id))
    && (!busca || tira([r.dados.passageiros.join(' '), r.dados.locGeral, ...(r.dados.trechos || []).map((t) => `${t.locEsp} ${t.partida} ${t.destino}`),
      ...(r.dados.onibus || []).map((o) => `${o.bilhete} ${o.partida} ${o.destino}`), r.orcamento_id ? '#' + r.orcamento_id : ''].join(' ')).includes(tira(busca))));
  const porMes = (l) => { const g = []; l.forEach((r) => { const k = r.feito_em.slice(0, 7); let m = g.find((x) => x.k === k); if (!m) g.push(m = { k, itens: [] }); m.itens.push(r); }); return g; };
  const totalMes = (m) => m.itens.reduce((s, r) => s + lerReais(r.dados.pag && r.dados.pag.total), 0);
  const nomeMes = (k) => { const m = MESES[+k.slice(5) - 1]; return `${m[0].toUpperCase() + m.slice(1)} de ${k.slice(0, 4)}`; };
  const quem = (d) => (d.passageiros[0] || 'Sem passageiro') + (d.passageiros.length > 1 ? ` +${d.passageiros.length - 1}` : '');
  const loc = (d) => d.locGeral || (d.trechos || []).map((t) => t.locEsp).find(Boolean) || (d.onibus || []).map((o) => o.bilhete).find(Boolean) || 'sem localizador';
  // código do aeroporto: 'Campinas (VCP)', 'São Paulo (Guarulhos- GRU)' → VCP, GRU; sem código, a primeira palavra
  const cod = (s) => (/\(([A-Z]{3})\)/.exec(s || '') || /\b([A-Z]{3})\b/.exec(s || '') || [])[1] || String(s || '').split(' ')[0] || '—';
  const rota = (d) => { const ts = d.trechos || []; return ts.length ? [cod(ts[0].partida), ...ts.map((t) => cod(t.destino))].join(' → ') : (d.onibus || []).length ? '🚌 ' + d.onibus.map((o) => o.destino).join(' → ') : '—'; };
  const diaHtml = (iso) => { const d = new Date(iso + 'T12:00'); return `<span class="rc-dia"><b>${d.getDate()}</b><small>${MESES[d.getMonth()].slice(0, 3)}</small></span>`; };
  function seloHtml(d) {
    const t = lerReais(d.pag && d.pag.total), p = lerReais(d.pag && d.pag.pago);
    if (!t) return '<span class="rc-selo"></span>';
    return p >= t ? '<span class="rc-selo pago">Pago</span>' : `<span class="rc-selo falta">Falta ${brl(t - p)}</span>`;
  }
  const origemHtml = (r) => (r.orcamento_id ? `<span class="rc-origem orc"><i data-lucide="plane"></i>Orçamento #${r.orcamento_id}</span>` : '<span class="rc-origem"><i data-lucide="pen-line"></i>Avulso</span>');

  function render() {
    const g = porMes(visiveis());
    app.innerHTML = `<div class="topo"><h1>Recibos</h1><span class="rc-qtd">${lista.length}</span>
        <button class="btn primario rc-novo" data-novo><i data-lucide="plus"></i>Novo recibo</button></div>
      <div class="rc-filtros"><div class="busca-wrap"><i data-lucide="search"></i><input class="busca" type="search" data-busca placeholder="Buscar por passageiro, localizador, cidade ou nº do orçamento" value="${esc(busca)}"></div>
        <div class="seg" role="group" aria-label="De onde veio">${[['todos', 'Todos'], ['orc', 'Dos orçamentos'], ['avulso', 'Avulsos']].map(([k, n]) => `<button data-filtro="${k}" aria-pressed="${filtro === k}">${n}</button>`).join('')}</div></div>
      ${g.length ? g.map((m) => `<div class="rc-mes"><h2>${nomeMes(m.k)}</h2><small>${m.itens.length} recibo${m.itens.length > 1 ? 's' : ''}${totalMes(m) ? ' · ' + brl(totalMes(m)) : ''}</small></div>
        <div class="rc-lista">${m.itens.map((r) => `<button class="rc-lin" data-abre="${r.id}">${diaHtml(r.feito_em)}
          <span class="rc-nome"><b>${esc(quem(r.dados))}</b><small>${esc(loc(r.dados))}</small></span>
          <span class="rc-rota">${esc(rota(r.dados))}</span><span class="rc-orig">${origemHtml(r)}</span>${seloHtml(r.dados)}<span class="rc-valor">${lerReais(r.dados.pag && r.dados.pag.total) ? brl(lerReais(r.dados.pag.total)) : ''}</span></button>`).join('')}</div>`).join('')
        : `<div class="vazio">${lista.length ? 'Nenhum recibo com esse filtro.' : 'Ainda não tem recibo. Os recibos feitos no orçamento (em Emissão › Recibo, ao baixar o PDF) e os feitos aqui aparecem nesta lista.'}</div>`}`;
    KVShell.icones();
  }

  // ---------- a janela do recibo (entra no histórico: voltar fecha) ----------
  const dlg = document.createElement('dialog'); dlg.className = 'janela rc-janela'; dlg.setAttribute('aria-label', 'Recibo'); document.body.append(dlg);
  const cabJanela = () => `<header><div class="rc-j-tit"><b>${aberto.id ? esc(quem(aberto.dados)) : 'Novo recibo'}</b><span class="sub">${aberto.id ? 'feito em ' + aberto.feito_em.split('-').reverse().join('/') : 'avulso, ainda não salvo'}</span></div>
      <button class="btn icone" type="button" data-fecha aria-label="Fechar" style="margin-left:auto"><i data-lucide="x"></i></button></header>`;
  const cabForm = () => `<div class="r-cab"><h3>Recibo</h3><small data-r-estado>${sujo ? 'falta salvar' : aberto.id ? 'salvo' : 'novo'}</small></div>
    ${aberto.orcamento_id ? `<div class="rc-faixa"><i data-lucide="plane"></i><span>Feito no <b>orçamento #${aberto.orcamento_id}</b>. Mudar aqui muda o recibo do orçamento também.</span>${dono ? `<a href="emissao.html?id=${aberto.orcamento_id}">Abrir</a>` : ''}</div>` : ''}`;
  function desenharJanela(foco) {
    dlg.innerHTML = cabJanela() + `<div class="corpo">${KVRecibo.form(aberto.dados, { cab: cabForm(), avulso: !aberto.orcamento_id, salvar: true })}</div>`;
    KVShell.icones();
    KVRecibo.caixa(dlg, {
      rd: () => aberto && aberto.dados,
      refazer: (f) => desenharJanela(f),
      mexeu: () => { sujo = true; const c = dlg.querySelector('[data-r-estado]'); if (c) c.textContent = 'falta salvar'; },
      salvar: async () => {
        const r = await KVApi.acao('recibo.salvar', { id: aberto.id, orcamento_id: aberto.orcamento_id, dados: aberto.dados }, { quieto: true });
        const novo = !aberto.id; sujo = false;
        await recarregar();
        aberto = lista.find((x) => x.id === r.id) || aberto;
        if (novo) history.replaceState(history.state, '', '?' + new URLSearchParams({ ...Object.fromEntries(new URLSearchParams(location.search)), recibo: r.id }));
        desenharJanela();
      },
    });
    const f = foco && dlg.querySelector(foco); if (f) f.focus();
  }
  async function podeFechar() {
    if (!sujo) return true;
    const ok = await KVShell.confirmar({ titulo: 'Sair sem salvar?', texto: 'O que você mudou neste recibo se perde.', sim: 'Sair sem salvar', icone: 'x' });
    if (ok) sujo = false;
    return ok;
  }
  const fechar = async () => { if (await podeFechar()) KVShell.desfazer({ recibo: 1 }, sinc); };
  dlg.addEventListener('cancel', (e) => { e.preventDefault(); fechar(); });
  dlg.addEventListener('click', (e) => { if (e.target === dlg || e.target.closest('[data-fecha]')) fechar(); });
  async function sinc() {
    const q = KVShell.param('recibo');
    if (!q) {
      if (!dlg.open) return;
      // voltou (botão do celular/mouse) com mudança sem salvar: pergunta antes
      if (sujo) { KVShell.irPara({ recibo: aberto.id || 'novo' }); if (await podeFechar()) KVShell.desfazer({ recibo: 1 }, sinc); return; }
      dlg.close(); aberto = null; render(); return;
    }
    if (dlg.open && aberto && String(aberto.id || 'novo') === q) return;
    const r = q === 'novo' ? null : lista.find((x) => String(x.id) === q);
    if (q !== 'novo' && !r) { KVShell.desfazer({ recibo: 1 }, () => {}); KVShell.aviso('Recibo não encontrado', { erro: true }); return; }
    // cópia: só vai pra lista depois de salvar
    aberto = r ? { ...r, dados: KVRecibo.completar(JSON.parse(JSON.stringify(r.dados))) } : { id: null, orcamento_id: null, feito_em: '', dados: KVRecibo.vazio() };
    sujo = false;
    desenharJanela();
    if (!dlg.open) dlg.showModal();
  }

  async function recarregar() { lista = await KVApi.recibos(); render(); }

  function ligarEventos() {
    app.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.filtro) { filtro = b.dataset.filtro; render(); }
      else if (b.hasAttribute('data-novo')) { KVShell.irPara({ recibo: 'novo' }); sinc(); }
      else if (b.dataset.abre) { KVShell.irPara({ recibo: b.dataset.abre }); sinc(); }
    });
    app.addEventListener('input', (e) => {
      if (e.target.dataset.busca == null) return;
      busca = e.target.value; const pos = e.target.selectionStart; render();
      const n = app.querySelector('[data-busca]'); n.focus(); n.setSelectionRange(pos, pos);
    });
  }

  (async function iniciar() {
    document.body.insertAdjacentHTML('afterbegin', '<p class="carregando area">Carregando…</p>');
    try {
      const est = await KVApi.estado();
      dono = est.eu.papel === 'dono' || est.eu.papel === 'admin';
      lista = await KVApi.recibos();
      document.querySelector('.carregando').remove();
      app = KVShell.montar('recibos', { dono });
      ligarEventos(); render(); sinc();
      KVShell.aoVoltar(sinc);
    } catch (e) { const c = document.querySelector('.carregando'); if (c) c.textContent = e.message; }
  })();
};
