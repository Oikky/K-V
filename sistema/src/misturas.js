// TudoAzul e Interline: compara só pontos com pontos + dinheiro. Tudo por pessoa; taxa = a de só pontos na Azul (no dinheiro ela já vem inclusa); na Interline é igual nos dois, então vai 0.
// misturas = [[milhas, centavos], ...], a primeira só em pontos; valor da milha em milionésimos de real.
// Mesma conta de public/shared/opcao-form.js (lá é só pra mostrar enquanto a pessoa escreve; quem decide é aqui).
import { Recusa } from './acoes.js';

export const COM_DINHEIRO = ['TudoAzul', 'Interline'];
const inteiro = (n, min, max) => Number.isInteger(n) && n >= min && n <= max;

export function melhorMistura(misturas, valorMilha, taxa) {
  if (!Array.isArray(misturas) || !inteiro(misturas.length, 2, 6)) throw new Recusa('Misturas de pontos e dinheiro inválidas');
  misturas.forEach((m, i) => {
    if (!Array.isArray(m) || m.length !== 2 || !inteiro(m[0], 1, 10_000_000) || !(i ? inteiro(m[1], 1, 1_000_000_00) : m[1] === 0)) throw new Recusa('Misturas de pontos e dinheiro inválidas');
    if (i && m[0] >= misturas[0][0]) throw new Recusa('Com dinheiro junto, tem que usar menos pontos que só em pontos');
  });
  const custo = ([p, r]) => Math.round(p * valorMilha / 1e4) + (r || taxa);
  // empate fica com o que veio antes (só pontos ganha)
  return misturas.reduce((b, m, i) => (custo(m) < custo(misturas[b]) ? i : b), 0);
}

export const valorMilhaDoSite = async (db) => (await db.prepare("SELECT valor_milha FROM programas WHERE id = 'azul'").first()).valor_milha;

// quem pesquisa pode não receber o valor da milha: aqui sai só qual compensa
export async function comparar(env, texto, taxaTxt) {
  const taxa = Number(taxaTxt || 0);
  if (!inteiro(taxa, 0, 100_000_00)) throw new Recusa('Taxa inválida');
  const misturas = String(texto || '').slice(0, 200).split(',').map((m) => m.split('-').map(Number));
  return { melhor: melhorMistura(misturas, await valorMilhaDoSite(env.DB), taxa) };
}
