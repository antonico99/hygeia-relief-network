#!/usr/bin/env node
'use strict';
// Runs the Hygeia consortium as native Hyperledger Fabric processes on one machine. No Docker needed.
const fs = require('fs');
const os = require('os');
const net = require('net');
const path = require('path');
const { spawn, spawnSync } = require('child_process');
const { RUN, ORGS, PEERS, ORDERERS, domain, orgDir } = require('./topology');
const { USERS } = require('../scenario/users');

const VERSION = '2.5.12';
const HOME = path.join(__dirname, '.fabric');
const BIN = path.join(HOME, 'bin');
const CC = path.join(__dirname, '../chaincode');
const p = (...a) => path.join(RUN, ...a);
const log = (m) => console.log(`  ${m}`);
const sleep = (ms) => new Promise((r) => { setTimeout(r, ms); });

function run(cmd, args, env = {}, cwd = RUN) {
  const r = spawnSync(cmd, args, { cwd, env: { ...process.env, ...env }, encoding: 'utf8', maxBuffer: 1 << 26 });
  if (r.error) throw r.error;
  if (r.status !== 0) throw new Error(`${path.basename(cmd)} ${args.slice(0, 4).join(' ')} failed:\n${r.stderr || r.stdout}`);
  return r.stdout + r.stderr;
}

function download() {
  if (fs.existsSync(path.join(BIN, 'peer'))) return;
  const sys = { linux: 'linux', darwin: 'darwin' }[os.platform()];
  const arch = { x64: 'amd64', arm64: 'arm64' }[os.arch()];
  if (!sys || !arch) throw new Error('Use Linux, macOS or Windows with WSL2');
  const url = `https://github.com/hyperledger/fabric/releases/download/v${VERSION}/hyperledger-fabric-${sys}-${arch}-${VERSION}.tar.gz`;
  log(`Downloading Hyperledger Fabric ${VERSION} (about 120 MB, first time only)`);
  fs.mkdirSync(HOME, { recursive: true });
  run('curl', ['-fsSL', '--retry', '3', '-o', 'fabric.tgz', url], {}, HOME);
  run('tar', ['xzf', 'fabric.tgz'], {}, HOME);
  fs.rmSync(path.join(HOME, 'fabric.tgz'));
}

