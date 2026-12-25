'use strict';
// Packs the real contracts, the simulator and the scenario into one readable script for the browser.
const path = require('path');
const r = (f) => path.join(__dirname, f);
require('esbuild').buildSync({
  entryPoints: [r('src/engine.js')], outfile: r('engine.js'), bundle: true, format: 'iife', platform: 'browser', target: 'es2020', inject: [r('src/buffer.mjs')],
  alias: { 'fabric-contract-api': r('src/contract-stub.js'), 'fabric-shim': r('../simulator/fabric-shim-stub.js') },
});
