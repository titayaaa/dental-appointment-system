import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  toLocalDateStr,
  isWithinCancellationCutoff,
  shouldRefreshRescheduleOnError,
  computeBarPercent,
  filterVisibleReminders,
} from '../src/utils/clientGuards.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const appSource = fs.readFileSync(path.resolve(__dirname, '../src/App.tsx'), 'utf8');

describe('SmileSync Frontend Automated Guard & UI Regression Tests (Closes Lab 7 TD-02)', () => {
  it('TEST-FE-01 (DEF-04): toLocalDateStr formats UTC timestamps in Asia/Bangkok without -1 day shift', () => {
    assert.equal(toLocalDateStr('2026-12-13T00:00:00.000Z'), '2026-12-13');
    assert.equal(toLocalDateStr('2026-12-13T17:00:00.000Z'), '2026-12-14');
    assert.equal(toLocalDateStr(null), '');
  });

  it('TEST-FE-02 (CR-01 / BR-06b): isWithinCancellationCutoff blocks <24h and allows >=24h', () => {
    const now = Date.UTC(2026, 11, 13, 10, 0, 0);
    const in23h59m = new Date(now + (23 * 60 + 59) * 60 * 1000).toISOString();
    const in24h00m = new Date(now + 24 * 60 * 60 * 1000).toISOString();
    const in48h = new Date(now + 48 * 60 * 60 * 1000).toISOString();

    assert.equal(isWithinCancellationCutoff(in23h59m, now), true);
    assert.equal(isWithinCancellationCutoff(in24h00m, now), false);
    assert.equal(isWithinCancellationCutoff(in48h, now), false);
  });

  it('TEST-FE-03 (F-06): shouldRefreshRescheduleOnError triggers slot reload on 409 Conflict', () => {
    assert.equal(shouldRefreshRescheduleOnError(409, 'Conflict'), true);
    assert.equal(shouldRefreshRescheduleOnError(undefined, 'The selected time slot is no longer available'), true);
    assert.equal(shouldRefreshRescheduleOnError(400, 'At least 24 hours'), false);
  });

  it('TEST-FE-04 (F-08): computeBarPercent handles normal ratios and zero denominators safely', () => {
    assert.equal(computeBarPercent(3, 8), 38);
    assert.equal(computeBarPercent(0, 0), 0);
    assert.equal(computeBarPercent(5, 0), 0);
  });

  it('TEST-FE-05 (F-09): filterVisibleReminders excludes dismissed appointment IDs cleanly', () => {
    const sample = [
      { appointmentId: 'apt-1', type: 'UPCOMING_48H' },
      { appointmentId: 'apt-2', type: 'CANCELLED_CONFLICT' },
    ];
    const visible = filterVisibleReminders(sample, ['apt-1']);
    assert.equal(visible.length, 1);
    assert.equal(visible[0].appointmentId, 'apt-2');
  });

  it('TEST-FE-06 (Auth & Release Hygiene): App.tsx clears all user states on logout and displays Final Release v1.0', () => {
    assert.match(appSource, /setMyAppointments\(\[\]\)/);
    assert.match(appSource, /setMyReminders\(\[\]\)/);
    assert.match(appSource, /setClinicAnalytics\(null\)/);
    assert.match(appSource, /setSuccessCode\(null\)/);
    assert.match(appSource, /Final Release v1\.0/);
  });
});
