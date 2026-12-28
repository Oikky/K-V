// Ações da pesquisa de voos: opções, lista de conferência, quem pesquisa e "marcar como pesquisado".
import { acao, Recusa, ehDono } from '../acoes.js';
import { pesquisaCria } from './orcamentos.js';
import { COM_DINHEIRO, melhorMistura, valorMilhaDoSite } from '../misturas.js';

// site → como paga e de qual programa sai a milha (igual a public/shared/orc.js)
export const SITES = { Smiles: 'smiles', Latam: 'latam', TudoAzul: 'azul', Interline: 'azul', Consolidadora: null, Skyscanner: null };

async function orcamento(db, id) {
  const o = Number.isInteger(id) ? await db.prepare('SELECT * FROM orcamentos WHERE id = ?').bind(id).first() : null;
  if (!o) throw new Recusa('Orçamento não encontrado', 404);
  return o;
}
// o dono lança sempre; quem pesquisa, em qualquer orçamento que ainda está na pesquisa (não tem mais "pegar")
// e na pesquisa pronta dele, se o dono ligou isso em Configurações › Empresa (a mesma opção que libera criar orçamento)
async function podeLancar(db, u, o) {
  if (ehDono(u) || ['novo', 'pesquisa'].includes(o.etapa)) return;
  if (o.etapa === 'pesquisado' && o.responsavel === u.email && await pesquisaCria(db)) return;
  throw new Recusa('Esse orçamento já saiu da pesquisa', 403);
}

const temVolta = async (db, id) => !!(await db.prepare('SELECT 1 FROM opcoes WHERE inclusa_em = ? LIMIT 1').bind(id).first());
const ehHora = (s) => /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
const ehData = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s);
const inteiro = (n, min, max) => Number.isInteger(n) && n >= min && n <= max;
const texto = (v, max) => { const t = String(v ?? '').trim().slice(0, max); return t || null; };

// o resto da página de voo do documento antigo: só grava o que veio (a barra da extensão não manda nada disso)
function detalhes(d) {
  const x = {};
  if ('de' in d) x.de = texto(d.de, 60);
  if ('para' in d) x.para = texto(d.para, 60);
  if ('cabine' in d) x.cabine = texto(d.cabine, 30);
  if ('duracao' in d) x.duracao = texto(d.duracao, 20);
  if ('escalasOnde' in d) {
    const l = Array.isArray(d.escalasOnde) ? d.escalasOnde.map((e) => [texto(e && e[0], 60), texto(e && e[1], 20) || '']).filter((e) => e[0]) : [];
    if (l.length > 3) throw new Recusa('No máximo 3 escalas');
    x.escalas_onde = l.length ? JSON.stringify(l) : null;
  }
  if ('milhasMala' in d) { x.milhas_mala = d.milhasMala == null ? null : d.milhasMala; if (x.milhas_mala != null && !inteiro(x.milhas_mala, 1, 10_000_000)) throw new Recusa('Milhas com mala inválidas'); }
  if ('malaMao' in d) x.mala_mao = d.malaMao == null ? null : d.malaMao ? 1 : 0;
  if ('destaque' in d) x.destaque = texto(d.destaque, 120);
  if ('obs' in d) x.obs = texto(d.obs, 1000) || '';
  if ('consolidadora' in d) x.consolidadora = d.site === 'Consolidadora' ? texto(d.consolidadora, 60) : null;
  return x;
}

