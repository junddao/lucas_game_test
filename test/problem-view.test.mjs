import { test } from 'node:test';
import assert from 'node:assert/strict';
import { countSlots } from '../problemView.js';

test('countSlots: fixed slots keep visual groups aligned', () => {
  const slots = countSlots(3, '💎');

  assert.equal(slots.length, 10);
  assert.equal(slots.filter((slot) => slot.filled).length, 3);
  assert.equal(slots[0].label, '💎');
  assert.equal(slots[2].label, '💎');
  assert.equal(slots[3].label, '');
});

test('countSlots: clamps to the 0-10 answer range', () => {
  assert.equal(countSlots(-1, '💎').filter((slot) => slot.filled).length, 0);
  assert.equal(countSlots(99, '💎').filter((slot) => slot.filled).length, 10);
});