// ---------- configuration ----------
function writeConfig() {
  const san = ['localhost', '127.0.0.1'].map((s) => `          - ${s}`).join('\n');
  const orgY = (name, dom, hosts) => `  - Name: ${name}\n    Domain: ${dom}\n    EnableNodeOUs: true\n    Specs:\n${hosts.map((h) => `      - Hostname: ${h}\n        SANS:\n${san}`).join('\n')}\n    Users:\n      Count: 0\n`;
  fs.writeFileSync(p('crypto-config.yaml'),
    `OrdererOrgs:\n${ORDERERS.map((o) => orgY(`${o.org}Orderer`, o.domain, ['node'])).join('')}PeerOrgs:\n${ORGS.map((o) => orgY(o.name, domain(o), Array.from({ length: o.peers }, (_, i) => `peer${i}`))).join('')}`);

  const orgDef = (name, msp, dir, ord, anchors) => ({
    Name: name, ID: msp, MSPDir: path.join(dir, 'msp'),
    Policies: {
      Readers: { Type: 'Signature', Rule: `OR('${msp}.member')` }, Writers: { Type: 'Signature', Rule: `OR('${msp}.member')` },
      Admins: { Type: 'Signature', Rule: `OR('${msp}.admin')` }, ...(ord ? {} : { Endorsement: { Type: 'Signature', Rule: `OR('${msp}.peer')` } }),
    },
    ...(ord ? { OrdererEndpoints: [ord] } : { AnchorPeers: anchors }),
  });
  const any = (r) => ({ Type: 'ImplicitMeta', Rule: r });
  const std = { Readers: any('ANY Readers'), Writers: any('ANY Writers'), Admins: any('MAJORITY Admins') };
  const ordererOrgs = ORDERERS.map((o) => orgDef(o.msp, o.msp, p('crypto/ordererOrganizations', o.domain), `127.0.0.1:${o.port}`));
  const profile = (ch) => ({
    Policies: std, Capabilities: { V2_0: true },
    Orderer: {
      OrdererType: 'etcdraft', BatchTimeout: '300ms', BatchSize: { MaxMessageCount: 100, AbsoluteMaxBytes: '10 MB', PreferredMaxBytes: '2 MB' },
      EtcdRaft: { Consenters: ORDERERS.map((o) => ({ Host: '127.0.0.1', Port: o.port, ClientTLSCert: path.join(o.dir, 'tls/server.crt'), ServerTLSCert: path.join(o.dir, 'tls/server.crt') })) },
      Organizations: ordererOrgs, Capabilities: { V2_0: true }, Policies: { ...std, BlockValidation: any('ANY Writers') },
    },
    Application: {
      Organizations: ORGS.filter((o) => o.channels.includes(ch)).map((o) => orgDef(o.msp, o.msp, orgDir(o), null, [{ Host: '127.0.0.1', Port: PEERS.find((x) => x.msp === o.msp).port }])),
      Capabilities: { V2_5: true },
      Policies: { ...std, LifecycleEndorsement: any('MAJORITY Endorsement'), Endorsement: any('MAJORITY Endorsement') },
    },
  });
  // JSON is valid YAML, so configtxgen reads this as is.
  fs.writeFileSync(p('configtx.yaml'), JSON.stringify({ Profiles: { relief: profile('relief'), invest: profile('invest') } }, null, 1));
  let core = fs.readFileSync(path.join(HOME, 'config/core.yaml'), 'utf8');
  core = core.replace('path: /opt/hyperledger/ccaas_builder', `path: ${path.join(HOME, 'builders/ccaas')}`).replace(/endpoint: unix:\/\/\/var\/run\/docker.sock/, 'endpoint: ""');
  fs.writeFileSync(p('core.yaml'), core);
  fs.copyFileSync(path.join(HOME, 'config/orderer.yaml'), p('orderer.yaml'));
}

/** Issues one client certificate per user, carrying the Hygeia role as a signed attribute. */
function issueUsers() {
  for (const u of USERS) {
    const o = ORGS.find((x) => x.msp === u.msp);
    const d = p('users', u.id);
    fs.mkdirSync(d, { recursive: true });
    const ca = path.join(orgDir(o), 'ca');
    const attrs = Buffer.from(JSON.stringify({ attrs: { 'hygeia.role': u.role, 'hygeia.id': u.id } })).toString('hex').replace(/(..)(?!$)/g, '$1:');
    fs.writeFileSync(path.join(d, 'ext.cnf'), `basicConstraints=critical,CA:FALSE\nkeyUsage=critical,digitalSignature\nsubjectKeyIdentifier=hash\nauthorityKeyIdentifier=keyid\n1.2.3.4.5.6.7.8.1=DER:${attrs}\n`);
    const k = path.join(d, 'key.pem');
    run('openssl', ['ecparam', '-name', 'prime256v1', '-genkey', '-noout', '-out', 'ec.pem'], {}, d);
    run('openssl', ['pkcs8', '-topk8', '-nocrypt', '-in', 'ec.pem', '-out', k], {}, d);
    run('openssl', ['req', '-new', '-key', k, '-subj', `/C=CH/O=${domain(o)}/OU=client/CN=${u.id}`, '-out', 'csr.pem'], {}, d);
    run('openssl', ['x509', '-req', '-in', 'csr.pem', '-CA', path.join(ca, `ca.${domain(o)}-cert.pem`), '-CAkey', path.join(ca, 'priv_sk'), '-set_serial', `0x${require('crypto').randomBytes(12).toString('hex')}`, '-days', '365', '-sha256', '-extfile', 'ext.cnf', '-out', 'cert.pem'], {}, d);
    for (const f of ['ec.pem', 'csr.pem', 'ext.cnf']) fs.rmSync(path.join(d, f));
    fs.chmodSync(k, 0o600);
  }
}