// confere uma opção e devolve as colunas dela (comuns + extras). semIda: volta cuja ida entra no mesmo lote (op.salvarPar)
async function conferir(db, o, d, semIda = false) {
  const n = await db.prepare('SELECT COUNT(*) AS n FROM trechos WHERE orcamento_id = ?').bind(o.id).first();
  if (!inteiro(d.trecho, 0, n.n - 1)) throw new Recusa('Trecho inválido');
  if (!(d.site in SITES)) throw new Recusa('Site inválido');
  const pontos = SITES[d.site] != null;
  const chega = String(d.chega || '');
  if (!ehData(d.data) || !ehHora(d.sai) || !ehHora(chega.replace(/ \+[1-3]$/, ''))) throw new Recusa('Dia ou horário inválido');
  const extra = detalhes(d);
  // com as escalas escritas, a quantidade é a da lista
  const escalas = extra.escalas_onde ? JSON.parse(extra.escalas_onde).length : 'escalasOnde' in d ? 0 : d.escalas;
  if (!inteiro(escalas, 0, 5)) throw new Recusa('Escalas inválidas');
  // malas despachadas: quantidade (a barra manda sim/não)
  const malas = d.bagagem === true ? 1 : d.bagagem === false || d.bagagem == null ? 0 : d.bagagem;
  if (!inteiro(malas, 0, 9)) throw new Recusa('Malas inválidas');
  // consolidadora: o preço é de todos os passageiros; a volta pode estar incluída no valor de uma ida (inclusa_em), sem preço próprio
  const inclusa = d.site === 'Consolidadora' && d.inclusaEm != null ? d.inclusaEm : null;
  if (inclusa != null && !semIda) {
    const ida = Number.isInteger(inclusa) ? await db.prepare('SELECT trecho, site, inclusa_em FROM opcoes WHERE id = ? AND orcamento_id = ?').bind(inclusa, o.id).first() : null;
    const rot = (await db.prepare('SELECT ordem, roteiro FROM trechos WHERE orcamento_id = ?').bind(o.id).all()).results;
    const rotDe = (ti) => (rot.find((t) => t.ordem === ti) || {}).roteiro || 0;
    if (!ida || ida.site !== 'Consolidadora' || ida.inclusa_em || ida.trecho >= d.trecho || rotDe(ida.trecho) !== rotDe(d.trecho)) throw new Recusa('Escolha uma ida da consolidadora deste roteiro');
  }
  let milhas = pontos ? d.milhas : null; const taxa = pontos ? d.taxa : null, preco = pontos || inclusa != null ? null : d.preco;
  if (pontos && (!inteiro(milhas, 1, 10_000_000) || !(taxa == null || inteiro(taxa, 0, 100_000_00)))) throw new Recusa('Milhas ou taxa inválidas');
  if (!pontos && inclusa == null && !inteiro(preco, 1, 1_000_000_00)) throw new Recusa('Preço inválido');
  const voo = String(d.voo || '').trim().toUpperCase().slice(0, 20);
  const cia = String(d.cia || voo.split(' ')[0] || d.site).slice(0, 40);
  const link = String(d.link || '').trim().slice(0, 2000);
  // pontos + dinheiro: grava o jeito escolhido (sem escolha, o que compensa) e guarda o que foi comparado
  const podeDin = COM_DINHEIRO.includes(d.site);
  if (!podeDin || 'misturas' in d) { extra.dinheiro = null; extra.misturas = null; }
  if (podeDin && d.misturas != null) {
    const melhor = melhorMistura(d.misturas, await valorMilhaDoSite(db), (d.site === 'TudoAzul' && taxa) || 0), i = d.escolha ?? melhor;
    if (!inteiro(i, 0, d.misturas.length - 1)) throw new Recusa('Escolha um dos jeitos da lista');
    milhas = d.misturas[i][0]; extra.dinheiro = d.misturas[i][1] || null; extra.misturas = JSON.stringify(d.misturas);
  }
  const campos = [d.trecho, d.site, d.data, d.sai, chega, cia, voo, escalas, malas, milhas, taxa, preco, link];
  extra.inclusa_em = inclusa;
  return { campos, colsExtra: Object.keys(extra), valsExtra: Object.values(extra) };
}
const inserir = (db, o, id, c, quando, email) => db.prepare(`INSERT INTO opcoes (id, orcamento_id, trecho, site, data, sai, chega, cia, voo, escalas, bagagem, milhas, taxa, preco, link,
  criada_em, criada_por${c.colsExtra.map((x) => `, ${x}`).join('')}) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?${c.colsExtra.map(() => ', ?').join('')})`)
  .bind(id, o.id, ...c.campos, quando, email, ...c.valsExtra);
