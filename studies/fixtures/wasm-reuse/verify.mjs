import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';

function load(name, imports = {}) {
  const bytes = readFileSync(new URL(name + '.wasm', import.meta.url));
  const mod = new WebAssembly.Module(bytes);
  return new WebAssembly.Instance(mod, imports).exports;
}

const original = load('pixels');
const inlined = load('inline');
const pixels = load('clamp8');
const linked = load('linked', {pixels});
const consumer = load('consumer', {pixels});

function check(x) {
  const value = Math.min(255, Math.max(0, x));
  assert.equal(pixels.clamp8(x), value);
  for (const mod of [original, inlined, linked, consumer]) {
    assert.equal(mod.invert(x), 255 - value);
    assert.equal(mod.double_value(x), 2 * value);
  }
  assert.equal(consumer.brighten(x), pixels.clamp8((x + 10) | 0));
}
for (let x = -32768; x <= 32767; ++x) check(x);
check(-2147483648);
check(2147483647);
console.log('65,538 inputs passed. brighten(250) =', consumer.brighten(250));

for (const mod of [original, linked, inlined]) {
  const bytes = new Uint8Array(mod.memory.buffer);
  for (let i = 0; i < bytes.length; ++i) bytes[i] = (i * 37 + 1) & 255;
  for (let i = 0; i < bytes.length; ++i) assert.equal(mod.read_pixel(i), bytes[i]);
  assert.throws(() => mod.read_pixel(bytes.length), WebAssembly.RuntimeError);
}
console.log('Memory reads and the out-of-bounds trap passed.');
