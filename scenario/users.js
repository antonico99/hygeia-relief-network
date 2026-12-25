'use strict';
// Everyone here is invented. Each entry becomes an X.509 certificate on the real network.
const u = (id, msp, role, label) => ({ id, msp, role, label });
const USERS = [
  u('canton-zug', 'GovernmentMSP', 'authority', 'Cantonal authority'),
  u('alpnet', 'TelecomMSP', 'provider', 'AlpNet Telecom'),
  u('school-hall', 'ShelterMSP', 'provider', 'School Hall Cham'),
  u('sports-centre', 'ShelterMSP', 'provider', 'Sports Centre Baar'),
  u('central-kitchen', 'FoodMSP', 'provider', 'Central Kitchen'),
  u('valley-clinic', 'MedicalMSP', 'provider', 'Valley Clinic'),
  u('lake-coaches', 'TransportMSP', 'provider', 'Lake Coaches'),
  u('relief-corps', 'NgoMSP', 'provider', 'Relief Corps'),
  u('resident-01', 'GovernmentMSP', 'resident', 'Resident 01'),
  u('resident-02', 'GovernmentMSP', 'resident', 'Resident 02'),
  u('resident-03', 'GovernmentMSP', 'resident', 'Resident 03'),
  u('hygeia-operator', 'HygeiaMSP', 'operator', 'Hygeia operator'),
  u('investor-a', 'HygeiaMSP', 'investor', 'Investor A'),
  u('investor-b', 'HygeiaMSP', 'investor', 'Investor B'),
];
const ZONES = { zug: 'Zug', baar: 'Baar', cham: 'Cham', steinhausen: 'Steinhausen', unteraegeri: 'Unterägeri', menzingen: 'Menzingen' };
const ORGS = [
  { msp: 'GovernmentMSP', name: 'Government', channels: ['relief', 'invest'], peers: 2 },
  { msp: 'TelecomMSP', name: 'Telecom', channels: ['relief'], peers: 1 },
  { msp: 'ShelterMSP', name: 'Shelter', channels: ['relief'], peers: 1 },
  { msp: 'FoodMSP', name: 'Food', channels: ['relief'], peers: 1 },
  { msp: 'MedicalMSP', name: 'Medical', channels: ['relief'], peers: 1 },
  { msp: 'TransportMSP', name: 'Transport', channels: ['relief'], peers: 1 },
  { msp: 'NgoMSP', name: 'NGO', channels: ['relief', 'invest'], peers: 1 },
  { msp: 'HygeiaMSP', name: 'Hygeia', channels: ['invest'], peers: 1 },
];
/** Transactions that carry private data may only be executed by the organisations allowed to see it. */
const PRIVATE_ENDORSERS = {
  SubmitIdentity: ['GovernmentMSP'], EraseIdentity: ['GovernmentMSP'], CheckIdentity: ['GovernmentMSP'],
  SubmitMedical: ['MedicalMSP'], EraseMedical: ['MedicalMSP'], ReadMedical: ['MedicalMSP'],
  SubmitLocation: ['TelecomMSP'],
};
module.exports = { USERS, ZONES, ORGS, PRIVATE_ENDORSERS };
