import path from 'node:path';
import { pathToFileURL } from 'node:url';

const assert = (condition, message) => {
  if (!condition) {
    throw new Error(message);
  }
};

const run = async () => {
  const modulePath = path.resolve('src/lib/drwa.js');
  const moduleUrl = pathToFileURL(modulePath).href;
  const drwa = await import(moduleUrl);

  const { parseDrwaDetails, getDrwaStatusLabel, DRWA_DENIAL_LABELS } = drwa;

  const denied = parseDrwaDetails({
    drwa: { denialCode: 'DRWA_KYC_REQUIRED', isDrwa: true }
  });
  assert(denied?.status === 'restricted', 'denial should map to restricted');
  assert(denied?.sourceShape === 'canonical', 'canonical DRWA shape expected');
  assert(
    getDrwaStatusLabel(denied.status) === 'Compliance: Restricted',
    'restricted label mismatch'
  );
  assert(
    DRWA_DENIAL_LABELS.DRWA_KYC_REQUIRED === 'KYC not approved',
    'denial label mapping mismatch'
  );
  assert(
    DRWA_DENIAL_LABELS.DRWA_TRAVEL_RULE_REQUIRED ===
      'Travel rule attestation required',
    'travel rule label mapping mismatch'
  );

  const cleared = parseDrwaDetails({
    drwa: { hasComplianceSignal: true, isDrwa: true }
  });
  assert(cleared?.status === 'cleared', 'signal should map to cleared');

  const warnings = [];
  const originalWarn = console.warn;
  console.warn = (...args) => {
    warnings.push(args);
  };
  const unverified = parseDrwaDetails({});
  console.warn = originalWarn;
  assert(unverified === null, 'empty payload should return null');
  assert(
    warnings.some(([message]) => message === 'Unexpected DRWA response shape'),
    'unexpected DRWA shape should be observable'
  );

  const legacyNested = parseDrwaDetails({
    data: { drwa: { hasComplianceSignal: true, regulated: true } }
  });
  assert(legacyNested?.status === 'cleared', 'legacy nested fallback should map');
  assert(
    legacyNested?.sourceShape === 'legacyNested',
    'legacy nested fallback should be observable'
  );

  const mismatch = parseDrwaDetails({
    drwa: { denialCode: 'DRWA_TOKEN_PAUSED', isDrwa: false }
  });
  assert(mismatch?.isMismatch === true, 'mismatch flag should be true');

  console.log('DRWA compliance harness: OK');
};

run().catch((err) => {
  console.error('DRWA compliance harness: FAIL');
  console.error(err?.message || err);
  process.exit(1);
});
