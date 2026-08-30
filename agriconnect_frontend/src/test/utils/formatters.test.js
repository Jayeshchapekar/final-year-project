import { describe, it, expect } from 'vitest';
import { formatCurrency, formatDate } from '../../utils/formatters';

describe('formatCurrency', () => {
  it('formats a positive integer as INR currency', () => {
    const result = formatCurrency(1500);
    expect(result).toContain('1,500');
    expect(result).toContain('₹');
  });

  it('formats zero correctly', () => {
    const result = formatCurrency(0);
    expect(result).toContain('0');
  });

  it('returns ₹0 for null', () => {
    expect(formatCurrency(null)).toBe('₹0');
  });

  it('returns ₹0 for undefined', () => {
    expect(formatCurrency(undefined)).toBe('₹0');
  });

  it('formats large amounts with proper separators', () => {
    const result = formatCurrency(100000);
    expect(result).toMatch(/1,00,000|100,000/); // en-IN uses lakh format
  });

  it('rounds fractional amounts with no decimals', () => {
    const result = formatCurrency(1234.99);
    expect(result).not.toContain('.');
  });
});

describe('formatDate', () => {
  it('returns N/A for null', () => {
    expect(formatDate(null)).toBe('N/A');
  });

  it('returns N/A for undefined', () => {
    expect(formatDate(undefined)).toBe('N/A');
  });

  it('returns N/A for empty string', () => {
    expect(formatDate('')).toBe('N/A');
  });

  it('formats a valid ISO date string', () => {
    const result = formatDate('2025-06-15T10:00:00Z');
    expect(result).toMatch(/Jun|June/);
    expect(result).toMatch(/2025/);
  });

  it('includes time in formatted output', () => {
    const result = formatDate('2025-01-01T09:30:00Z');
    // Should contain some time indicator (AM/PM or HH:MM)
    expect(result).toMatch(/\d{1,2}:\d{2}/);
  });
});