// ---------- processes ----------
const pidFile = (id) => p('pids', id);
function alive(id) {
  try { process.kill(Number(fs.readFileSync(pidFile(id), 'utf8')), 0); return true; } catch (e) { return false; }
}
function start(id, cmd, args, env, cwd = RUN) {
  if (alive(id)) return;
  const out = fs.openSync(p('logs', `${id}.log`), 'a');
  const c = spawn(cmd, args, { cwd, env: { PATH: process.env.PATH, HOME: process.env.HOME, ...env }, detached: true, stdio: ['ignore', out, out] });
  c.unref();
  fs.writeFileSync(pidFile(id), String(c.pid));
}
function stop(id) {
  if (alive(id)) process.kill(Number(fs.readFileSync(pidFile(id), 'utf8')), 'SIGKILL');
  fs.rmSync(pidFile(id), { force: true });
}
function portOpen(port) {
  return new Promise((res) => { const s = net.connect(port, '127.0.0.1', () => { s.destroy(); res(true); }); s.on('error', () => res(false)); });
}
async function waitPort(port, what) {
  for (let i = 0; i < 150; i++) { if (await portOpen(port)) return; await sleep(200); }
  throw new Error(`${what} did not start. See network/.run/logs`);
}

function startOrderer(o) {
  const t = path.join(o.dir, 'tls');
  start(o.id, path.join(BIN, 'orderer'), [], {
    FABRIC_CFG_PATH: RUN, FABRIC_LOGGING_SPEC: 'WARN', ORDERER_GENERAL_LISTENADDRESS: '127.0.0.1', ORDERER_GENERAL_LISTENPORT: o.port,
    ORDERER_GENERAL_LOCALMSPID: o.msp, ORDERER_GENERAL_LOCALMSPDIR: path.join(o.dir, 'msp'), ORDERER_GENERAL_TLS_ENABLED: 'true',
    ORDERER_GENERAL_TLS_PRIVATEKEY: path.join(t, 'server.key'), ORDERER_GENERAL_TLS_CERTIFICATE: path.join(t, 'server.crt'), ORDERER_GENERAL_TLS_ROOTCAS: `[${path.join(t, 'ca.crt')}]`,
    ORDERER_GENERAL_CLUSTER_CLIENTCERTIFICATE: path.join(t, 'server.crt'), ORDERER_GENERAL_CLUSTER_CLIENTPRIVATEKEY: path.join(t, 'server.key'), ORDERER_GENERAL_CLUSTER_ROOTCAS: `[${path.join(t, 'ca.crt')}]`,
    ORDERER_GENERAL_BOOTSTRAPMETHOD: 'none', ORDERER_CHANNELPARTICIPATION_ENABLED: 'true', ORDERER_ADMIN_LISTENADDRESS: `127.0.0.1:${o.admin}`, ORDERER_ADMIN_TLS_ENABLED: 'true',
    ORDERER_ADMIN_TLS_CERTIFICATE: path.join(t, 'server.crt'), ORDERER_ADMIN_TLS_PRIVATEKEY: path.join(t, 'server.key'), ORDERER_ADMIN_TLS_CLIENTAUTHREQUIRED: 'true', ORDERER_ADMIN_TLS_CLIENTROOTCAS: `[${path.join(t, 'ca.crt')}]`,
    ORDERER_FILELEDGER_LOCATION: p('data', o.id), ORDERER_CONSENSUS_WALDIR: p('data', o.id, 'wal'), ORDERER_CONSENSUS_SNAPDIR: p('data', o.id, 'snap'), ORDERER_OPERATIONS_LISTENADDRESS: '127.0.0.1:0',
  });
}

