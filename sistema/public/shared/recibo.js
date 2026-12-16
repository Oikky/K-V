/* Recibo: o formulário, a prévia e o PDF. Usado em dois lugares:
   - o passo Recibo da emissão (KVRecibo.passo(o) devolve o html; KVRecibo.ligar(app, o) liga): o sistema monta os dados (o "D")
     com o que já sabe do orçamento, tudo pode ser corrigido à mão, e Baixar PDF guarda o recibo (aba Recibos);
   - a aba Recibos (telas/recibos.js): KVRecibo.form(RD, opções) e KVRecibo.caixa(box, cfg), com recibos avulsos também.
   A folha e o PDF são os do recibo de hoje (shared/recibo-folha.js); os dados da empresa vêm do banco.
   Só o bloco de pagamento mudou (decisão de 2026-11-15): faixa azul com linhas pontilhadas e o que falta pagar grande embaixo. */
(function () {
  const O = KVOrc, P = KVProp, { esc } = KVOrc;
  const brl = (c) => (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const reais = (c) => (c / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const dLonga = (iso) => iso.split('-').reverse().join('/');
  const diaMais = (iso, n) => { const d = new Date(iso + 'T12:00'); d.setDate(d.getDate() + n); return O.isoDia(d); };
  const lugar = (cod) => { const c = O.cidadeCurta(cod); return c && c !== cod ? `${c} (${cod})` : cod; };
  const FORMAS_R = [['', 'Não informar'], ['pix', 'Pix'], ['dinheiro', 'Dinheiro'], ['cartao', 'Cartão à vista'], ['parcelado', 'Cartão parcelado']];
  const NOVO = {
    trecho: () => ({ locEsp: '', ciaEsp: '', partida: '', dataPartida: '', horaPartida: '', destino: '', dataChegada: '', horaChegada: '', paradas: [], duracaoTotal: '', bagEsp: [] }),
    onibus: () => ({ empresa: '', bilhete: '', placa: '', partida: '', dataPartida: '', horaPartida: '', destino: '', dataChegada: '', horaChegada: '', informacoes: '' }),
    hosp: () => ({ codigo: '', local: '', cidade: '', entrada: '', horaEntrada: '', saida: '', horaSaida: '', incluso: '' }),
  };
  // recibo avulso começa com um trecho vazio; recibos antigos podem não ter ônibus ou pagamento
  const vazio = () => ({ passageiros: [], locGeral: '', ciaGeral: '', trechos: [NOVO.trecho()], onibus: [], hospedagens: [], bagGeral: [], informacoes: '', valor: '', pagamento: [], pag: { total: '', forma: '', parcelas: '', pago: '' } });
  const completar = (d) => ({ ...vazio(), ...d, onibus: d.onibus || [], pag: d.pag || vazio().pag });

  let celular = false, empresa = null;

  // ---------- os dados do recibo a partir do orçamento ----------
  function montarD(o) {
    const vs = P.trechosVoo(o), c = P.aceita(o);
    const op = (ti) => P.op(o, c.escolha[ti]);
    const locs = vs.map((ti) => { const e = o.emissoes.find((x) => x.trecho === ti && !x.cancelada); return e ? e.localizador : ''; });
    const cias = vs.map((ti) => op(ti).cia || op(ti).site);
    // mesmo localizador (ou mesma cia) em todos os voos vai no "geral"; diferente, vai em cada trecho
    const mesmoLoc = !!locs[0] && locs.every((l) => l === locs[0]), mesmaCia = cias.every((x) => x === cias[0]);
    const v = P.valorFinal(o) || 0, r = Math.min(v, o.receb.recebido || 0);
    return {
      passageiros: o.passageirosLista.map((p) => p.nome), locGeral: mesmoLoc ? locs[0] : '', ciaGeral: mesmaCia ? cias[0] : '',
      trechos: vs.map((ti, k) => { const x = op(ti), t = o.trechos[ti], mais = /\+(\d)$/.exec(x.chega);
        return { locEsp: mesmoLoc ? '' : locs[k], ciaEsp: mesmaCia ? '' : cias[k],
          partida: lugar(x.de || t.de), dataPartida: dLonga(x.data), horaPartida: x.sai,
          destino: lugar(x.para || t.para), dataChegada: dLonga(diaMais(x.data, mais ? +mais[1] : 0)), horaChegada: x.chega.replace(/ \+\d$/, ''),
          paradas: (x.escalasOnde || []).filter((e) => e[0]).map((e) => (e[1] ? `${e[0]} - ${e[1]}` : e[0])),
          duracaoTotal: x.duracao || '',
          bagEsp: [x.mala_mao === 0 ? 'Mala de mão não inclusa' : 'Mala de mão inclusa', x.bagagem ? `${x.bagagem} mala${x.bagagem > 1 ? 's' : ''} despachada${x.bagagem > 1 ? 's' : ''} inclusa${x.bagagem > 1 ? 's' : ''}` : 'Mala despachada não inclusa'] }; }),
      onibus: [], hospedagens: [], bagGeral: [], informacoes: '', valor: brl(v), pagamento: [],
      pag: { total: reais(v), forma: o.receb.forma === 'parcelado' ? 'parcelado' : o.receb.forma || 'pix', parcelas: String(o.receb.parcelas || ''), pago: reais(r) },
    };
  }

  // ---------- bloco de pagamento da folha (sem valor, a folha fica sem o bloco, como no recibo antigo) ----------
  function contaPag(p) {
    const t = O.lerReais(p.total) || 0, pg = Math.min(t, O.lerReais(p.pago) || 0), n = Math.max(1, +p.parcelas || 1);
    const forma = { pix: 'Pix', dinheiro: 'Dinheiro', cartao: 'Cartão de crédito à vista', parcelado: `Cartão de crédito em ${n}x de ${brl(Math.round(t / n))}` }[p.forma] || '';
    const quit = t > 0 && pg >= t;
    return { t, pg, falta: t - pg, forma, quit, selo: quit ? '✓ Pago' : pg ? 'Pago em parte' : 'A pagar' };
  }
  const pagHtml = (k) => (!k.t ? '' : `<div class="bloco pg-d"><div class="pg-d-cab"><span class="pg-rot">💰 PAGAMENTO</span><span class="pg-selo ${k.quit ? 'ok' : ''}">${k.selo}</span></div>
    <div class="pg-l"><span>Valor da viagem</span><i></i><b>${brl(k.t)}</b></div>${k.forma ? `<div class="pg-l"><span>Forma de pagamento</span><i></i><b>${esc(k.forma)}</b></div>` : ''}
    ${k.pg && !k.quit ? `<div class="pg-l"><span>Já pago</span><i></i><b>− ${brl(k.pg)}</b></div>` : ''}
    <div class="pg-d-tot"><span class="pg-rot">${k.quit ? 'PAGAMENTO QUITADO' : k.pg ? 'FALTA PAGAR' : 'TOTAL'}</span><b>${brl(k.quit ? k.t : k.falta)}</b></div></div>`);
  KVRecibo.pagamento = (D) => pagHtml(contaPag(D.pag));

  // ---------- formulário: cada campo aponta pro lugar no D (data-d="trechos.0.partida"); data-l = uma linha por item ----------
  // opções: cab = html do cabeçalho; avulso = dá pra pôr e tirar trechos; salvar = botão Salvar na barra (aba Recibos)
  function form(RD, { cab = '', avulso = false, salvar = false } = {}) {
    const campo = (cam, rot, cls = '', ph = '') => { const v = cam.split('.').reduce((x, k) => (x == null ? x : x[k]), RD) ?? '';
      return `<label class="r-c ${cls}"><span>${rot}</span>${Array.isArray(v) ? `<textarea data-d="${cam}" data-l rows="${Math.max(2, v.length)}" placeholder="${esc(ph || 'uma linha por item')}">${esc(v.join('\n'))}</textarea>` : `<input data-d="${cam}" value="${esc(v)}" placeholder="${esc(ph)}">`}</label>`; };
    const texto = (cam, rot, ph, v) => `<label class="r-c r-full"><span>${rot}</span><textarea data-d="${cam}" rows="2" placeholder="${esc(ph)}">${esc(v)}</textarea></label>`;
    const grupo = (titulo, corpo, extra = '') => `<fieldset class="r-g"><legend>${titulo}${extra}</legend>${corpo}</fieldset>`;
    const tira = (attr, i, nome) => `<button class="btn-x" ${attr}="${i}" aria-label="Tirar ${nome}"><i data-lucide="x"></i></button>`;
    return `<div class="r-grid"><div class="r-esq">${cab}
      ${grupo('Passageiros', campo('passageiros', 'Um nome por linha', 'r-full'))}
      ${grupo('Localizador e cia', campo('locGeral', 'Localizador geral', '', 'vazio = um por trecho') + campo('ciaGeral', 'Cia aérea geral'))}
      ${RD.trechos.map((t, i) => grupo(`Trecho ${i + 1}`, campo(`trechos.${i}.locEsp`, 'Localizador') + campo(`trechos.${i}.ciaEsp`, 'Cia aérea')
        + campo(`trechos.${i}.partida`, 'Partida', 'r-full', 'ex.: Campinas (VCP)') + campo(`trechos.${i}.dataPartida`, 'Data', '', 'dd/mm/aaaa') + campo(`trechos.${i}.horaPartida`, 'Hora', '', '00:00')
        + campo(`trechos.${i}.destino`, 'Destino', 'r-full', 'ex.: Lisboa (LIS)') + campo(`trechos.${i}.dataChegada`, 'Data', '', 'dd/mm/aaaa') + campo(`trechos.${i}.horaChegada`, 'Hora', '', '00:00')
        + campo(`trechos.${i}.paradas`, 'Paradas', 'r-full', 'ex.: São Paulo (GRU) - 1h05') + campo(`trechos.${i}.duracaoTotal`, 'Duração total')
        + campo(`trechos.${i}.bagEsp`, 'Bagagem', 'r-full'), avulso ? tira('data-tira-tr', i, `o trecho ${i + 1}`) : '')).join('')}
      ${RD.onibus.map((b, i) => grupo(`Ônibus ${i + 1}`, campo(`onibus.${i}.empresa`, 'Empresa', '', 'ex.: Cometa') + campo(`onibus.${i}.bilhete`, 'Bilhete / localizador')
        + campo(`onibus.${i}.placa`, 'Placa do ônibus', 'r-full', 'ex.: QXB-4F21')
        + campo(`onibus.${i}.partida`, 'Saída', 'r-full', 'rodoviária ou cidade') + campo(`onibus.${i}.dataPartida`, 'Data', '', 'dd/mm/aaaa') + campo(`onibus.${i}.horaPartida`, 'Hora', '', '00:00')
        + campo(`onibus.${i}.destino`, 'Chegada', 'r-full', 'rodoviária ou cidade') + campo(`onibus.${i}.dataChegada`, 'Data', '', 'dd/mm/aaaa') + campo(`onibus.${i}.horaChegada`, 'Hora', '', '00:00')
        + texto(`onibus.${i}.informacoes`, 'Informações', 'ex.: poltronas 12 e 13, embarque na plataforma 8', b.informacoes), tira('data-tira-onibus', i, `o ônibus ${i + 1}`))).join('')}
      ${RD.hospedagens.map((h, i) => grupo(`Hospedagem ${i + 1}`, campo(`hospedagens.${i}.codigo`, 'Código de confirmação', 'r-full') + campo(`hospedagens.${i}.local`, 'Hotel', 'r-full') + campo(`hospedagens.${i}.cidade`, 'Cidade', 'r-full')
        + campo(`hospedagens.${i}.entrada`, 'Entrada', '', 'dd/mm/aaaa') + campo(`hospedagens.${i}.horaEntrada`, 'Hora', '', '14:00') + campo(`hospedagens.${i}.saida`, 'Saída', '', 'dd/mm/aaaa') + campo(`hospedagens.${i}.horaSaida`, 'Hora', '', '12:00')
        + campo(`hospedagens.${i}.incluso`, 'O que está incluso', 'r-full', 'ex.: café da manhã'), tira('data-tira-hosp', i, `a hospedagem ${i + 1}`))).join('')}
      <div class="r-adds">${avulso ? '<button class="r-ad" data-add-tr aria-label="Adicionar trecho"><i data-lucide="plane-takeoff"></i><span class="rot"><span class="pre">Adicionar </span>trecho</span></button>' : ''}<button class="r-ad" data-add-onibus aria-label="Adicionar ônibus"><i data-lucide="bus"></i><span class="rot"><span class="pre">Adicionar </span>ônibus</span></button><button class="r-ad" data-add-hosp aria-label="Adicionar hospedagem"><i data-lucide="hotel"></i><span class="rot"><span class="pre">Adicionar </span>hospedagem</span></button></div>
      ${grupo('Bagagem e informações', campo('bagGeral', 'Franquia de bagagem geral', 'r-full') + `<label class="r-c r-full"><span>Informações</span><textarea data-d="informacoes" rows="3" placeholder="ex.: chegar 2h antes, documento com foto">${esc(RD.informacoes)}</textarea></label>`)}
      ${grupo('Valor e pagamento', campo('pag.total', 'Valor total (R$)') + campo('pag.pago', 'Já pago (R$)')
        + `<label class="r-c ${RD.pag.forma === 'parcelado' ? '' : 'r-full'}"><span>Forma</span><select data-d="pag.forma" data-combo="nao">${FORMAS_R.map(([k, n]) => `<option value="${k}" ${k === RD.pag.forma ? 'selected' : ''}>${n}</option>`).join('')}</select></label>`
        + (RD.pag.forma === 'parcelado' ? campo('pag.parcelas', 'Parcelas') : ''))}</div>
    <div class="r-dir"><div class="r-barra"><div class="seg" role="group" aria-label="Formato"><button data-r-fmt="0" aria-pressed="${!celular}">A4</button><button data-r-fmt="1" aria-pressed="${celular}">Celular</button></div>
        ${salvar ? '<button class="btn" data-salva-recibo><i data-lucide="check"></i>Salvar</button>' : ''}
        <button class="btn primario" data-baixa-recibo><i data-lucide="file-down"></i>Baixar PDF</button></div>
      <div class="r-prev"><div class="r-folha" data-folha></div></div></div></div>`;
  }

  // ---------- prévia: a folha tem largura fixa (680, ou 390 no celular); aqui ela é reduzida pra caber ----------
  const CFG = new WeakMap(); // caixa → { rd, refazer, mexeu, salvar }
  function desenhar(box) {
    const f = box.querySelector('[data-folha]'), c = CFG.get(box); if (!f || !c || !c.rd()) return;
    const r = KVRecibo.montar(f, c.rd(), celular), k = Math.min(1, (f.parentElement.clientWidth - 24) / r.offsetWidth);
    r.style.zoom = k;
    marcar(box);
  }
  // ---------- a prévia acompanha o formulário: o campo em foco rola a folha até o bloco dele, que fica marcado ----------
  const ALVO = { passageiros: '.bloco-pass', locGeral: '.bloco-loc', ciaGeral: '.bloco-loc', trechos: '.trecho:not(.onibus)', onibus: '.trecho.onibus',
    hospedagens: '.hospedagem', bagGeral: '.bloco-bag', informacoes: '.bloco-info', pag: '.pg-d' };
  let focoCam = '';
  function marcar(box) {
    box.querySelectorAll('#recibo .r-foco').forEach((e) => e.classList.remove('r-foco'));
    const [k, i] = focoCam.split('.'), sel = ALVO[k]; if (!sel) return null;
    const b = box.querySelectorAll(`#r-corpo ${sel}`)[/^\d+$/.test(i) ? +i : 0];
    if (b) b.classList.add('r-foco');
    return b;
  }
  // sempre = acabou de focar; digitando, só rola se o começo do bloco saiu da vista (o bloco pode ter acabado de aparecer)
  function acompanhar(box, sempre) {
    const b = marcar(box), pv = box.querySelector('.r-prev'); if (!b || !pv) return;
    const r = b.getBoundingClientRect(), p = pv.getBoundingClientRect();
    if (!sempre && r.top >= p.top && r.top <= p.bottom - 40) return;
    pv.scrollTo({ top: pv.scrollTop + r.top - p.top - 12, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }

  // html2canvas e jsPDF só são baixados quando alguém baixa um recibo
  const scripts = {};
  const carregar = (src) => (scripts[src] = scripts[src] || new Promise((ok, erro) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => { delete scripts[src]; erro(new Error('Não deu pra baixar o gerador de PDF; confira a internet')); }; document.head.append(s); }));
  const fonte = () => { if (!document.querySelector('link[data-sora]')) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.dataset.sora = '1'; l.href = 'https://fonts.googleapis.com/css2?family=Sora:wght@300;400;500;600;700&display=swap'; document.head.append(l); } };
  async function carregarEmpresa() {
    if (empresa) return empresa;
    try { empresa = await KVApi.empresa(); } catch (e) { empresa = {}; }
    KVRecibo.empresa(empresa);
    return empresa;
  }
  const semEmpresa = () => empresa && !empresa.cnpj && !empresa.tel;

  // liga uma caixa (o miolo da emissão ou a janela da aba Recibos) uma vez; chamar de novo só troca a configuração
  // cfg: rd() = o D aberto; refazer(foco) = redesenha o formulário; mexeu() = avisa que mudou; salvar() = grava (Salvar e Baixar PDF)
  function caixa(box, cfg) {
    fonte(); const novo = !CFG.has(box); CFG.set(box, cfg);
    carregarEmpresa().then(() => desenhar(box));
    if (!novo) return;
    new ResizeObserver(() => desenhar(box)).observe(box);
    const c = () => CFG.get(box);
    box.addEventListener('input', (e) => {
      const el = e.target, RD = c().rd(); if (el.dataset.d == null || !RD || !box.querySelector('.r-grid')) return;
      const ks = el.dataset.d.split('.'), ult = ks.pop(), alvo = ks.reduce((x, k) => x[k], RD);
      alvo[ult] = el.hasAttribute('data-l') ? el.value.split('\n').map((x) => x.trim()).filter(Boolean) : el.value;
      c().mexeu(); desenhar(box); acompanhar(box, false);
    });
    box.addEventListener('change', (e) => { if (e.target.dataset.d === 'pag.forma') c().refazer('[data-d="pag.forma"]'); });
    box.addEventListener('focusin', (e) => { if (e.target.dataset?.d == null || !box.querySelector('.r-grid')) return; focoCam = e.target.dataset.d; acompanhar(box, true); });
    box.addEventListener('focusout', (e) => { if (e.relatedTarget?.dataset?.d == null && box.querySelector('.r-grid')) { focoCam = ''; marcar(box); } });
    box.addEventListener('click', async (e) => {
      const b = e.target.closest('button'), RD = c().rd(); if (!b || !RD || !box.querySelector('.r-grid')) return;
      const pos = (lista, nome) => { RD[lista].push(NOVO[nome]()); c().mexeu(); return RD[lista].length - 1; };
      const sai = (lista, i, foco) => { RD[lista].splice(i, 1); c().mexeu(); c().refazer(foco); };
      if (b.hasAttribute('data-add-hosp')) c().refazer(`[data-d="hospedagens.${pos('hospedagens', 'hosp')}.codigo"]`);
      else if (b.hasAttribute('data-add-onibus')) c().refazer(`[data-d="onibus.${pos('onibus', 'onibus')}.empresa"]`);
      else if (b.hasAttribute('data-add-tr')) c().refazer(`[data-d="trechos.${pos('trechos', 'trecho')}.partida"]`);
      else if (b.dataset.tiraHosp != null) sai('hospedagens', +b.dataset.tiraHosp, '[data-add-hosp]');
      else if (b.dataset.tiraOnibus != null) sai('onibus', +b.dataset.tiraOnibus, '[data-add-onibus]');
      else if (b.dataset.tiraTr != null) sai('trechos', +b.dataset.tiraTr, '[data-add-tr]');
      else if (b.dataset.rFmt != null) { celular = b.dataset.rFmt === '1'; box.querySelectorAll('[data-r-fmt]').forEach((x) => x.setAttribute('aria-pressed', x === b)); desenhar(box); }
      else if (b.hasAttribute('data-salva-recibo')) { try { await c().salvar(); KVShell.aviso('Recibo salvo'); } catch (err) { KVShell.aviso(err.message, { erro: true }); } }
      else if (b.hasAttribute('data-baixa-recibo')) {
        const txt = b.innerHTML; b.disabled = true; b.innerHTML = '<i data-lucide="loader"></i>Gerando o PDF…'; KVShell.icones();
        // guarda antes de baixar (é o recibo que foi pro cliente); se não der pra guardar, o PDF sai assim mesmo
        try { await c().salvar(); } catch (err) { KVShell.aviso('O PDF vai sair, mas o recibo não foi salvo: ' + err.message, { erro: true }); }
        try {
          await Promise.all([carregar('https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js'), carregar('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js')]);
          await KVRecibo.pdf(RD, celular);
        } catch (err) { KVShell.aviso('Erro ao gerar o PDF: ' + err.message, { erro: true }); }
        finally { b.disabled = false; b.innerHTML = txt; KVShell.icones(); }
      }
    });
  }

  // ---------- passo Recibo da emissão: um recibo por orçamento; o que foi mexido à mão (ou já salvo) fica até "Refazer" ----------
  let RD = null, doOrc = null, mexido = false, salvo = false, oAtual = null;
  function passo(o) {
    if (doOrc !== o.id) { doOrc = o.id; mexido = false; salvo = false; RD = null; }
    if (!mexido || !RD) RD = montarD(o);
    const vs = P.trechosVoo(o), falta = vs.filter((ti) => !o.emissoes.some((e) => e.trecho === ti)).length;
    const cab = `<div class="r-cab"><h3>Recibo</h3><small data-r-estado>${mexido ? (salvo ? 'salvo na aba Recibos' : 'editado à mão') : 'preenchido pelo sistema'}</small>
        ${mexido ? '<button class="btn fantasma r-refaz" data-refaz-recibo><i data-lucide="rotate-ccw"></i>Refazer com os dados do sistema</button>' : ''}</div>
      ${falta ? `<small class="r-aviso">Falta emitir ${falta} voo${falta > 1 ? 's' : ''}: o localizador ainda fica vazio.</small>` : ''}
      ${semEmpresa() ? '<small class="r-aviso">Os dados da empresa (CNPJ, telefone, logo) ainda não foram preenchidos. <a href="empresa.html" style="color:var(--orange)">Preencher em Configurações</a></small>' : ''}`;
    return form(RD, { cab });
  }
  function redesenhar(app, foco) {
    const g = app.querySelector('.r-grid'); if (!g) return;
    const tmp = document.createElement('div'); tmp.innerHTML = passo(oAtual); g.replaceWith(tmp.firstElementChild);
    KVShell.icones(); desenhar(app); const f = foco && app.querySelector(foco); if (f) f.focus();
  }
  async function ligar(app, o) {
    oAtual = o;
    caixa(app, {
      rd: () => RD,
      refazer: (foco) => redesenhar(app, foco),
      mexeu: () => { if (!mexido) { mexido = true; salvo = false; const c = app.querySelector('[data-r-estado]'); if (c) c.textContent = 'editado à mão'; } },
      salvar: async () => { await KVApi.acao('recibo.salvar', { orcamento_id: o.id, dados: RD }, { quieto: true }); salvo = true; },
    });
    if (!app.dataset.reciboLigado) {
      app.dataset.reciboLigado = '1';
      app.addEventListener('click', (e) => { const b = e.target.closest('[data-refaz-recibo]'); if (b && app.querySelector('.r-grid')) { mexido = false; salvo = false; redesenhar(app); } });
    }
    // recibo já salvo deste orçamento: abre como ficou (quem quiser, refaz com os dados do sistema)
    const [, lista] = await Promise.all([carregarEmpresa(), mexido ? null : KVApi.recibos().catch(() => [])]);
    const r = lista && lista.find((x) => x.orcamento_id === o.id);
    if (r && doOrc === o.id && !mexido) { RD = completar(r.dados); mexido = true; salvo = true; }
    if (r || semEmpresa()) redesenhar(app); else desenhar(app);
  }

  Object.assign(KVRecibo, { passo, ligar, form, caixa, vazio, completar });
})();
