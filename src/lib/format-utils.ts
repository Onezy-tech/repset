/**
 * Format numbers consistently on both server and client to prevent hydration errors
 */

import { formatDateIST, formatDateTimeIST, formatTimeIST } from './timezone-utils';

export function formatNumber(num: number): string {
  // Use basic number formatting that works consistently across server/client
  if (num >= 1000000) {
    return (num / 1000000).toFixed(1) + 'M';
  }
  if (num >= 1000) {
    return (num / 1000).toFixed(1) + 'K';
  }
  return num.toString();
}

export function formatCurrency(amount: number, currency: string = 'INR'): string {
  // Use basic formatting to avoid locale differences between server/client
  const symbol = getCurrencySymbol(currency);

  if (amount >= 1000000) {
    return `${symbol}${(amount / 1000000).toFixed(1)}M`;
  }
  if (amount >= 1000) {
    return `${symbol}${(amount / 1000).toFixed(1)}K`;
  }
  return `${symbol}${amount.toLocaleString()}`;
}

export function formatPercentage(value: number): string {
  return `${value}%`;
}

/**
 * Format date in IST timezone
 */
export function formatDate(date: Date | string): string {
  return formatDateIST(date, {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
}

/**
 * Format date and time in IST timezone
 */
export function formatDateTime(date: Date | string): string {
  return formatDateTimeIST(date);
}

/**
 * Format time only in IST timezone
 */
export function formatTime(date: Date | string): string {
  return formatTimeIST(date);
}

function getCurrencySymbol(currency: string): string {
  const symbols: Record<string, string> = {
    'USD': '$',
    'EUR': '€',
    'GBP': '£',
    'JPY': '¥',
    'CAD': 'C$',
    'AUD': 'A$',
    'INR': '₹'
  };
  return symbols[currency] || '$';
}