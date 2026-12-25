# Hygeia architecture

## Overview

```mermaid
flowchart TB
  app[Web app] --> gw[Gateway]
  gw --> relief
  gw --> invest
  subgraph relief[Relief channel: 4 of 7 must endorse]
    gov1[Government x2]; tel[Telecom]; she[Shelter]; foo[Food]; med[Medical]; tra[Transport]; ngo1[NGO]
  end
  subgraph invest[Investment channel: 2 of 3 must endorse]
    hyg[Hygeia]; gov2[Government]; ngo2[NGO]
  end
  relief --> raft[Raft ordering: Government, Telecom, NGO]
  invest --> raft
```

## From the business plan to the code

| The plan says | In the prototype |
|---|---|
| Consortium, permissioned blockchain on Hyperledger Fabric | Fabric 2.5.12, 8 organisations, 9 peers, 3 ordering nodes, TLS between all nodes |
| Government adds members to the network | `ApplyProvider`, `DecideProvider`. A provider can do nothing until approved |
| Residents register with name, birth date and AHV number, validated by the canton | `SubmitIdentity`, `ApplyResident`, `CheckIdentity`, `DecideResident` |
| Medical information helps medical providers | `SubmitMedical`, `ReadMedical` |
| Delegated validation: shelters validate arrivals, NGOs validate receipt of goods | `ConfirmArrival`, `ValidateReceipt` |
| Smart contracts disburse funds automatically | `CreateAgreement` and `settle`. Payment is recorded in the same transaction as the validation |
| Requests without a smart contract can still be approved and recorded | `RequestFunding`, `DecideFunding` |
| Government keeps power over monetary transactions | Agreement and budget records need a government peer's signature (key-level endorsement) |
| Shelter matching by need and location | `MatchShelters`, `ReserveShelter`, `CancelShelter` |
| Food stock updated when a delivery is validated | `ValidateReceipt` |
| Medical supply chain tracked | Lot number and expiry on stock and orders, plus `History` |
| Medical personnel deployed on request | `RequestCare`, `DeployStaff`, `CompleteCare` |
| Transport providers publish coverage and capacity, and record people moved | `RequestTransport`, `AcceptTrip`, `ConfirmDropOff` |
| Telecom locates missing persons. Sheltered means safe, high-risk area means rescue | `ReportMissing`, `LocateMissing`, `StartRescue`, `CompleteRescue` |
| Emergency declarations, and social media checked before it spreads | `DeclareDisaster`, `PublishAlert`, `SubmitReport`, `ValidateReport` |
| Resilient when the event destroys infrastructure | Tested: 3 of 7 organisations lost, or 1 of 3 ordering nodes |
| 720,000,000 HYGA at USD 0.10, 10% commission, constant supply | `invest.js`. `audit` accounts for every token |
| Fund projects, staking rewards, voting power | `FundProject`, `AttestMilestone`, `Stake`, `Vote` |
| Prototype with simulation environment and performance parameters | `scenario/`, `simulator/`, `bench/` |

## Where the prototype departs from the plan

1. **Personal data is not on the shared ledger.** The plan says all data is visible to the whole network and can never be changed. That conflicts with the right to erasure in Swiss and EU data protection law. Identity, medical data and coordinates therefore live in Fabric private data collections. Other organisations hold salted hashes only, and the private copy can be purged. The pseudonymous history does remain, including which resident number is in which shelter; whether that is acceptable needs a legal review.
2. **No commission on relief.** The plan says both that the relief network is free and that every transaction costs 10%. The commission applies to HYGA transactions only.
3. **Two channels.** Hygeia's investment node holds no data about victims.
4. **Hygeia cannot release project money.** The government or an NGO must confirm each milestone.
5. **Nobody validates their own claim.** For example the receiving shelter confirms a coach drop-off. One exception remains: a shelter confirms its own arrivals. It is limited to places that the resident, an NGO or the government reserved, so it cannot invent guests. It could still claim that someone with a reservation arrived, or work together with a resident.

## Abuse cases

