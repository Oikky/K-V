// Recibos (aba Recibos e passo Recibo da emissão). Todos da equipe veem e mexem.
// Um recibo por orçamento (orcamento_id) ou avulso (sem orçamento). dados = o "D" da folha, guardado como veio da tela.
import { acao, Recusa, hojeBR } from '../acoes.js';

const DADOS_MAX = 60_000; // um recibo com vários trechos, ônibus e hospedagens fica bem abaixo disso

// o mínimo pra folha desenhar sem quebrar; o resto é texto livre que a pessoa digitou
function validar(d) {
  if (!d || typeof d !== 'object' || Array.isArray(d)) throw new Recusa('Recibo sem dados');
  for (const k of ['passageiros', 'trechos']) if (!Array.isArray(d[k])) throw new Recusa('Recibo com dados faltando');
  const txt = JSON.stringify(d);
  if (txt.length > DADOS_MAX) throw new Recusa('O recibo ficou grande demais');
  return txt;
}

acao('recibo.salvar', ['dono', 'pesquisa'], async ({ db, quando }, d) => {
  const dados = validar(d.dados);
  const orc = d.orcamento_id == null ? null : Number(d.orcamento_id);
  let id = d.id == null ? null : Number(d.id);
  if (orc != null) {
    if (!(await db.prepare('SELECT 1 FROM orcamentos WHERE id = ?').bind(orc).first())) throw new Recusa('Orçamento não encontrado', 404);
    const ja = await db.prepare('SELECT id FROM recibos WHERE orcamento_id = ?').bind(orc).first();
    if (ja) id = ja.id;
  }
  if (id != null) {
    const antes = await db.prepare('SELECT dados FROM recibos WHERE id = ?').bind(id).first();
    if (!antes) throw new Recusa('Recibo não encontrado (talvez tenha sido apagado)', 404);
    return {
      resultado: { id },
      comandos: [db.prepare('UPDATE recibos SET dados = ?, alterado_em = ? WHERE id = ?').bind(dados, quando, id)],
      eventos: [{ entidade: 'recibo', id, texto: 'Alterou o recibo', antes: JSON.parse(antes.dados) }],
    };
  }
  const { id: ult } = await db.prepare('SELECT COALESCE(MAX(id), 0) AS id FROM recibos').first();
  id = ult + 1;
  return {
    resultado: { id },
    comandos: [db.prepare('INSERT INTO recibos (id, orcamento_id, dados, feito_em, alterado_em) VALUES (?, ?, ?, ?, ?)').bind(id, orc, dados, hojeBR(), quando)],
    eventos: [{ entidade: 'recibo', id, texto: orc ? `Fez o recibo do orçamento #${orc}` : 'Fez um recibo avulso' }],
  };
});

export async function listarRecibos(env) {
  const { results } = await env.DB.prepare('SELECT id, orcamento_id, dados, feito_em FROM recibos ORDER BY feito_em DESC, id DESC').all();
  return results.map((r) => ({ id: r.id, orcamento_id: r.orcamento_id, feito_em: r.feito_em, dados: JSON.parse(r.dados) }));
}
