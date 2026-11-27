import type { CategoryCounts, CategoryMeta, PiiCategory } from '../types/pii';

export const CATEGORY_ORDER: PiiCategory[] = [
  'EMAIL',
  'PHONE',
  'IP',
  'PAN',
  'AADHAAR',
  'CREDIT_CARD',
];

export const CATEGORY_META: Record<PiiCategory, CategoryMeta> = {
  EMAIL: {
    id: 'EMAIL',
    label: 'Email Addresses',
    shortLabel: 'Email',
    description: 'Personal or corporate email identifiers',
    badgeClass: 'bg-cyan-500/20 text-cyan-200 border-cyan-400/50',
    highlightClass:
      'bg-cyan-500/25 text-cyan-100 ring-1 ring-cyan-400/70 border-b-2 border-cyan-300 shadow-[0_0_12px_rgba(34,211,238,0.22)]',
    barColor: 'from-cyan-400 to-sky-500',
    pseudonymPrefix: 'EMAIL',
    riskWeight: 8,
  },
  PHONE: {
    id: 'PHONE',
    label: 'Indian Phone Numbers',
    shortLabel: 'Phone',
    description: 'Indian mobile numbers (+91 / 0 / 10-digit)',
    badgeClass: 'bg-purple-500/20 text-purple-200 border-purple-400/50',
    highlightClass:
      'bg-purple-500/25 text-purple-100 ring-1 ring-purple-400/70 border-b-2 border-purple-300 shadow-[0_0_12px_rgba(192,132,252,0.22)]',
    barColor: 'from-purple-400 to-violet-500',
    pseudonymPrefix: 'PHONE',
    riskWeight: 10,
  },
  IP: {
    id: 'IP',
    label: 'IPv4 Addresses',
    shortLabel: 'IPv4',
    description: 'Network host & gateway IPv4 addresses',
    badgeClass: 'bg-indigo-500/20 text-indigo-200 border-indigo-400/50',
    highlightClass:
      'bg-indigo-500/25 text-indigo-100 ring-1 ring-indigo-400/70 border-b-2 border-indigo-300 shadow-[0_0_12px_rgba(129,140,248,0.22)]',
    barColor: 'from-indigo-400 to-blue-500',
    pseudonymPrefix: 'IP',
    riskWeight: 7,
  },
  PAN: {
    id: 'PAN',
    label: 'Indian PAN Numbers',
    shortLabel: 'PAN',
    description: 'Permanent Account Number (10-char tax ID)',
    badgeClass: 'bg-amber-500/20 text-amber-200 border-amber-400/50',
    highlightClass:
      'bg-amber-500/25 text-amber-100 ring-1 ring-amber-400/70 border-b-2 border-amber-300 shadow-[0_0_12px_rgba(251,191,36,0.22)]',
    barColor: 'from-amber-400 to-orange-500',
    pseudonymPrefix: 'PAN',
    riskWeight: 18,
  },
  AADHAAR: {
    id: 'AADHAAR',
    label: 'Aadhaar Numbers',
    shortLabel: 'Aadhaar',
    description: '12-digit UIDAI identity numbers',
    badgeClass: 'bg-rose-500/20 text-rose-200 border-rose-400/50',
    highlightClass:
      'bg-rose-500/25 text-rose-100 ring-1 ring-rose-400/70 border-b-2 border-rose-300 shadow-[0_0_12px_rgba(251,113,133,0.22)]',
    barColor: 'from-rose-400 to-pink-500',
    pseudonymPrefix: 'AADHAAR',
    riskWeight: 22,
  },
  CREDIT_CARD: {
    id: 'CREDIT_CARD',
    label: 'Credit Cards (Luhn Verified)',
    shortLabel: 'Credit Card',
    description: 'Luhn-validated payment card PANs',
    badgeClass: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/50',
    highlightClass:
      'bg-emerald-500/25 text-emerald-100 ring-1 ring-emerald-400/70 border-b-2 border-emerald-300 shadow-[0_0_12px_rgba(52,211,153,0.22)]',
    barColor: 'from-emerald-400 to-teal-500',
    pseudonymPrefix: 'CARD',
    riskWeight: 25,
  },
};

export function createEmptyCounts(): CategoryCounts {
  return {
    EMAIL: 0,
    PHONE: 0,
    IP: 0,
    PAN: 0,
    AADHAAR: 0,
    CREDIT_CARD: 0,
  };
}

export const SAMPLE_INCIDENT_TEXT = `[INCIDENT TICKET #INC-2026-8491] — Customer KYC & Billing Export
Reporter: Rohan Deshmukh (rohan.deshmukh@gmail.com)
Escalation Contact: Priya Nair <priya.nair@finsecure.in> | Primary Email: rohan.deshmukh@gmail.com

Primary Mobile: +91 98765 43210
Backup Mobile: 9876543210 | Secondary Ops: +91-91234-56789
Client Access IP: 192.168.14.220 -> Gateway: 10.24.0.15 (Duplicate: 192.168.14.220)

KYC Documents Verified:
- Primary PAN: ABCDE1234F (Applicant)
- Joint Holder PAN: PQRSX9876K | Re-check PAN: ABCDE1234F
- Aadhaar (Spaced): 4567 8912 3456
- Aadhaar (Hyphenated): 7890-1234-5678
- Aadhaar (Compact): 234567890123

Payment Instruments on File:
- Corporate Visa (Valid Luhn): 4532-1111-2222-3336
- Backup Mastercard (Valid Luhn): 5425 2334 3010 9903
- Test Tracking Ref (Invalid Luhn, MUST NOT MATCH): 4532-1111-2222-3339
- Repeat Visa: 4532111122223336`;

export const SAMPLE_CSV_TEXT = `customer_id,full_name,email,phone,pan,aadhaar,card_number,login_ip,notes
CUS-101,"Rohan Deshmukh",rohan.deshmukh@gmail.com,+91 98765 43210,ABCDE1234F,4567 8912 3456,4532-1111-2222-3336,192.168.14.220,"Primary account, Mumbai"
CUS-102,"Ananya Verma, Sr.",ananya.verma@corp.co.in,9811122233,LMNOP5678Q,7890-1234-5678,5425 2334 3010 9903,10.24.0.15,"Verified via KYC, Delhi"
CUS-103,"Rohan Deshmukh (Dup)",rohan.deshmukh@gmail.com,9876543210,ABCDE1234F,456789123456,4532111122223336,192.168.14.220,"Duplicate contact, invalid card ref 4532-1111-2222-3339 ignored"`;