function startPeer(x) {
  const t = path.join(x.dir, 'tls');
  const addr = `127.0.0.1:${x.port}`;
  const mate = PEERS.find((y) => y.msp === x.msp && y.id !== x.id) || x;
  start(x.id, path.join(BIN, 'peer'), ['node', 'start'], {
    FABRIC_CFG_PATH: RUN, FABRIC_LOGGING_SPEC: 'WARN', CORE_PEER_ID: x.id, CORE_PEER_ADDRESS: addr, CORE_PEER_LISTENADDRESS: addr, CORE_PEER_CHAINCODEADDRESS: `127.0.0.1:${x.port + 1}`, CORE_PEER_CHAINCODELISTENADDRESS: `127.0.0.1:${x.port + 1}`,
    CORE_PEER_GOSSIP_BOOTSTRAP: `127.0.0.1:${mate.port}`, CORE_PEER_GOSSIP_EXTERNALENDPOINT: addr, CORE_PEER_GOSSIP_RECONNECTINTERVAL: '3s', CORE_PEER_GOSSIP_ALIVETIMEINTERVAL: '1s', CORE_PEER_LOCALMSPID: x.msp, CORE_PEER_MSPCONFIGPATH: path.join(x.dir, 'msp'), CORE_PEER_FILESYSTEMPATH: p('data', x.id),
    CORE_LEDGER_SNAPSHOTS_ROOTDIR: p('data', x.id, 'snapshots'), CORE_PEER_TLS_ENABLED: 'true', CORE_PEER_TLS_CERT_FILE: path.join(t, 'server.crt'), CORE_PEER_TLS_KEY_FILE: path.join(t, 'server.key'), CORE_PEER_TLS_ROOTCERT_FILE: path.join(t, 'ca.crt'),
    CORE_OPERATIONS_LISTENADDRESS: '127.0.0.1:0', CORE_VM_ENDPOINT: '',
    CHAINCODE_AS_A_SERVICE_BUILDER_CONFIG: JSON.stringify({ relief: `127.0.0.1:${x.cc.relief}`, invest: `127.0.0.1:${x.cc.invest}` }),
  });
}
function startChaincode(x) {
  for (const ch of x.channels) {
    start(`${x.id}-${ch}`, process.execPath, [path.join(CC, 'node_modules/fabric-shim/cli.js'), 'server', `--chaincode-address=127.0.0.1:${x.cc[ch]}`, `--chaincode-id=${fs.readFileSync(p(`${ch}.pkgid`), 'utf8')}`],
      { HYGEIA_CONTRACT: ch, CORE_CHAINCODE_LOGGING_LEVEL: 'error', NODE_ENV: 'production' }, CC);
  }
}

const admin = (x) => {
  const o = ORGS.find((y) => y.msp === x.msp);
  return { FABRIC_CFG_PATH: RUN, FABRIC_LOGGING_SPEC: 'ERROR', CORE_PEER_TLS_ENABLED: 'true', CORE_PEER_LOCALMSPID: x.msp, CORE_PEER_ADDRESS: `127.0.0.1:${x.port}`, CORE_PEER_TLS_ROOTCERT_FILE: path.join(x.dir, 'tls/ca.crt'), CORE_PEER_MSPCONFIGPATH: path.join(orgDir(o), 'users', `Admin@${domain(o)}`, 'msp') };
};
const peerCli = (x, args) => run(path.join(BIN, 'peer'), args, admin(x));
const ordArgs = ['-o', `127.0.0.1:${ORDERERS[0].port}`, '--tls', '--cafile', path.join(ORDERERS[0].dir, 'tls/ca.crt')];

async function retry(fn, tries = 25) {
  for (let i = 1; ; i++) { try { return fn(); } catch (e) { if (i >= tries) throw e; await sleep(1000); } }
}

