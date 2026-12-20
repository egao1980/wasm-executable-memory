import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const bytes = name => readFileSync(new URL(name + '.wasm', import.meta.url));
function load(name, imports = {}) {
  const mod = new WebAssembly.Module(bytes(name));
  return new WebAssembly.Instance(mod, imports).exports;
}

// Compare everything outside the export section using offsets for these specific files.
const orig = bytes('squoosh_resize_bg'), probe = bytes('reference');
assert.equal(createHash('sha256').update(orig).digest('hex'), '5b1f702d502c4d0a70b99f78691bd554d566ba95859e4c57af5435955a1d74a5');
assert.deepEqual(orig.subarray(0, 0xe4), probe.subarray(0, 0xe4));
assert.deepEqual(orig.subarray(0x141), probe.subarray(0x1dc));
console.log('Reference matches original outside the export section.');
const ref = load('reference'), filters = load('filters'), channels = load('channels');
const lanczos = load('lanczos'), closed = load('closed');
const sample = load('sample', {filters, channels}).sample;
const grid = Array.from({length:8193}, (_, i) => (i-4096)/1024);
const view = new DataView(new ArrayBuffer(4));
const fromBits = u => {view.setUint32(0,u); return view.getFloat32(0);};
let seed = 137;
const random = () => seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
const tests = [...grid, -0, Infinity, -Infinity, NaN, fromBits(1), fromBits(0x7f7fffff),
               ...Array.from({length:4096}, () => fromBits(random()))];
let comparisons = 0;
for (const exports of [closed, filters, channels, lanczos]) {
  for (const [name, fn] of Object.entries(exports)) {
    for (const x of tests) {
      const i = random()|0;
      let args;
      if (['catmull_rom','mitchell','triangle','one','lanczos3'].includes(name)) args = [i,x];
      else if (['low_byte_to_unit','noop'].includes(name)) args = [i];
      else if (fn.length === 2) args = [x,fromBits(random())];
      else args = [x];
      assert.equal(fn(...args), ref[name](...args), name + ' on ' + args);
      comparisons++;
    }
  }
}
console.log(comparisons, 'matching calls across', tests.length, 'cases per export. NaNs compared as NaNs.');
const sinc = x => x === 0 ? 1 : Math.sin(Math.PI*x)/(Math.PI*x);
const kernels = {
  catmull_rom: r => r<1 ? 1-2.5*r*r+1.5*r**3 : r<2 ? 2-4*r+2.5*r*r-0.5*r**3 : 0,
  mitchell: r => r<1 ? (7*r**3-12*r*r+16/3)/6 : r<2 ? (-7/3*r**3+12*r*r-20*r+32/3)/6 : 0,
  triangle: r => Math.max(0,1-r),
  lanczos3: r => r<3 ? sinc(r)*sinc(r/3) : 0
};
for (const [name, formula] of Object.entries(kernels)) {
  const f = filters[name] ?? lanczos[name];
  let err = 0;
  for (const x of grid) {
    assert.equal(f(0,x), f(123,x));
    err = Math.max(err, Math.abs(f(0,x)-formula(Math.abs(x))));
  }
  assert.ok(err < 0.000005);
  console.log(name, 'max absolute error', err, 'weights at 0, 0.5, 1, 1.5, 2:', [0,.5,1,1.5,2].map(x=>f(0,x)));
}
for (let b = 0; b < 256; b++) {
  assert.equal(channels.low_byte_to_unit(b+256),Math.fround(b/255));
  assert.equal(channels.unit_to_byte(channels.low_byte_to_unit(b)),b);
}
for (const x of grid) assert.equal(channels.unit_to_byte(x), Math.trunc(255*Math.max(0,Math.min(1,x))));
const output = [0,.25,.5,.75,1].map(t => sample(0,0,255,255,t));
assert.deepEqual(output,[0,51,127,203,255]);
console.log('All 256 byte round trips passed. Four-tap interpolation:',output);
