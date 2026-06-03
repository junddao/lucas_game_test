export const MAX_COUNT_SLOTS = 10;

export function countSlots(count, label, max = MAX_COUNT_SLOTS) {
  const safeCount = Math.max(0, Math.min(Number(count) || 0, max));

  return Array.from({ length: max }, (_, index) => ({
    filled: index < safeCount,
    label: index < safeCount ? label : '',
  }));
}
