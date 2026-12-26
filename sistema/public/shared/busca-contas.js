/* Busca de contas de pontos: transforma frase em filtro ("sem clube", "smiles 50 mil com vaga ou latam até 10 mil") e confere quem bate.
   Não mexe na tela. Teste: node scripts/teste-busca-contas.mjs
   Filtro = alternativas (o "ou"); cada uma = { grupos, fora, nomes, foraNomes, total, qtd }. Grupo = { progs, conds }: UMA conta tem que cumprir tudo.
   Condição negada sem programa ("sem clube") vale pra pessoa toda: nenhuma conta dela tem clube.
   Pessoa = { nome, total, contas: { smiles: { prog, saldo, clube, marca, usados, limite, vence: { dias } | null, cat } } } */
globalThis.KVBusca = (() => {
  const PROGS = { smiles: 'Smiles', latam: 'Latam', azul: 'TudoAzul', livelo: 'Livelo' };
  const CATS = { basico: 'Básico', topazio: 'Topázio', safira: 'Safira', diamante: 'Diamante' };
  const VENCE = 60; // "vencendo" sem dizer quando = o mesmo prazo dos avisos de hoje
  const pts = (n) => n.toLocaleString('pt-BR');
  const limpo = (t) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  const palavras = (l) => l.split(/[^\p{L}\p{N}]+/u), maiuscula = (w) => w[0].toUpperCase() + w.slice(1);
  const temNome = (nome, busca) => ` ${palavras(limpo(nome)).join(' ')} `.includes(` ${palavras(limpo(busca)).join(' ')} `);
  const alt = () => ({ grupos: [], fora: [], nomes: [], foraNomes: [], total: null, qtd: null });
  const novo = () => [alt()];

  // ---------- frase → pedaços ----------
  const F = '(?=\\s|$)', re = (s) => new RegExp('(?:' + s + ')' + F, 'y');
  const NUM = '(\\d+(?:[.,]\\d+)*)\\s*(milhao|milhoes|mil|mi|k)?';
  const MAIS = 'mais de|mais que|acima de|maior que', MIN = 'a partir de|pelo menos|(?:no )?minimo(?: de)?|com mais de', MENOS = 'menos de|menos que|abaixo de|menor que', MAX = 'ate|(?:no )?maximo(?: de)?';
  const NEG = '(?:(?:que |quem )?nao (?:tem|esta|estao|e|ha|possui)|sem|nao|nenhuma?|nada|zero)', MEIO = '(?: (?:ter|ser|de|da|do|com|na|no|conta|contas|problemas?|nenhuma?|pontos))*';
  const PG = '(tudo ?azul|azul|smiles?|latam(?: pass)?|latan|livelo|livello)', ART = '(?:(?:na|no|em|da|conta) )*';
  const COMP = `((?:com |tem )?(?:${MAIS}|${MIN}|${MENOS}|${MAX}|exatamente|so)) `;
  const UN = 'vagas?(?: livres?)?(?: (?:de |pra )?cpfs?)?(?: livres?)?|cpfs? (?:livres?|vagos?|sobrando)|cpfs?(?: (?:usados?|ocupados?|cadastrados?))?|beneficiarios?|contas?|programas?|pontos|pts|milhas';
  const R = {
    vence: re(`(${NEG} )?(?:(?:pontos|milhas) )?(?:venc\\w*|expir\\w*)(?:(?: (?:em|nos?|ate|proximos?|dentro|de|menos))* (\\d+) dias?)?`),
    dias: re('(?:nos? |em |ate |proximos )*(\\d+) dias?'),
    clubeDe: re(`(?:clubes?|club) (?:de |com )(?:${COMP})?${NUM}(?: pontos)?( ou mais| ou menos)?`),
    entre: re(`(total )?(?:de |com )?(?:entre|de) ${NUM} (?:e|a|ate) ${NUM}(?: (${UN}))?( no total| total)?`),
    num: re(`(total (?:de )?)?(?:${COMP})?${NUM}(?: (ou mais|pra cima|ou menos|pra baixo))?(?: (${UN}))?(?: (ou mais|ou menos))?( no total| total)?`),
    foraProg: re(`(?:(?:quem )?(?:nao tem|nao)|sem|exceto|fora|tirando|menos)(?: (?:ter|ser|de|da|do|com|na|no|conta|contas|nenhuma?))* ${PG}((?: (?:nem|ou) ${ART}${PG})*)`),
    soProg: re(`(?:so|somente|apenas)(?: (?:tem|na|no|com|conta))* ${PG}`),
    prog: re(`${PG}((?: ou ${ART}${PG})*)`),
    todas: re('(?:em )?tod[ao]s (?:as |os )?(?:contas|programas)'),
    semVaga: re(`(?:sem|nao tem|nenhuma|zero) (?:mais )?(?:vagas?|cpfs? livres?|beneficiarios? livres?)(?: livres?)?(?: (?:de |pra )?cpfs?)?|lotad[ao]s?|chei[ao]s?|esgotad[ao]s?`),
    quase: re('poucas vagas?(?: de cpf)?|quase (?:chei[ao]s?|lotad[ao]s?|sem vagas?)'),
    comVaga: re('vagas?(?: livres?)?(?: (?:de |pra )?cpfs?)?(?: livres?)?|cpfs? livres?'),
    semCpf: re('(?:sem|nenhum|nao tem) (?:cpfs?|beneficiarios?)(?: (?:usados?|cadastrados?))?'),
    zero: re('zerad[ao]s?|(?:sem|nao tem|nenhum) (?:saldo|pontos?|milhas)|saldo zero|zero pontos'),
    comSaldo: re('(?:com|tem) (?:saldo|pontos|milhas)|saldo'),
    clube: re(`(${NEG}${MEIO} )?(?:clubes?|club|assinaturas?)`),
    suspensa: re(`(${NEG}${MEIO} )?suspens\\w*`),
    bloqueada: re(`(${NEG}${MEIO} )?bloquead\\w*`),
    analise: re(`(${NEG}${MEIO} )?analise`),
    senha: re(`(${NEG}${MEIO} )?(?:problemas? (?:de|com|na) )?senhas?(?: errada| com problema)?`),
    problema: re(`(${NEG} )?(?:problemas?|avisos?)|(normal|normais|ok|em dia|regular)`),
    cat: re(`(${NEG}${MEIO} )?(basico|topazio|safira|diamante)`),
    ou: re('ou'),
    solto: re('com|que|tem|ter|quem|na|no|nas|nos|em|e|de|da|do|a|o|as|os|contas?|pessoas?|titular|titulares|mostrar?|mostra|ver|quero|livres?|esta|estao|mas|tambem|pontos|milhas|pts'),
  };
  const idProg = (t) => /azul/.test(t) ? 'azul' : /^smile/.test(t) ? 'smiles' : /^lat/.test(t) ? 'latam' : 'livelo';
  const progsEm = (t) => [...new Set((t.match(new RegExp(PG, 'g')) || []).map(idProg))];
  const numero = (n, u, emPontos) => { // "50" em pontos = 50 mil; "2.500" e "2500" = 2500; "1,5 milhão"
    const v = /^\d{1,3}(\.\d{3})+$/.test(n) ? +n.replace(/\./g, '') : +n.replace(/,/g, '.');
    return Math.round(v * (/^(milhao|milhoes|mi)$/.test(u) ? 1e6 : u || (emPontos && v < 1000) ? 1e3 : 1));
  };
  const faixa = (comp, v, sufixo, exatoSolto) => {
    const c = (comp || '').replace(/^(com|tem) (?!mais)/, '').replace(/^tem /, '').trim(), t = (x) => new RegExp(`^(?:${x})$`).test(c);
    if (/menos|baixo/.test(sufixo || '') || t(MAX)) return [null, v]; if (t(MENOS)) return [null, v - 1]; if (t(MAIS) || c === 'com mais de') return [v + 1, null];
    if (t('exatamente|so') || (v === 0 && !sufixo) || (exatoSolto && !comp && !sufixo)) return [v, v];
    return [v, null];
  };
  const campoDe = (un, total) => total || /^(vaga|cpfs? (l|v|s))/.test(un || '') ? (total ? 'total' : 'vagas') : /^(cpf|benef)/.test(un || '') ? 'cpf' : /^(conta|prog)/.test(un || '') ? 'qtd' : 'saldo';

  function pedacos(texto, nomes) {
    let s = limpo(texto).replace(/>=?/g, ' mais de ').replace(/<=?/g, ' menos de ').replace(/(\d|mil|k)\+/g, '$1 ou mais ').replace(/[,.;](?!\d)/g, ' ').replace(/[^\p{L}\p{N}.,\s-]/gu, ' ').replace(/\s+/g, ' ').trim();
    const pers = nomes.map((n) => [limpo(n), n]), ps = [], sobra = []; let i = 0;
    const tenta = (k) => { R[k].lastIndex = i; const m = R[k].exec(s); if (m) i = R[k].lastIndex; return m; };
    const nomeEm = (j) => pers.filter(([l]) => s.startsWith(l, j) && /^(\s|$)/.test(s.slice(j + l.length))).sort((a, b) => b[0].length - a[0].length)[0];
    const c = (k, v) => ps.push({ c: k, v });
    while (i < s.length) {
      if (s[i] === ' ') { i++; continue; }
      let m;
      const fn = /^(?:exceto|menos|fora|tirando|sem|nao) /.exec(s.slice(i)), nf = fn && nomeEm(i + fn[0].length);
      if (nf) { ps.push({ foraNome: nf[1] }); i += fn[0].length + nf[0].length; continue; }
      const nm = nomeEm(i); if (nm) { ps.push({ nome: nm[1] }); i += nm[0].length; continue; }
      if (m = tenta('vence')) c('vence', { nao: !!m[1], dias: m[2] ? +m[2] : VENCE });
      else if (m = tenta('dias')) c('vence', { nao: false, dias: +m[1] });
      else if (m = tenta('clubeDe')) c('clube', faixa(m[1], numero(m[2], m[3], true), m[4]));
      else if (m = tenta('entre')) { const k = campoDe(m[6], m[1] || m[7]), p = k === 'saldo' || k === 'total'; const b = numero(m[4], m[5], p), a = numero(m[2], m[3] || (p && +m[2] < 1000 ? m[5] : ''), p); c(k, a <= b ? [a, b] : [b, a]); }
      else if (m = tenta('num')) { const k = campoDe(m[6], m[1] || m[8]), p = k === 'saldo' || k === 'total'; c(k, faixa(m[2], numero(m[3], m[4], p), m[5] || m[7], k === 'cpf' || k === 'qtd')); }
      else if (m = tenta('foraProg')) ps.push({ fora: progsEm(m[0]) });
      else if (m = tenta('soProg')) { const id = idProg(m[1]); ps.push({ prog: [id] }, { fora: Object.keys(PROGS).filter((p) => p !== id) }); }
      else if (m = tenta('todas')) c('qtd', [4, 4]);
      else if (tenta('semVaga')) c('vagas', [0, 0]);
      else if (tenta('quase')) c('vagas', [1, 2]);
      else if (tenta('semCpf')) c('cpf', [0, 0]);
      else if (tenta('comVaga')) c('vagas', [1, null]);
      else if (tenta('zero')) c('saldo', [0, 0]);
      else if (tenta('comSaldo')) c('saldo', [1, null]);
      else if (m = tenta('clube')) c('clube', !m[1]);
      else if (m = tenta('suspensa')) c('suspensa', !m[1]);
      else if (m = tenta('bloqueada')) c('bloqueada', !m[1]);
      else if (m = tenta('analise')) c('analise', !m[1]);
      else if (m = tenta('senha')) c('senha', !m[1]);
      else if (m = tenta('problema')) c('problema', !m[1] && !m[2]);
      else if (m = tenta('cat')) c('cat', { nao: !!m[1], id: m[2] });
      else if (m = tenta('prog')) ps.push({ prog: progsEm(m[0]) });
      else if (tenta('ou')) ps.push({ ou: true });
      else if (!tenta('solto')) { const w = /^\S+/.exec(s.slice(i))[0]; if (w.length > 2 && pers.some(([l]) => palavras(l).includes(w))) ps.push({ nome: maiuscula(w) }); else sobra.push(w); i += w.length; }
    }
    return { ps, sobra };
  }

  // ---------- pedaços → filtro ----------
  const mesmos = (a, b) => a.length === b.length && a.every((x) => b.includes(x));
  function junta(conds, k, v) { // "mais de 10 mil" e depois "até 50 mil" viram uma faixa só
    const a = conds[k];
    if (Array.isArray(v) && Array.isArray(a) && k !== 'clube') { const n = [v[0] ?? a[0], v[1] ?? a[1]]; conds[k] = n[0] != null && n[1] != null && n[0] > n[1] ? v : n; } else conds[k] = v;
  }
  function monta(ps) {
    const a = alt(), conta = ps.filter((p) => p.prog || (p.c && p.c !== 'total' && p.c !== 'qtd'));
    // "50 mil na smiles e 30 mil na livelo": a condição vem antes do programa. Senão, vale pro programa que veio antes dela
    const antes = conta.length > 0 && !conta[0].prog && !!conta[conta.length - 1].prog;
    let g = null, fechado = false;
    ps.forEach((p) => {
      if (p.prog) { if (g && !g.progs.length) g.progs = p.prog; else a.grupos.push(g = { progs: p.prog, conds: {} }); fechado = antes; }
      else if (p.c === 'total' || p.c === 'qtd') junta(a, p.c, p.v);
      else if (p.c) { if (!g || fechado) { a.grupos.push(g = { progs: [], conds: {} }); fechado = false; } junta(g.conds, p.c, p.v); }
      else if (p.fora) a.fora = [...new Set([...a.fora, ...p.fora])];
      else if (p.nome) a.nomes.push(p.nome); else if (p.foraNome) a.foraNomes.push(p.foraNome);
    });
    return a;
  }
  const temAlgo = (a) => !!(a.grupos.length || a.fora.length || a.nomes.length || a.foraNomes.length || a.total || a.qtd);
  function entende(texto, nomes = []) {
    const { ps, sobra } = pedacos(texto, nomes), partes = [[]];
    ps.forEach((p) => p.ou ? partes.push([]) : partes[partes.length - 1].push(p));
    // "abel ou aurora" é uma lista de nomes, não duas buscas
    const soNomes = ps.length && ps.every((p) => p.nome || p.ou), comOu = partes.length > 1 && !partes[0].length;
    const alts = soNomes ? [monta(ps.filter((p) => p.nome))] : partes.map(monta).filter(temAlgo);
    alts.forEach((a, i) => { // "smiles clube ou senha": a segunda parte continua falando da Smiles
      const ant = alts[i - 1], u = ant && ant.grupos[ant.grupos.length - 1];
      if (u && u.progs.length && a.grupos.length === 1 && !a.grupos[0].progs.length) a.grupos[0].progs = [...u.progs];
    });
    return { alts, sobra, comOu: comOu && !soNomes, achou: alts.some(temAlgo) };
  }
  // soma o que foi entendido ao filtro que já está na tela (devolve um filtro novo)
  function soma(filtro, e) {
    const f = structuredClone(filtro), vem = structuredClone(e.alts); if (!vem.length) return f;
    if (!e.comOu) {
      const n = vem.shift(), a = f[f.length - 1];
      n.grupos.forEach((g) => {
        const ult = a.grupos[a.grupos.length - 1];
        let alvo = g.progs.length ? a.grupos.find((x) => mesmos(x.progs, g.progs)) || a.grupos.find((x) => !x.progs.length) : ult;
        if (!alvo) a.grupos.push(alvo = { progs: [], conds: {} });
        if (g.progs.length) alvo.progs = g.progs;
        Object.entries(g.conds).forEach(([k, v]) => junta(alvo.conds, k, v));
      });
      ['fora', 'nomes', 'foraNomes'].forEach((k) => { a[k] = [...new Set([...a[k], ...n[k]])]; });
      ['total', 'qtd'].forEach((k) => { if (n[k]) junta(a, k, n[k]); });
    }
    return [...f.filter(temAlgo), ...vem].length ? [...f.filter(temAlgo), ...vem] : novo();
  }

  // ---------- filtro → quem bate ----------
  const dentro = (v, [a, b]) => (a == null || v >= a) && (b == null || v <= b);
  const TESTE = {
    saldo: (c, v) => dentro(c.saldo, v), vagas: (c, v) => c.limite > 0 && dentro(Math.max(0, c.limite - c.usados), v), cpf: (c, v) => c.limite > 0 && dentro(c.usados, v),
    clube: (c, v) => Array.isArray(v) ? !!c.clube && dentro(c.clube, v) : !!c.clube === v,
    vence: (c, v) => !!(c.vence && c.vence.dias <= v.dias) !== v.nao, senha: (c, v) => (c.marca === 'senha') === v, suspensa: (c, v) => (c.marca === 'suspensa') === v, bloqueada: (c, v) => (c.marca === 'bloqueada') === v, analise: (c, v) => (c.marca === 'analise') === v,
    problema: (c, v) => !!c.marca === v, cat: (c, v) => c.prog === 'azul' && (limpo(c.cat || '') === v.id) !== v.nao,
  };
  const negada = (k, v) => v === false || (k === 'vence' && v.nao);
  const doGrupo = (c, g) => (!g.progs.length || g.progs.includes(c.prog)) && Object.entries(g.conds).every(([k, v]) => TESTE[k](c, v));
  function grupoOk(cs, g) {
    if (!g.progs.length && !Object.entries(g.conds).filter(([k, v]) => negada(k, v)).every(([k, v]) => cs.every((c) => TESTE[k](c, v)))) return false;
    return cs.some((c) => doGrupo(c, g));
  }
  function altOk(p, a) {
    const cs = Object.values(p.contas);
    return a.grupos.every((g) => grupoOk(cs, g)) && !a.fora.some((id) => p.contas[id]) && (!a.nomes.length || a.nomes.some((n) => temNome(p.nome, n))) && !a.foraNomes.some((n) => temNome(p.nome, n))
      && (!a.total || dentro(p.total, a.total)) && (!a.qtd || dentro(cs.length, a.qtd));
  }
  const passa = (p, f) => f.some((a) => altOk(p, a));
  // a conta é uma das que fizeram a pessoa aparecer? (as outras ficam apagadas)
  const contaBate = (p, c, f) => f.some((a) => altOk(p, a) && (!a.grupos.length || a.grupos.some((g) => doGrupo(c, g))));

  // ---------- filtro → texto ----------
  const redondo = (n) => n >= 1000 && n % 1000 === 0;
  const faixaTxt = ([a, b], um, varios = um) => { const n = (x) => `${pts(x)} ${x === 1 ? um : varios}`;
    if (a != null && b != null) return a === b ? n(a) : `${pts(a)} a ${n(b)}`;
    if (a != null) return redondo(a - 1) ? `mais de ${n(a - 1)}` : `${n(a)} ou mais`; return redondo(b + 1) ? `menos de ${n(b + 1)}` : `até ${n(b)}`; };
  const ig = (v, a, b) => v[0] === a && v[1] === b;
  const TEXTO = {
    saldo: (v) => ig(v, 0, 0) ? 'zerada' : ig(v, 1, null) ? 'com saldo' : faixaTxt(v, 'ponto', 'pontos'),
    vagas: (v) => ig(v, 0, 0) ? 'sem vaga de CPF' : ig(v, 1, null) ? 'com vaga de CPF' : faixaTxt(v, 'vaga livre', 'vagas livres'),
    cpf: (v) => ig(v, 0, 0) ? 'nenhum CPF usado' : faixaTxt(v, 'CPF usado', 'CPFs usados'),
    clube: (v) => Array.isArray(v) ? `clube de ${faixaTxt(v, 'ponto', 'pontos')}` : v ? 'com clube' : 'sem clube',
    vence: (v) => v.nao ? `nada vencendo em ${v.dias} dias` : `vencendo em ${v.dias} dias`, senha: (v) => v ? 'problema de senha' : 'sem problema de senha',
    suspensa: (v) => v ? 'suspensa' : 'não suspensa', bloqueada: (v) => v ? 'bloqueada' : 'não bloqueada', analise: (v) => v ? 'em análise' : 'não em análise', problema: (v) => v ? 'com problema' : 'sem problema', cat: (v) => (v.nao ? 'não é ' : '') + CATS[v.id],
  };
  // fichas da tela: [{ ou } | { partes: [{ t, prog?, tira() }] }]; tira() muda o filtro recebido
  function fichas(f) {
    const saida = [];
    f.forEach((a, i) => {
      if (i) saida.push({ ou: true });
      a.grupos.forEach((g) => { const some = () => { if (!g.progs.length && !Object.keys(g.conds).length) a.grupos.splice(a.grupos.indexOf(g), 1); };
        saida.push({ partes: [...(g.progs.length ? [{ t: g.progs.map((p) => PROGS[p]).join(' ou '), prog: g.progs[0], tira: () => { g.progs = []; some(); } }] : []),
          ...Object.entries(g.conds).map(([k, v]) => ({ t: TEXTO[k](v), tira: () => { delete g.conds[k]; some(); } }))] }); });
      a.fora.forEach((p) => saida.push({ partes: [{ t: `não tem ${PROGS[p]}`, tira: () => { a.fora = a.fora.filter((x) => x !== p); } }] }));
      if (a.qtd) saida.push({ partes: [{ t: faixaTxt(a.qtd, 'programa', 'programas'), tira: () => { a.qtd = null; } }] });
      if (a.total) saida.push({ partes: [{ t: faixaTxt(a.total, 'ponto', 'pontos') + ' no total', tira: () => { a.total = null; } }] });
      a.nomes.forEach((n) => saida.push({ partes: [{ t: n, tira: () => { a.nomes = a.nomes.filter((x) => x !== n); } }] }));
      a.foraNomes.forEach((n) => saida.push({ partes: [{ t: `menos ${n}`, tira: () => { a.foraNomes = a.foraNomes.filter((x) => x !== n); } }] }));
    });
    return saida;
  }
  const emTexto = (f) => fichas(f).map((x) => x.ou ? 'ou' : x.partes.map((p) => p.t).join(' ')).join(' · ').replace(/ · ou · /g, ' ou ');

  // ---------- sugestões enquanto digita ----------
  const CATALOGO = ['smiles', 'latam', 'tudoazul', 'livelo', 'com clube', 'sem clube', 'com vaga de cpf', 'sem vaga de cpf', 'poucas vagas de cpf', 'nenhum cpf usado', 'com saldo', 'zerada', 'vencendo em 30 dias', 'vencendo em 60 dias', 'nada vencendo',
    'problema de senha', 'sem problema de senha', 'suspensa', 'não suspensa', 'bloqueada', 'não bloqueada', 'em análise', 'com problema', 'sem problema', 'não tem smiles', 'não tem latam', 'não tem tudoazul', 'não tem livelo', 'só tem smiles', 'só tem latam', 'só tem tudoazul', 'só tem livelo',
    'todos os programas', '1 programa', 'básico', 'topázio', 'safira', 'diamante'];
  function completa(texto, nomes) { // frases inteiras que começam com o que já foi digitado
    const w = limpo(texto).trim().split(/\s+/).filter(Boolean); if (!w.length) return CATALOGO.slice();
    for (let i = 0; i < w.length; i++) {
      const cab = w.slice(0, i).join(' '), rabo = w.slice(i);
      if (cab && entende(cab, nomes).sobra.length) continue;
      const n = /^(\d+)$/.exec(rabo.join(' ')), extras = n ? [`${n[1]} mil`, `até ${n[1]} mil`, ...(+n[1] <= 25 ? [`${n[1]} vagas`, `${n[1]} cpfs usados`] : []), ...(+n[1] <= 60 ? [`vencendo em ${n[1]} dias`] : []), `total ${n[1]} mil`] : [];
      const acha = [...extras, ...CATALOGO.filter((c) => { const cs = limpo(c).split(' '); return rabo.every((r) => cs.some((x) => x.startsWith(r))) && cs.join(' ') !== rabo.join(' '); }),
        ...nomes.filter((x) => ` ${limpo(x)}`.includes(` ${rabo.join(' ')}`) && limpo(x) !== rabo.join(' ')).slice(0, 5)];
      if (acha.length) return acha.map((c) => (cab ? cab + ' ' : '') + c);
    }
    return [];
  }
  return { novo, entende, soma, passa, contaBate, fichas, emTexto, completa, CATALOGO, vazio: (f) => !f.some(temAlgo), progs: (f) => [...new Set(f.flatMap((a) => a.grupos.flatMap((g) => g.progs)))] };
})();