async function deploy(ch) {
  const d = p('pkg', ch); fs.mkdirSync(d, { recursive: true });
  fs.writeFileSync(path.join(d, 'connection.json'), JSON.stringify({ address: `{{.${ch}}}`, dial_timeout: '10s', tls_required: false }));
  fs.writeFileSync(path.join(d, 'metadata.json'), JSON.stringify({ type: 'ccaas', label: `${ch}_1.0` }));
  run('tar', ['czf', 'code.tar.gz', 'connection.json'], {}, d);
  run('tar', ['czf', `../${ch}.tgz`, 'metadata.json', 'code.tar.gz'], {}, d);
  const pkg = p('pkg', `${ch}.tgz`);
  const pkgId = run(path.join(BIN, 'peer'), ['lifecycle', 'chaincode', 'calculatepackageid', pkg], { FABRIC_CFG_PATH: RUN, FABRIC_LOGGING_SPEC: 'ERROR' }).trim();
  fs.writeFileSync(p(`${ch}.pkgid`), pkgId);
  const members = PEERS.filter((x) => x.channels.includes(ch));
  for (const x of members) peerCli(x, ['lifecycle', 'chaincode', 'install', pkg]);
  const def = ['--channelID', ch, '--name', ch, '--version', '1.0', '--sequence', '1', ...(ch === 'relief' ? ['--collections-config', path.join(__dirname, 'collections-relief.json')] : [])];
  const firsts = ORGS.filter((o) => o.channels.includes(ch)).map((o) => PEERS.find((x) => x.msp === o.msp));
  for (const x of firsts) await retry(() => peerCli(x, ['lifecycle', 'chaincode', 'approveformyorg', ...ordArgs, ...def, '--package-id', pkgId]));
  await retry(() => peerCli(firsts[0], ['lifecycle', 'chaincode', 'commit', ...ordArgs, ...def, ...firsts.flatMap((x) => ['--peerAddresses', `127.0.0.1:${x.port}`, '--tlsRootCertFiles', path.join(x.dir, 'tls/ca.crt')])]));
}

/** Which nodes one peer can currently see with a working contract on a channel. */
function seenBy(x, ch) {
  const d = p('users', USERS.find((u) => u.msp === x.msp).id);
  const out = spawnSync(path.join(BIN, 'discover'), ['--peerTLSCA', path.join(x.dir, 'tls/ca.crt'), '--userKey', path.join(d, 'key.pem'), '--userCert', path.join(d, 'cert.pem'), '--MSP', x.msp, 'peers', '--channel', ch, '--server', `127.0.0.1:${x.port}`], { encoding: 'utf8', timeout: 10000 });
  try { return JSON.parse(out.stdout).filter((q) => (q.Chaincodes || []).includes(ch)).length; } catch (e) { return 0; }
}
/** Running is not enough: transactions need every node to have found the others. */
async function waitDiscovery() {
  for (const ch of ['relief', 'invest']) {
    const members = PEERS.filter((x) => x.channels.includes(ch));
    for (const x of members) {
      for (let i = 0; seenBy(x, ch) < members.length; i++) {
        if (i > 120) throw new Error(`${x.id} cannot see all nodes on the ${ch} channel. See network/.run/logs`);
        await sleep(1000);
      }
    }
  }
}

async function startAll() {
  for (const d of ['logs', 'pids']) fs.mkdirSync(p(d), { recursive: true });
  ORDERERS.forEach(startOrderer);
  for (const o of ORDERERS) await waitPort(o.admin, o.id);
  PEERS.forEach(startPeer);
  for (const x of PEERS) await waitPort(x.port, x.id);
}

