'use strict';
const path = require('path');
const { ORGS } = require('../scenario/users');
const RUN = path.join(__dirname, '.run');
const domain = (o) => `${o.name.toLowerCase()}.hygeia.local`;
const base = { Government: 7051, Telecom: 8051, Shelter: 9051, Food: 10051, Medical: 11051, Transport: 12051, NGO: 13051, Hygeia: 14051 };
const PEERS = [];
for (const o of ORGS) {
  for (let i = 0; i < o.peers; i++) {
    const port = base[o.name] + i * 10;
    const dir = path.join(RUN, 'crypto/peerOrganizations', domain(o), 'peers', `peer${i}.${domain(o)}`);
    PEERS.push({ id: `${o.name.toLowerCase()}-peer${i}`, org: o.name, msp: o.msp, port, dir, channels: i ? ['relief'] : o.channels, cc: { relief: port + 4, invest: port + 5 } });
  }
}
const ORDERERS = ['Government', 'Telecom', 'NGO'].map((org, i) => {
  const d = `orderer.${org.toLowerCase()}.hygeia.local`;
  return { id: `${org.toLowerCase()}-orderer`, org, msp: `${org}OrdererMSP`, domain: d, port: 7050 + i * 100, admin: 7053 + i * 100, dir: path.join(RUN, 'crypto/ordererOrganizations', d, 'orderers', `node.${d}`) };
});
const orgDir = (o) => path.join(RUN, 'crypto/peerOrganizations', domain(o));
module.exports = { RUN, ORGS, PEERS, ORDERERS, domain, orgDir };
