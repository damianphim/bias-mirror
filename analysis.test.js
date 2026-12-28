import test from 'node:test';
import assert from 'node:assert/strict';
import { analyze, prepare } from './extension/analysis.js';

test('labels explicit references and handles ties', () => {
  assert.deepEqual(analyze('Women in Kenya and Japan. He studies Kenya.'), {
    geographic_focus: 'Africa', gender_representation: 'Mixed'
  });
  assert.deepEqual(analyze('Non-binary writers from Peru and Ghana'), {
    geographic_focus: 'Multiple regions', gender_representation: 'Nonbinary'
  });
  assert.deepEqual(analyze('Alex Smith, Human Geography'), {
    geographic_focus: 'Unknown', gender_representation: 'Unknown'
  });
});

test('fingerprints ignore whitespace and include text beyond the sample', async () => {
  await assert.rejects(prepare('  '), /No readable/);
  assert.deepEqual(await prepare('a b'), await prepare(' a\n b '));
  const long = 'a'.repeat(15000);
  const first = await prepare(long);
  const second = await prepare(long + 'b');
  assert.equal(first.sample, second.sample);
  assert.notEqual(first.fingerprint, second.fingerprint);
});
