import type { BankRate } from '../types';

export const BANK_RATES: BankRate[] = [
  { name: 'SBI', rate: 8.5 },
  { name: 'HDFC Bank', rate: 8.75 },
  { name: 'ICICI Bank', rate: 8.75 },
  { name: 'Kotak Mahindra Bank', rate: 8.75 },
  { name: 'Axis Bank', rate: 8.75 },
  { name: 'Bank of Baroda', rate: 8.4 },
  { name: 'LIC Housing Finance', rate: 8.5 },
  { name: 'PNB Housing Finance', rate: 8.6 },
  { name: 'Other / Enter manually', rate: null },
];

export const BANK_DISCLAIMER =
  'Rates shown are approximate. Your actual rate depends on your CIBIL score, income, and the bank\'s current offers. Always confirm before applying.';
