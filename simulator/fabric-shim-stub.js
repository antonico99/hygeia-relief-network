'use strict';
class KeyEndorsementPolicy { addOrgs(role, ...orgs) { this.org = orgs[0]; } getPolicy() { return this.org; } }
module.exports = { KeyEndorsementPolicy };
