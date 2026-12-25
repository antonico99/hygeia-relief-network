'use strict';
const { SimulatedNetwork, firstBroken } = require('../../simulator/network');
const flood = require('../../scenario/flood');
const users = require('../../scenario/users');
const bench = require('../../bench/results.json');
globalThis.Hygeia = { SimulatedNetwork, firstBroken, bench, ...flood, ...users };
