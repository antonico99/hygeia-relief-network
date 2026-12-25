'use strict';
/** Key-level endorsement: any later change to this key also needs the named organisation's own peer to sign. */
module.exports.requireOrg = async function requireOrg(ctx, key, msp) {
  const { KeyEndorsementPolicy } = require('fabric-shim');
  const p = new KeyEndorsementPolicy();
  p.addOrgs('PEER', msp);
  await ctx.stub.setStateValidationParameter(key, p.getPolicy());
};
