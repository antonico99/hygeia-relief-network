# Hygeia relief network

[![CI](https://github.com/antonico99/hygeia-relief-network/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/antonico99/hygeia-relief-network/actions/workflows/ci.yml)
![node](https://img.shields.io/badge/node-18+-blue)
![license](https://img.shields.io/badge/license-MIT-green)

**A disaster relief network on a consortium blockchain.** Government, shelters, food and medical suppliers, transport, telecom and NGOs share one ledger. Aid is paid for automatically once someone other than the supplier confirms that it arrived.

It is a working prototype on **Hyperledger Fabric**: 8 organisations, 9 peers, 3 ordering nodes, two channels, smart contracts and a web app.

**[Try the demo](https://antonico99.github.io/hygeia-relief-network/)**. It runs the same smart contracts in your browser on a simulated network. Play a flood exercise in 12 steps, act as any participant, tamper with a block, or switch nodes off.

![The web app after the flood exercise](docs/screenshot.png)

**What to look at**

- **A real network, tested:** GitHub Actions starts all 12 nodes, plays the flood and runs 18 checks, including lost nodes and which disk holds which data.
- **Personal data stays off the shared ledger:** names go to government nodes only, medical needs to medical nodes only. Everyone else sees a salted hash, and the private copy can be erased.
- **Nobody confirms their own claim:** a supplier can't confirm its own delivery, nor a coach company its own trip. The one exception is [documented](docs/ARCHITECTURE.md#where-the-prototype-departs-from-the-plan).
- **It was attacked before it was published:** seven attempts to cheat worked, for example a shelter being paid for invented guests. [Each is now blocked and tested](docs/ARCHITECTURE.md#abuse-cases).
- **Measured, with its limits:** about 40 writes per second with all nodes on one 2-core machine, and only 2 to 3 per second on any single record.

## Why a blockchain?

Because these organisations have to act on the same facts at once, without one of them owning the database. In a disaster any of them may drop out: here work continues with three of the seven relief organisations offline. If a single trusted operator were acceptable, an ordinary database would be simpler and faster.

## Run it

Needs Node.js 18 or newer.

```
npm install
npm test            # 23 contract tests, no network needed
npm run demo        # simulated network, http://localhost:8080
```

### The real network

Works on Linux, macOS and Windows with WSL2, without Docker. Needs `openssl`, `curl`, `tar`, about 4 GB of free memory, and free ports 7050 to 14060. The first start downloads Hyperledger Fabric 2.5.12 (about 120 MB) from its GitHub releases.

```
npm run network:up        # certificates, 12 nodes, 2 channels, contracts deployed
npm run scenario          # plays the flood exercise
npm start                 # web app on the live network, http://localhost:8080
npm run test:network      # 18 checks, needs the scenario to have been played
npm run bench             # measures speed, writes bench/results.json
npm run network:down      # stops everything and deletes the data
```

Run the scenario once per fresh network. If it is interrupted, run `network:down` and `network:up` first. `node network/net.js pause` stops the network and keeps its data, and `node network/net.js stop-node food-peer0` kills one node.

## What is where

| Folder | Content |
|---|---|
| `chaincode/lib/relief.js` | Relief contract: registration, shelters, supplies, care, transport, missing persons, alerts, payments |
| `chaincode/lib/invest.js` | Investment contract: token, project funding, staking, voting |
| `network/` | Starts and stops the Fabric consortium, private data rules |
| `gateway/` | Connects the web app to Fabric |
| `simulator/` | In-memory network that runs the same contracts |
| `scenario/` | The participants and the flood storyline |
| `web/` | The app. Run `npm run build:web` after changing contracts, simulator, scenario or benchmark results |
| `docs/ARCHITECTURE.md` | From the plan to the code, design decisions, abuse cases, performance, limits |

## Limits

- **Not for real people's data.** The web server holds every participant's key so that one person can play all roles. It accepts connections from the same computer only.
- **No money moves.** A "released" payment is a ledger record.
- **HYGA is not a real token.** It exists only in this simulation. Nothing is offered or sold, and nothing here is investment advice.
- **No security audit.** More in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md#limits).

## Background and license

Hygeia is a fictional company from the business plan I wrote as my Executive MBA capstone. The plan was graded; this prototype was not part of it. I built it afterwards with Claude (Anthropic). It departs from the plan where the plan would not hold up. All people, organisations and data are invented.

Released under the [MIT License](LICENSE).
