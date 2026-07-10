// NOTE: Keep this file in sync with src/lib/drwa.ts.
// This JS mirror exists to allow the lightweight Node harness to run without a build step.

export const DRWA_DENIAL_LABELS = {
  DRWA_KYC_REQUIRED: 'KYC not approved',
  DRWA_AML_BLOCKED: 'AML blocked',
  DRWA_JURISDICTION_BLOCKED: 'Jurisdiction not allowed',
  DRWA_INVESTOR_CLASS_BLOCKED: 'Investor class not allowed',
  DRWA_TOKEN_PAUSED: 'Token paused',
  DRWA_TRANSFER_LOCKED: 'Transfer locked',
  DRWA_RECEIVE_LOCKED: 'Receive locked',
  DRWA_AUDITOR_REQUIRED: 'Auditor approval required',
  DRWA_ASSET_EXPIRED: 'Asset expired',
  DRWA_TRAVEL_RULE_REQUIRED: 'Travel rule attestation required',
  DRWA_SANCTIONS_MATCH: 'Sanctions screening blocked transfer',
  DRWA_WIND_DOWN_ACTIVE: 'Wind-down restrictions active',
  DRWA_COMPLIANCE_STATE_MISSING: 'Compliance state missing',
  DRWA_POLICY_NOT_SYNCED: 'Policy not synced'
};

export const getDrwaStatusLabel = (status) => {
  switch (status) {
    case 'cleared':
      return 'Compliance: Cleared';
    case 'restricted':
      return 'Compliance: Restricted';
    default:
      return 'Compliance: Unverified';
  }
};

export const parseDrwaDetails = (raw) => {
  if (!raw) {
    return null;
  }
  const sourceShape = raw?.drwa ? 'canonical' : 'legacyNested';
  const rawDrwa = raw?.drwa ?? raw?.data?.drwa;
  if (!rawDrwa) {
    console.warn('Unexpected DRWA response shape', raw);
    return null;
  }
  const denialCode = rawDrwa.denialCode;
  const denialMessage = rawDrwa.denialMessage;
  const hasSignal = Boolean(
    rawDrwa.hasComplianceSignal || rawDrwa.isDrwa || rawDrwa.regulated
  );
  const isMismatch = Boolean(denialCode && !rawDrwa.isDrwa && !rawDrwa.regulated);
  const status = denialCode ? 'restricted' : hasSignal ? 'cleared' : 'unverified';
  return {
    status,
    denialCode,
    denialMessage,
    hasSignal,
    isMismatch,
    sourceShape
  };
};