// quem lança o voo vira o "último que pesquisou" e o novo passa pra Em pesquisa
const assumir = (db, o, email) => db.prepare("UPDATE orcamentos SET responsavel = ?, etapa = 'pesquisa' WHERE id = ? AND etapa IN ('novo', 'pesquisa')").bind(email, o.id);

// cria (sem id) ou altera uma opção de voo. Milhas por pessoa; taxa e preço em centavos, por pessoa.
acao('op.salvar', ['dono', 'pesquisa'], async ({ db, usuario, quando }, d) => {
  const o = await orcamento(db, d.orcamento);
  await podeLancar(db, usuario, o);
  const { campos, colsExtra, valsExtra } = await conferir(db, o, d);
  const inclusa = d.site === 'Consolidadora' && d.inclusaEm != null ? d.inclusaEm : null;

  if (d.id) {
    const antes = await db.prepare('SELECT * FROM opcoes WHERE id = ? AND orcamento_id = ?').bind(d.id, o.id).first();
    if (!antes) throw new Recusa('Opção não encontrada', 404);
    if ((d.site !== 'Consolidadora' || d.trecho !== antes.trecho || inclusa != null) && await temVolta(db, d.id)) throw new Recusa('Essa ida tem uma volta incluída no valor dela; mude a volta antes', 409);
    return {
      resultado: { id: d.id },
      comandos: [db.prepare(`UPDATE opcoes SET trecho = ?, site = ?, data = ?, sai = ?, chega = ?, cia = ?, voo = ?, escalas = ?, bagagem = ?,
        milhas = ?, taxa = ?, preco = ? , link = ?${colsExtra.map((c) => `, ${c} = ?`).join('')} WHERE id = ?`).bind(...campos, ...valsExtra, d.id)],
      eventos: [{ entidade: 'orcamento', id: o.id, texto: `Alterou a opção ${d.site} das ${d.sai}`, antes }],
    };
  }
  const { id: ult } = await db.prepare('SELECT COALESCE(MAX(id), 0) AS id FROM opcoes').first();
  const id = ult + 1;
  return {
    resultado: { id },
    comandos: [assumir(db, o, usuario.email), inserir(db, o, id, { campos, colsExtra, valsExtra }, quando, usuario.email)],
    eventos: [{ entidade: 'orcamento', id: o.id, texto: `Lançou a opção ${d.site} das ${d.sai}` }],
  };
});

// consolidadora: ida e volta lançadas juntas, num lote só. O preço (de todos, ida e volta) fica na ida; a volta aponta pra ela.
acao('op.salvarPar', ['dono', 'pesquisa'], async ({ db, usuario, quando }, { orcamento: oid, ida, volta }) => {
  const o = await orcamento(db, oid);
  await podeLancar(db, usuario, o);
  if (!ida || !volta || ida.site !== 'Consolidadora' || volta.site !== 'Consolidadora') throw new Recusa('Ida e volta juntas é só na consolidadora');
  const rot = (await db.prepare('SELECT ordem, roteiro FROM trechos WHERE orcamento_id = ?').bind(o.id).all()).results;
  const rotDe = (ti) => (rot.find((t) => t.ordem === ti) || {}).roteiro || 0;
  if (!(ida.trecho < volta.trecho) || rotDe(ida.trecho) !== rotDe(volta.trecho)) throw new Recusa('A ida vem antes da volta, no mesmo roteiro');
  const { id: ult } = await db.prepare('SELECT COALESCE(MAX(id), 0) AS id FROM opcoes').first();
  const a = await conferir(db, o, { ...ida, inclusaEm: null });
  const b = await conferir(db, o, { ...volta, inclusaEm: ult + 1 }, true);
  return {
    resultado: { ida: ult + 1, volta: ult + 2 },
    comandos: [assumir(db, o, usuario.email), inserir(db, o, ult + 1, a, quando, usuario.email), inserir(db, o, ult + 2, b, quando, usuario.email)],
    eventos: [{ entidade: 'orcamento', id: o.id, texto: `Lançou ida e volta na consolidadora (${ida.sai} e ${volta.sai})` }],
  };
});