async function up() {
  if (!fs.existsSync(path.join(CC, 'node_modules'))) throw new Error('Run "npm install" first');
  download();
  if (fs.existsSync(p('ready'))) {
    log('Starting the existing network'); await startAll();
  } else {
    down(true);
    fs.mkdirSync(p('users'), { recursive: true });
    log('Creating certificates and channel configuration');
    writeConfig();
    run(path.join(BIN, 'cryptogen'), ['generate', '--config', p('crypto-config.yaml'), '--output', p('crypto')]);
    issueUsers();
    for (const ch of ['relief', 'invest']) run(path.join(BIN, 'configtxgen'), ['-profile', ch, '-channelID', ch, '-outputBlock', p(`${ch}.block`)], { FABRIC_CFG_PATH: RUN });
    log(`Starting ${ORDERERS.length} ordering nodes and ${PEERS.length} peers`);
    await startAll();
    for (const ch of ['relief', 'invest']) {
      for (const o of ORDERERS) {
        const t = path.join(o.dir, 'tls');
        const r = run(path.join(BIN, 'osnadmin'), ['channel', 'join', '--channelID', ch, '--config-block', p(`${ch}.block`), '-o', `127.0.0.1:${o.admin}`, '--ca-file', path.join(t, 'ca.crt'), '--client-cert', path.join(t, 'server.crt'), '--client-key', path.join(t, 'server.key')]);
        if (!/Status: 201/.test(r)) throw new Error(r);
      }
      for (const x of PEERS.filter((y) => y.channels.includes(ch))) peerCli(x, ['channel', 'join', '-b', p(`${ch}.block`)]);
    }
    log('Every organisation installs and approves the smart contracts');
    for (const ch of ['relief', 'invest']) await deploy(ch);
    fs.writeFileSync(p('ready'), new Date().toISOString());
  }
  PEERS.forEach(startChaincode);
  for (const x of PEERS) for (const ch of x.channels) await waitPort(x.cc[ch], `${x.id} ${ch} contract`);
  log('Waiting until every node has found the others');
  await waitDiscovery();
  log('Network is up');
}

function processes() { return fs.existsSync(p('pids')) ? fs.readdirSync(p('pids')) : []; }
function down(quiet) {
  processes().forEach(stop);
  fs.rmSync(RUN, { recursive: true, force: true });
  if (!quiet) log('Network stopped and its data deleted');
}
/** Kills or restarts one node together with its contract processes, as if the site lost power. */
async function setNode(id, on) {
  const o = ORDERERS.find((x) => x.id === id);
  const x = PEERS.find((y) => y.id === id);
  if (!o && !x) throw new Error(`Unknown node ${id}`);
  if (o) { if (on) { startOrderer(o); await waitPort(o.port, id); } else stop(id); return; }
  if (on) { startPeer(x); startChaincode(x); await waitPort(x.port, id); for (const ch of x.channels) await waitPort(x.cc[ch], id); } else [id, ...x.channels.map((ch) => `${id}-${ch}`)].forEach(stop);
}
function status() {
  return [...PEERS.map((x) => ({ id: x.id, kind: 'peer', msp: x.msp, org: x.org, channels: x.channels, up: alive(x.id) })), ...ORDERERS.map((o) => ({ id: o.id, kind: 'orderer', org: o.org, channels: ['relief', 'invest'], up: alive(o.id) }))];
}
module.exports = { setNode, status, up, down };

if (require.main === module) {
  const [cmd, arg] = process.argv.slice(2);
  const act = {
    up, down, pause: () => { processes().forEach(stop); log('Network stopped, data kept'); },
    status: () => status().forEach((n) => log(`${n.up ? 'up  ' : 'DOWN'}  ${n.id}`)),
    'stop-node': () => setNode(arg, false), 'start-node': () => setNode(arg, true),
  }[cmd];
  if (!act) { console.log('Usage: node network/net.js up | pause | down | status | stop-node <id> | start-node <id>'); process.exit(1); }
  Promise.resolve().then(() => act()).catch((e) => { console.error(e.message); process.exit(1); });
}
