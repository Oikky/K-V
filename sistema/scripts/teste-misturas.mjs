// Confere a conta de só pontos x pontos + dinheiro. Uso: node scripts/teste-misturas.mjs
import assert from 'node:assert/strict';
import { melhorMistura } from '../src/misturas.js';
const vm = 15000; // R$ 0,015
assert.equal(melhorMistura([[60000, 0], [32000, 38000], [45000, 24000]], vm), 1);
assert.equal(melhorMistura([[60000, 0], [32000, 46000]], vm), 0);
assert.equal(melhorMistura([[60000, 0], [32000, 42000]], vm), 0, 'empate fica com só pontos');
for (const ruim of [null, [[60000, 0]], [[60000, 0], [60000, 100]], [[60000, 5], [3000, 100]], [[60000, 0], [32000, 0]], [[60000, 0], [32000.5, 100]]]) assert.throws(() => melhorMistura(ruim, vm));
console.log('ok');