A review before publication tried to cheat the contracts. These attempts worked at first. Each is now blocked and has a test.

| Attempt | Now |
|---|---|
| A shelter requests, reserves and confirms 50 guests who never asked, and is paid | Only the resident, an NGO or the government can request and reserve a place |
| An invented arrival marks a missing person as safe | Follows from the rule above |
| A suspended or unapproved clinic overwrites medical data | Only approved medical providers can write it |
| One resident reserves every bed in a shelter | One open request per resident. Places can be cancelled, and released by the shelter after 12 hours |
| A provider takes the id of someone else's payment, which then fails | Automatic payment ids have their own reserved form |
| A supplier suspended after dispatch is still paid automatically | The payment waits for a government decision |
| Medicine with the expiry date "soon" is accepted | Dates are checked |

## Measured performance

All 12 nodes and the contract processes shared one machine with 2 processor cores and 8 GB of memory. See `bench/results.json`.

| Load | Parallel users | Per second | Median | 95% within |
|---|--:|--:|--:|--:|
| Independent transactions | 1 | 2.9 | 0.35 s | 0.37 s |
| Independent transactions | 10 | 19.9 | 0.50 s | 0.58 s |
| Independent transactions | 25 | 34.1 | 0.72 s | 0.94 s |
| Independent transactions | 50 | 39.7 | 1.22 s | 1.75 s |
| Independent transactions | 100 | 44.1 | 2.17 s | 3.11 s |
| Many sites order the same stock | 10 | 19.5 | 0.52 s | 0.56 s |
| Many sites order the same stock | 50 | 39.9 | 1.24 s | 1.63 s |
| One supplier dispatches in parallel | 1 | 2.9 | 0.34 s | 0.36 s |
| One supplier dispatches in parallel | 5 | 2.5 | 0.37 s | 15.67 s |
| One supplier dispatches in parallel | 10 | 2.4 | 0.42 s | 18.26 s |
| Reads | 10 | 445.7 | 0.02 s | 0.04 s |
| Reads | 50 | 647.3 | 0.07 s | 0.12 s |

Each write is signed, endorsed, ordered, validated and committed. With one user, most of the wait is the 300 ms block interval. Throughput levels off at roughly 35 to 45 writes per second because the 2 cores are shared. Production hardware, network distance between sites and database size will all change these figures, so measure again there.

**A design problem the benchmark found.** At first every order reserved stock directly. Orders for the same item then invalidated each other: about 2 per second, with failures. Orders now only read stock, and the supplier reserves it at dispatch.

**What remains.** Any single record can change about 2 to 3 times per second. That still limits one supplier dispatching the same item in parallel, and many reservations at one shelter. Requests are retried until they succeed, so some wait more than 10 seconds. Splitting such a record into several partitions would raise the limit.

## Failure behaviour (tested on the live network)

| Event | Result |
|---|---|
| 3 of 7 organisations lost | Work continues |
| 4 of 7 lost | New records stop. Reading still works. Nodes catch up by themselves on return |
| 1 of 3 ordering nodes lost | Work continues |
| Both government nodes lost | Requests, dispatches and rescues continue. Confirmations that release agreement money wait |

## Limits

- **Keys.** The gateway holds all user keys. In production each person's key stays on their own device, and the government issues certificates through Fabric CA. The prototype issues them with OpenSSL.
- **Money.** A "released" payment is a ledger record. No bank or payment provider is connected.
- **HYGA.** A token on a permissioned Fabric ledger cannot trade on public exchanges as the plan describes. That needs a public-chain token or a bridge, and FINMA's view of the token before any sale.
- **New organisations.** Providers join at run time. Adding a whole new organisation with its own node needs a channel configuration update, which is not scripted.
- **Ordering.** Raft tolerates crashes, not malicious ordering nodes. Fabric 3 offers a Byzantine fault tolerant option.
- **Not built.** Native mobile app, telecom and weather integrations (location is entered by hand), big data analysis, token exchange, trading, mining and coaching.
- **Not audited.** The abuse cases above are a self-review, not a security audit. Contract connections on the local machine are not encrypted.
