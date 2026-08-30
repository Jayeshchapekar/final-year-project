import { describe, it, expect } from 'vitest';
import { USER_ROLES, BOOKING_STATUS } from '../../utils/constants';

describe('USER_ROLES', () => {
  it('defines FARMER role', () => {
    expect(USER_ROLES.FARMER).toBe('FARMER');
  });

  it('defines EQUIPMENT_OWNER role', () => {
    expect(USER_ROLES.EQUIPMENT_OWNER).toBe('EQUIPMENT_OWNER');
  });

  it('defines SELLER role', () => {
    expect(USER_ROLES.SELLER).toBe('SELLER');
  });

  it('defines ADMIN role', () => {
    expect(USER_ROLES.ADMIN).toBe('ADMIN');
  });

  it('has exactly 4 roles', () => {
    expect(Object.keys(USER_ROLES)).toHaveLength(4);
  });
});

describe('BOOKING_STATUS', () => {
  const expectedStatuses = ['PENDING', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 'REJECTED', 'CANCELLED'];

  it.each(expectedStatuses)('defines %s status', (status) => {
    expect(BOOKING_STATUS[status]).toBe(status);
  });

  it('has exactly 6 statuses', () => {
    expect(Object.keys(BOOKING_STATUS)).toHaveLength(6);
  });

  it('all values are uppercase strings', () => {
    Object.values(BOOKING_STATUS).forEach(val => {
      expect(val).toBe(val.toUpperCase());
      expect(typeof val).toBe('string');
    });
  });
});
