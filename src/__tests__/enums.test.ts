import { describe, expect, it } from 'vitest';
import { enumLabel, SERMON_CATEGORY_LABELS, COUNSELLING_STATUS_LABELS } from '../enums';

describe('enum labels (API-008)', () => {
  it('maps API enum names to readable labels', () => {
    expect(enumLabel('PowerService', SERMON_CATEGORY_LABELS)).toBe('Power Service');
    expect(enumLabel('InProgress', COUNSELLING_STATUS_LABELS)).toBe('In Progress');
  });

  it('falls back to splitting PascalCase for names it does not know', () => {
    expect(enumLabel('JoinRequest')).toBe('Join Request');
    expect(enumLabel('New')).toBe('New');
  });
});
