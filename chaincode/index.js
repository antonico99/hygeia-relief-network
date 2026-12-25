'use strict';
// Each channel runs only its own contract, so relief peers can never execute
// investment logic and the reverse. HYGEIA_CONTRACT picks which one to serve.
const which = process.env.HYGEIA_CONTRACT || 'relief';
const Contract = which === 'invest' ? require('./lib/invest') : require('./lib/relief');
module.exports.contracts = [Contract];
