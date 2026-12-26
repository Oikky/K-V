// Confere a busca de contas. Uso: node scripts/teste-busca-contas.mjs
import assert from 'node:assert/strict';
import '../public/shared/busca-contas.js';
const B = globalThis.KVBusca;
const N = ['Abel', 'Aurora', 'Flora', 'Rosa Maria de Lima', 'Ana (tia)'], le = (t) => { const e = B.entende(t, N); return B.emTexto(B.soma(B.novo(), e)) + (e.sobra.length ? ` [?${e.sobra}]` : ''); };
const CASOS = {
  'sem clube': 'sem clube', 'Sem Club': 'sem clube', 'não tem clube': 'sem clube', 'com clube': 'com clube', 'smiles sem clube': 'Smiles sem clube', 'sem clube na latam': 'Latam sem clube', 'clube de 10 mil': 'clube de 10.000 pontos ou mais',
  'smiles 50 mil 2 vagas': 'Smiles 50.000 pontos ou mais 2 vagas livres ou mais', 'smiles 50': 'Smiles 50.000 pontos ou mais', 'latam pass clube': 'Latam com clube', 'latam 30k': 'Latam 30.000 pontos ou mais', '2.500 pontos': '2.500 pontos ou mais', '1,5 milhão': '1.500.000 pontos ou mais', 'azul 50+': 'TudoAzul 50.000 pontos ou mais',
  'até 10 mil': 'até 10.000 pontos', 'menos de 10 mil na smiles': 'Smiles menos de 10.000 pontos', 'mais de 20 mil': 'mais de 20.000 pontos', 'entre 10 e 50 mil': '10.000 a 50.000 pontos', 'de 10 a 50 mil livelo': 'Livelo 10.000 a 50.000 pontos', '30 mil ou menos': 'até 30.000 pontos', 'mais de 10 mil até 50 mil': '10.001 a 50.000 pontos',
  'zerada': 'zerada', 'sem saldo': 'zerada', 'sem pontos na latam': 'Latam zerada', 'livelo com saldo': 'Livelo com saldo', '0 pontos': 'zerada',
  'sem vaga': 'sem vaga de CPF', 'azul lotada': 'TudoAzul sem vaga de CPF', 'com vaga': 'com vaga de CPF', 'azul 3 cpfs livres': 'TudoAzul 3 vagas livres ou mais', 'menos de 3 vagas': 'até 2 vagas livres', 'mais de 2 vagas': '3 vagas livres ou mais', 'poucas vagas': '1 a 2 vagas livres', 'nenhum cpf usado': 'nenhum CPF usado', 'mais de 10 cpfs usados': '11 CPFs usados ou mais', '5 cpfs usados': '5 CPFs usados',
  'vencendo': 'vencendo em 60 dias', 'vence em 30 dias': 'vencendo em 30 dias', 'nada vencendo': 'nada vencendo em 60 dias', 'não vence em 15 dias': 'nada vencendo em 15 dias', 'pontos vencendo na smiles': 'Smiles vencendo em 60 dias',
  'senha': 'problema de senha', 'sem problema de senha': 'sem problema de senha', 'suspensas': 'suspensa', 'bloqueada': 'bloqueada', 'smiles não está bloqueada': 'Smiles não bloqueada', 'em análise': 'em análise', 'rosa': 'Rosa', 'rosa maria de lima smiles': 'Smiles · Rosa Maria de Lima', 'lima sem clube': 'sem clube · Lima', 'ana': 'Ana', 'não suspensa': 'não suspensa', 'com problema': 'com problema', 'sem problema': 'sem problema',
  'não tem latam': 'não tem Latam', 'sem livelo': 'não tem Livelo', 'smiles sem latam': 'Smiles · não tem Latam', 'sem latam nem livelo': 'não tem Latam · não tem Livelo', 'só tem smiles': 'Smiles · não tem Latam · não tem TudoAzul · não tem Livelo',
  'smiles e latam': 'Smiles · Latam', 'smiles ou latam 50 mil': 'Smiles ou Latam 50.000 pontos ou mais', 'smiles 50 mil livelo clube': 'Smiles 50.000 pontos ou mais · Livelo com clube', '50 mil na smiles e 30 mil na livelo': 'Smiles 50.000 pontos ou mais · Livelo 30.000 pontos ou mais',
  'smiles 50 mil ou latam 30 mil': 'Smiles 50.000 pontos ou mais ou Latam 30.000 pontos ou mais', 'smiles clube ou senha': 'Smiles com clube ou Smiles problema de senha',
  'total 100 mil': '100.000 pontos ou mais no total', 'menos de 5 mil no total': 'menos de 5.000 pontos no total', '2 programas': '2 programas', '3 contas ou mais': '3 programas ou mais', 'todos os programas': '4 programas',
  'azul diamante': 'TudoAzul Diamante', 'abel': 'Abel', 'abel ou aurora': 'Abel · Aurora', 'smiles menos flora': 'Smiles · menos Flora', 'quem não tem clube na azul com 20 mil': 'TudoAzul sem clube 20.000 pontos ou mais', 'smiles xyz': 'Smiles [?xyz]',
};
let ruins = 0;
for (const [t, quer] of Object.entries(CASOS)) { const deu = le(t); if (deu !== quer) { ruins++; console.log(`"${t}"\n  deu:  ${deu}\n  quer: ${quer}`); } }
B.CATALOGO.forEach((c) => { const e = B.entende(c, N); if (e.sobra.length || !e.achou) { ruins++; console.log('sugestão que ele mesmo não entende:', c, e.sobra); } });
// quem bate
const ct = (prog, m) => ({ prog, saldo: 0, clube: 0, marca: '', usados: 0, limite: { smiles: 25, latam: 25, azul: 5, livelo: 0 }[prog], vence: null, ...m });
const pessoa = (nome, ...cs) => ({ nome, contas: Object.fromEntries(cs.map((c) => [c.prog, c])), total: cs.reduce((t, c) => t + c.saldo, 0) });
const G = [pessoa('Abel', ct('smiles', { saldo: 60000, clube: 1000 }), ct('livelo', { saldo: 5000 })), pessoa('Aurora', ct('smiles', { saldo: 60000, usados: 25 }), ct('azul', { clube: 2000, vence: { dias: 20 } })), pessoa('Flora', ct('latam', { marca: 'senha' }))];
const quem = (t) => { const f = B.soma(B.novo(), B.entende(t, N)); return G.filter((p) => B.passa(p, f)).map((p) => p.nome).join(); };
const Q = { 'sem clube': 'Flora', 'smiles sem clube': 'Aurora', 'com clube': 'Abel,Aurora', 'smiles 50 mil com vaga': 'Abel', 'livelo com vaga': '', 'não tem smiles': 'Flora', 'nada vencendo': 'Abel,Flora', 'zerada': 'Aurora,Flora', 'smiles clube ou latam': 'Abel,Flora', 'total 65 mil': 'Abel', 'menos abel': 'Aurora,Flora', 'sem problema': 'Abel,Aurora', '1 programa': 'Flora' };
for (const [t, quer] of Object.entries(Q)) { const deu = quem(t); if (deu !== quer) { ruins++; console.log(`quem bate com "${t}": deu ${deu}, quer ${quer}`); } }
// somar aos poucos e tirar
let f = B.soma(B.novo(), B.entende('sem clube', N)); f = B.soma(f, B.entende('smiles', N)); f = B.soma(f, B.entende('30 mil', N)); assert.equal(B.emTexto(f), 'Smiles sem clube 30.000 pontos ou mais');
f = B.soma(f, B.entende('com clube', N)); assert.equal(B.emTexto(f), 'Smiles com clube 30.000 pontos ou mais'); f = B.soma(f, B.entende('ou latam', N)); assert.equal(B.emTexto(f), 'Smiles com clube 30.000 pontos ou mais ou Latam');
assert(B.completa('smiles sem cl', N).includes('smiles sem clube')); const cheia = pessoa('Cheia', ct('azul', { usados: 7 })); assert(B.passa(cheia, B.soma(B.novo(), B.entende('sem vaga', N))), '7 de 5 também é sem vaga');
const rosa = pessoa('Rosa Maria de Lima', ct('smiles')), tia = pessoa('Ana (tia)', ct('smiles'));
assert(B.passa(rosa, B.soma(B.novo(), B.entende('lima', N)))); assert(!B.passa(rosa, B.soma(B.novo(), B.entende('ana', N)))); assert(B.passa(tia, B.soma(B.novo(), B.entende('ana', N))));
assert(B.completa('sem', N).includes('sem clube'));
console.log(ruins ? `${ruins} com problema` : `tudo certo: ${Object.keys(CASOS).length} frases, ${B.CATALOGO.length} sugestões, ${Object.keys(Q).length} buscas`); process.exitCode = ruins ? 1 : 0;
