// The site snows from 1 December to 6 January, by the visitor's own date.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { festiveLine, snowSeason } from '../../../src/scripts/demos/season.js';

describe('snow season', () => {
  it('snows through December and the first week of January', () => {
    assert.equal(snowSeason(new Date(2026, 11, 1)), true);
    assert.equal(snowSeason(new Date(2026, 11, 31, 23, 59)), true);
    assert.equal(snowSeason(new Date(2027, 0, 6, 23, 59)), true);
  });
  it('stops after 6 January and starts again on 1 December', () => {
    assert.equal(snowSeason(new Date(2027, 0, 7)), false);
    assert.equal(snowSeason(new Date(2027, 5, 15)), false);
    assert.equal(snowSeason(new Date(2027, 10, 30, 23, 59)), false);
  });
});

describe('festive line', () => {
  it('counts down to Christmas, then greets', () => {
    assert.equal(festiveLine(new Date(2026, 11, 1)), '24 days until Christmas');
    assert.equal(festiveLine(new Date(2026, 11, 23)), '2 days until Christmas');
    assert.equal(festiveLine(new Date(2026, 11, 24)), 'Christmas Eve');
    assert.equal(festiveLine(new Date(2026, 11, 25)), 'Merry Christmas');
    assert.equal(festiveLine(new Date(2026, 11, 28)), 'Happy holidays');
    assert.equal(festiveLine(new Date(2027, 0, 3)), 'Happy new year');
  });
});
