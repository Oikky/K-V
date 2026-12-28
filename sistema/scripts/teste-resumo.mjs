// Confere o total de ida e volta no resumo escrito. Uso: node scripts/teste-resumo.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
globalThis.window = globalThis;
globalThis.KVSky = { de: () => ({}) };
for (const f of ['orc', 'proposta', 'resumo']) (0, eval)(readFileSync(new URL(`../public/shared/${f}.js`, import.meta.url), 'utf8'));
KVOrc.usarProgramas([{ id: 'smiles', valor_milha: 16500 }, { id: 'azul', valor_milha: 15000 }]);
const voo = (id, trecho, milhas, taxa, mais) => ({ id, trecho, milhas, taxa, site: 'Smiles', cia: 'TAP', data: '2027-03-26', sai: '08:00', chega: '15:40', escalas: 0, ...mais });
const trechos = [{ de: 'BOS', para: 'CDG', data: '2027-03-10' }, { de: 'CDG', para: 'BOS', data: '2027-03-26' }];
const texto = (opcoes, op, ts = trechos) => KVResumo.resumo({ contato: { nome: 'Cliente' }, passageiros: { adultos: 1, criancas: 0, bebes: 0 }, trechos: ts, opcoes }, op);
const vezes = (t, x) => t.split(x).length - 1;
const junta = { destaque: '‼️Taxa total ida e volta‼️' };

let t = texto([voo(1, 0, 38400, null), voo(2, 1, 31800, 326175, junta)]);
assert.match(t, /Valor: R\$ 524,70\n\nTaxa total ida e volta: R\$ 3\.261,75\n\nValor total ida e volta com taxa: R\$ 4\.420,05\n/);
assert.equal(vezes(t, 'Taxa total'), 1, 'a taxa da viagem não repete');
t = texto([voo(1, 0, 10000, 5000), voo(2, 1, 20000, 7000, { milhas_mala: 30000 })]);
assert.doesNotMatch(t, /Taxa total/, 'cada voo já mostra a sua taxa');
assert.match(t, /\n\nValor total ida e volta com taxa: R\$ 615,00 ou R\$ 780,00 com mala/);
t = texto([voo(1, 0, 10000, 5000), voo(2, 1, 20000, 7000)], { comValor: false });
assert.doesNotMatch(t, /Valor/, 'sem valor pra quem não vê o valor da milha');
assert.equal(vezes(texto([voo(1, 0, 10000, 5000), voo(2, 1, 20000, 7000), voo(3, 1, 30000, 7000)]), 'Valor total'), 2, 'um total em cada volta');
for (const semTotal of [[voo(1, 0, 10000, 5000)], [voo(1, 0, 10000, null), voo(2, 1, 20000, 7000)], [voo(1, 0, 10000, 1), voo(2, 0, 11000, 1), voo(3, 1, 20000, 1)]]) assert.doesNotMatch(texto(semTotal), /total/);
t = texto([voo(1, 0, 10000, 1), voo(2, 0, 11000, 1), voo(3, 1, 20000, 900, junta)]);
assert.equal(vezes(t, 'Taxa total ida e volta: R$ 9,00'), 1, 'sem total, a taxa da viagem continua saindo');
// pontos + dinheiro: a taxa já está no dinheiro (8.200 × 0,015 + 666,07 = 789,07)
const azul = (id, trecho, taxa, mais) => voo(id, trecho, 8200, taxa, { site: 'TudoAzul', dinheiro: 66607, ...mais });
t = texto([azul(1, 0, 11007), azul(2, 1, null)]);
assert.match(t, /Milhas: 8\.200 \+ R\$ 666,07 em dinheiro\nValor: R\$ 789,07\n/); assert.doesNotMatch(t, /110,07|Taxa total/);
assert.match(t, /Valor total ida e volta com taxa: R\$ 1\.578,14/, 'taxa vazia não segura o total');
assert.doesNotMatch(texto([azul(1, 0, null), azul(2, 1, 11007, junta)]), /Taxa total/i);
const orc = { passageiros: { adultos: 2, criancas: 0, bebes: 0 }, trechos, opcoes: [azul(1, 0, 11007), voo(2, 1, 10000, 5000)] };
assert.equal(KVOrc.custoPessoa(orc.opcoes[0]), 78907);
assert.equal(KVProp.taxas(orc, { escolha: [1, 2], milha: {} }), 10000, 'só a taxa do voo em só pontos, nos 2 pagantes');
// Interline: a taxa é à parte e continua somando
const inter = azul(1, 0, 11007, { site: 'Interline' });
assert.equal(KVOrc.custoPessoa(inter), 89914);
assert.match(texto([inter]), /666,07 em dinheiro \+ R\$ 110,07 de taxa\nValor: R\$ 899,14/);
console.log('ok');