acao('op.apagar', ['dono', 'pesquisa'], async ({ db, usuario }, { orcamento: oid, id }) => {
  const o = await orcamento(db, oid);
  await podeLancar(db, usuario, o);
  const antes = await db.prepare('SELECT * FROM opcoes WHERE id = ? AND orcamento_id = ?').bind(id, o.id).first();
  if (!antes) throw new Recusa('Opção não encontrada', 404);
  const combos = (await db.prepare('SELECT escolha FROM combos WHERE orcamento_id = ?').bind(o.id).all()).results;
  if (combos.some((c) => JSON.parse(c.escolha).includes(id))) throw new Recusa('Essa opção está numa combinação da proposta; troque lá antes', 409);
  if (await temVolta(db, id)) throw new Recusa('Essa ida tem uma volta incluída no valor dela; apague ou mude a volta antes', 409);
  return {
    resultado: { id },
    comandos: [db.prepare('DELETE FROM opcoes WHERE id = ?').bind(id)],
    eventos: [{ entidade: 'orcamento', id: o.id, texto: `Apagou a opção ${antes.site} das ${antes.sai}`, antes }],
  };
});

// muda a opção de trecho (lançou na ida o que era da volta, ou no roteiro errado)
acao('op.mover', ['dono', 'pesquisa'], async ({ db, usuario }, { orcamento: oid, id, trecho }) => {
  const o = await orcamento(db, oid);
  await podeLancar(db, usuario, o);
  const antes = await db.prepare('SELECT * FROM opcoes WHERE id = ? AND orcamento_id = ?').bind(id, o.id).first();
  if (!antes) throw new Recusa('Opção não encontrada', 404);
  const t = Number.isInteger(trecho) ? await db.prepare('SELECT de, para FROM trechos WHERE orcamento_id = ? AND ordem = ?').bind(o.id, trecho).first() : null;
  if (!t) throw new Recusa('Trecho não encontrado', 404);
  if (trecho === antes.trecho) return { resultado: { id }, comandos: [], eventos: [] };
  // a combinação aponta pro voo pela posição do trecho: mover deixaria a combinação errada
  const combos = (await db.prepare('SELECT escolha FROM combos WHERE orcamento_id = ?').bind(o.id).all()).results;
  if (combos.some((c) => JSON.parse(c.escolha).includes(id))) throw new Recusa('Essa opção está numa combinação da proposta; troque lá antes', 409);
  if (antes.inclusa_em || await temVolta(db, id)) throw new Recusa('Essa opção é a ida e volta da consolidadora; mude o valor da volta antes', 409);
  return {
    resultado: { id },
    comandos: [db.prepare('UPDATE opcoes SET trecho = ? WHERE id = ?').bind(trecho, id)],
    eventos: [{ entidade: 'orcamento', id: o.id, texto: `Moveu a opção ${antes.site} das ${antes.sai} pro trecho ${t.de} → ${t.para}`, antes }],
  };
});

// Skyscanner de um roteiro: preço por pessoa em centavos (ou vazio) e uma observação
acao('orc.sky', ['dono', 'pesquisa'], async ({ db, usuario }, { orcamento: oid, roteiro, valor, texto: obs }) => {
  const o = await orcamento(db, oid);
  await podeLancar(db, usuario, o);
  const { n } = await db.prepare('SELECT MAX(roteiro) + 1 AS n FROM trechos WHERE orcamento_id = ?').bind(o.id).first();
  if (!inteiro(roteiro, 0, (n || 1) - 1)) throw new Recusa('Roteiro não encontrado', 404);
  if (valor != null && !inteiro(valor, 1, 1_000_000_00)) throw new Recusa('Valor do Skyscanner inválido');
  const sky = JSON.parse(o.sky || '[]');
  while (sky.length <= roteiro) sky.push(null);
  sky[roteiro] = { valor: valor ?? null, texto: texto(obs, 600) || '' };
  return { resultado: { sky }, comandos: [db.prepare('UPDATE orcamentos SET sky = ? WHERE id = ?').bind(JSON.stringify(sky), o.id)], eventos: [] };
});

