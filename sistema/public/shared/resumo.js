/* Resumo escrito da pesquisa, pra colar no WhatsApp: o "Em função site" do documento antigo, montado com o que está lançado.
   Mesma ordem do documento: quem e a rota; depois um bloco por site (na ordem em que o site apareceu), com cada opção
   (trecho, companhia, data, saída, chegada, escalas, tempo, malas, milhas e valor); por último o Skyscanner.
   Linha sem dado não aparece. O valor em R$ só sai pra quem recebe o valor da milha (o dono).
   Precisa de orc.js e proposta.js antes. */
(function () {
  const O = KVOrc;
  const DIVISA = '━━━━━━━━━━━━';
  // R$ com espaço comum (o toLocaleString põe um espaço que não quebra, e no WhatsApp isso cola estranho)
  const brl = (c) => O.fmt.brl(c).replace(/\s/g, ' ');
  const nomeSite = (s) => (s === 'TudoAzul' ? 'Azul' : s);
  const CIA_DO_SITE = { Latam: 'Latam', TudoAzul: 'Azul' };
  const lugar = (cod) => { const c = O.cidadeCurta(cod); return c === cod ? cod : `${c} ${cod}`; };
  const dataLonga = (iso) => iso.split('-').reverse().join('/');
  // "06:10 +1": chega N dias depois da saída
  const diasDepois = (chega) => { const m = / \+(\d)$/.exec(chega); return m ? +m[1] : 0; };
  const somaDias = (iso, n) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return O.isoDia(d).split('-').reverse().slice(0, 2).join('/'); };

  function escalas(op) {
    const n = op.escalas;
    if (!n) return 'Voo direto';
    const onde = op.escalasOnde;
    if (!onde || onde.length !== n) return `${n} escala${n > 1 ? 's' : ''}`;
    const um = ([l, t]) => (t ? `${l} (${t})` : l);
    const lista = onde.length === 1 ? um(onde[0]) : `${onde.slice(0, -1).map(um).join(', ')} e em ${um(onde[onde.length - 1])}`;
    return `${n} escala${n > 1 ? 's' : ''} em ${lista}`;
  }

  // destaque "Taxa total ida e volta": a taxa é da viagem toda (Azul, Interline só mostram no fim), sai numa linha separada
  const RE_JUNTA = /taxa total ida e volta/i, taxaJunta = (op) => O.taxaDe(op) && RE_JUNTA.test(op.destaque || '');

  function opcao(o, op, comValor) {
    const t = o.trechos[op.trecho], prog = O.site(op.site).programa;
    const vm = prog ? O.valorMilhaPadrao(prog) : 0, junta = taxaJunta(op), taxa = junta ? 0 : O.taxaDe(op);
    const valor = (milhas) => brl(Math.round(milhas * vm / 1e4) + (op.dinheiro || 0) + taxa);
    // companhia igual ao site: no site da própria companhia (Latam, TudoAzul) ela aparece; nos outros (Smiles...) é só o site
    const cia = [op.cia === op.site ? CIA_DO_SITE[op.site] : op.cia, op.voo].filter(Boolean).join(' · ');
    const linhas = ['', `${KVProp.nomeTrecho(o, op.trecho, true)}:`];
    if (cia) linhas.push(`(${cia})`);
    if (op.consolidadora) linhas.push(`- Consolidadora: ${op.consolidadora}`);
    if (op.destaque && !junta && !(O.taxaInclusa(op) && RE_JUNTA.test(op.destaque))) linhas.push(`- ${op.destaque}`);
    const depois = diasDepois(op.chega);
    linhas.push(`- ${dataLonga(op.data)}`, `- ${op.sai} - ${lugar(op.de || t.de)}`,
      `- ${op.chega.replace(/ \+\d$/, '')} - ${lugar(op.para || t.para)}${depois ? ` (chegando no dia ${somaDias(op.data, depois)})` : ''}`,
      `- ${escalas(op)}`);
    if (op.cabine) linhas.push(`- Cabine: ${op.cabine}`);
    if (op.duracao) linhas.push(`- Tempo de Viagem: ${op.duracao}`);
    if (op.mala_mao != null) linhas.push(`- Mala de mão: ${op.mala_mao ? 'Inclusa' : 'Não Inclusa'}`);
    if (op.bagagem) linhas.push(`- Mala Despachada: ${op.bagagem}`);
    const comMala = op.milhas_mala && op.milhas_mala !== op.milhas;
    // consolidadora: em dinheiro, sem milhas
    if (op.inclusa_em) linhas.push('Valor: incluído no valor da ida');
    else if (O.doGrupo(op)) linhas.push(`Valor${o.opcoes.some((v) => v.inclusa_em === op.id) ? ' da ida e volta' : ''}, todos os passageiros: ${brl(op.preco)}`);
    else if (op.milhas == null) linhas.push(`Valor: ${brl(op.preco)}`);
    else linhas.push(`Quantidade de Milhas: ${O.fmt.pts(op.milhas)}${comMala ? ` ou ${O.fmt.pts(op.milhas_mala)} com mala` : ''}${op.dinheiro ? ` + ${brl(op.dinheiro)} em dinheiro` : ''}${taxa ? ` + ${brl(taxa)}${op.dinheiro ? ' de taxa' : ''}` : ''}`);
    if (comValor && vm && op.milhas != null) linhas.push(`Valor: ${valor(op.milhas)}${comMala ? ` ou ${valor(op.milhas_mala)} com mala` : ''}`);
    if (op.obs) linhas.push(op.obs);
    return linhas;
  }

  // total da viagem no site, embaixo da volta (ou do último trecho): valor com as taxas, por pessoa.
  // A linha da taxa total só sai quando ela é da viagem toda; se cada voo já mostra a sua, não repete.
  // Só quando dá pra saber com qual voo somar (uma opção em cada trecho anterior) e todas as taxas foram anotadas.
  function total(o, op, doSite, comValor) {
    const idx = O.roteiros(o).find((r) => r.includes(op.trecho));
    if (idx.length < 2 || op.trecho !== idx[idx.length - 1]) return null;
    const antes = idx.slice(0, -1).map((ti) => doSite.filter((x) => x.trecho === ti));
    if (antes.some((l) => l.length !== 1)) return null;
    const voos = [...antes.flat(), op], junta = voos.find(taxaJunta);
    if (voos.some((x) => x.milhas == null || (!junta && !O.taxaInclusa(x) && x.taxa == null))) return null;
    const taxa = junta ? junta.taxa : voos.reduce((s, x) => s + O.taxaDe(x), 0);
    const vm = O.valorMilhaPadrao(O.site(op.site).programa);
    const soma = (milhas) => brl(voos.reduce((s, x) => s + Math.round(milhas(x) * vm / 1e4) + (x.dinheiro || 0), taxa));
    const semMala = soma((x) => x.milhas), comMala = soma((x) => x.milhas_mala || x.milhas);
    const linhas = [], viagem = KVProp.nomeTrecho(o, op.trecho) === 'Volta' ? ' ida e volta' : '';
    if (junta) linhas.push('', `Taxa total${viagem}: ${brl(taxa)}`);
    if (comValor && vm) linhas.push('', `Valor total${viagem} com taxa: ${semMala}${comMala !== semMala ? ` ou ${comMala} com mala` : ''}`);
    return { linhas, junta };
  }

  // Skyscanner: a mais barata de cada trecho, somada; sem opção lançada, o que foi anotado à mão no documento antigo
  // com roteiros, a soma é de cada roteiro (não dá pra somar Lisboa com Porto)
  function skyscanner(o) {
    const rs = O.roteiros(o);
    if (rs.length === 1) return skyRoteiro(o, rs[0], 'Skyscanner', o.skyscanner, 0);
    return rs.flatMap((idx, k) => skyRoteiro(o, idx, `Skyscanner roteiro ${O.letra(k)}`, null, k));
  }
  function skyRoteiro(o, idx, rot, anotado, r) {
    const s = KVSky.de(o, r);
    if (s.valor || s.texto) return [`${rot}: ${[s.valor ? `${brl(s.valor)} por pessoa` : '', s.texto].filter(Boolean).join(s.texto.includes('\n') ? '\n' : ' · ')}`];
    const din = idx.map((ti) => o.opcoes.filter((x) => x.trecho === ti && O.site(x.site).teto).sort((a, b) => a.preco - b.preco)[0]).filter(Boolean);
    // várias anotações (uma por trecho, "BOS a GRU:") começam na linha de baixo
    if (!din.length) return anotado ? [`${rot}:${/^[^\n]*:\n/.test(anotado) ? '\n' : ' '}${anotado}`] : [];
    const cias = [...new Set(din.map((x) => x.cia).filter((c) => c && c !== 'Skyscanner'))];
    return [`${rot}: ${brl(din.reduce((s, x) => s + x.preco, 0))}`,
      ...din.map((x) => `${KVProp.nomeTrecho(o, x.trecho, true)} ${O.dataCurta(x.data)}`),
      ...(cias.length ? [`Operado por ${cias.join('/')}`] : []),
      ...din.filter((x) => x.duracao).map((x) => `${KVProp.nomeTrecho(o, x.trecho, true)} ${x.duracao}`)];
  }

  function resumo(o, { comValor = true } = {}) {
    // uma linha de rota por roteiro (Lisboa ou Porto)
    const rotas = O.roteiros(o).map((idx) => { const ts = idx.map((i) => o.trechos[i]);
      return (ts.length === 2 && ts[1].para === ts[0].de ? [ts[0].de, ts[0].para] : [ts[0].de, ...ts.map((t) => t.para)]).map(lugar).join(' → '); });
    const linhas = [`*${o.contato.nome.trim()}*`, ...(rotas.length > 1 ? rotas.map((r, k) => `Roteiro ${O.letra(k)}: ${r}`) : rotas)];
    // sites na ordem em que apareceram na pesquisa; dentro do site, por trecho, dia e horário
    // voos que a K&V vende: em pontos e de consolidadora (o Skyscanner vai no fim, como referência)
    const pontos = o.opcoes.filter((x) => !O.site(x.site).teto).sort((a, b) => a.id - b.id);
    const sites = [...new Set(pontos.map((x) => x.site))];
    sites.forEach((s) => {
      linhas.push('', `*${nomeSite(s)}*`);
      const doSite = pontos.filter((x) => x.site === s), somadas = new Set();
      doSite.sort((a, b) => a.trecho - b.trecho || a.data.localeCompare(b.data) || a.sai.localeCompare(b.sai))
        .forEach((op) => {
          linhas.push(...opcao(o, op, comValor));
          const t = total(o, op, doSite, comValor);
          if (t) { linhas.push(...t.linhas); somadas.add(t.junta); }
        });
      // taxa da viagem toda que não entrou em nenhum total: sai sozinha no fim do site
      doSite.filter((x) => taxaJunta(x) && !somadas.has(x)).forEach((x) => linhas.push('', `Taxa total ida e volta: ${brl(x.taxa)}`));
      linhas.push('', DIVISA);
    });
    const sky = skyscanner(o);
    if (sky.length) linhas.push('', ...sky);
    return linhas.join('\n');
  }

  window.KVResumo = { resumo };
})();