// marca ou desmarca um item da lista de conferência
acao('conf.marcar', ['dono', 'pesquisa'], async ({ db, usuario }, { orcamento: oid, ordem, feito }) => {
  const o = await orcamento(db, oid);
  await podeLancar(db, usuario, o);
  const c = await db.prepare('SELECT texto FROM conferencia WHERE orcamento_id = ? AND ordem = ?').bind(o.id, ordem).first();
  if (!c) throw new Recusa('Item não encontrado', 404);
  return {
    resultado: { ordem },
    comandos: [db.prepare('UPDATE conferencia SET feito = ? WHERE orcamento_id = ? AND ordem = ?').bind(feito ? 1 : 0, o.id, ordem)],
    eventos: [{ entidade: 'orcamento', id: o.id, texto: `${feito ? 'Conferiu' : 'Desmarcou'}: ${c.texto}` }],
  };
});

// o dono põe um item a mais na lista (ex.: "só Latam")
acao('conf.adicionar', ['dono'], async ({ db }, { orcamento: oid, texto }) => {
  const o = await orcamento(db, oid);
  texto = String(texto || '').trim().slice(0, 200);
  if (!texto) throw new Recusa('Falta o texto');
  const { n } = await db.prepare('SELECT COALESCE(MAX(ordem), -1) + 1 AS n FROM conferencia WHERE orcamento_id = ?').bind(o.id).first();
  return {
    resultado: { ordem: n },
    comandos: [db.prepare('INSERT INTO conferencia (orcamento_id, ordem, texto) VALUES (?, ?, ?)').bind(o.id, n, texto)],
    eventos: [{ entidade: 'orcamento', id: o.id, texto: `Pôs na conferência: ${texto}` }],
  };
});

// o dono passa o orçamento pra alguém da pesquisa (ou devolve pra fila)
acao('orc.passar', ['dono'], async ({ db }, { id, email }) => {
  const o = await orcamento(db, id);
  let nome = null;
  if (email) {
    const u = await db.prepare("SELECT nome FROM usuarios WHERE email = ? AND ativo = 1 AND (papel = 'pesquisador' OR pesquisa = 1)").bind(email).first();
    if (!u) throw new Recusa('Essa pessoa não pesquisa voos');
    nome = u.nome;
  }
  return {
    resultado: { id },
    comandos: [db.prepare('UPDATE orcamentos SET responsavel = ? WHERE id = ?').bind(email || null, id)],
    eventos: [{ entidade: 'orcamento', id, texto: nome ? `Passou pra ${nome}` : 'Devolveu pra fila', antes: { responsavel: o.responsavel } }],
  };
});

// quem pesquisou entrega pro dono revisar
acao('orc.pesquisado', ['dono', 'pesquisa'], async ({ db, usuario }, { id }) => {
  const o = await orcamento(db, id);
  await podeLancar(db, usuario, o);
  if (!['novo', 'pesquisa'].includes(o.etapa)) throw new Recusa('Esse orçamento já saiu da pesquisa', 409);
  return {
    resultado: { id },
    comandos: [db.prepare("UPDATE orcamentos SET etapa = 'pesquisado', responsavel = COALESCE(responsavel, ?) WHERE id = ?").bind(usuario.email, id)],
    eventos: [{ entidade: 'orcamento', id, texto: 'Marcou como pesquisado', antes: { etapa: o.etapa } }],
  };
});
