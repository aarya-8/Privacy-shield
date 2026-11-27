# PRIVACYSHIELD

A 100% client-side PII detection and data sanitization web application built with React, TypeScript, Vite, Tailwind CSS, and Lucide React.

## Security & Architecture
- **Zero-Egress Execution:** All scanning, Luhn validation, redaction, CSV parsing, and file exports execute strictly in browser memory.
- **No Backend or External AI APIs:** No sensitive payload data is ever transmitted over the network or persisted to browser storage.

## Capabilities
- **6 PII Detectors:** Email addresses, Indian phone numbers, IPv4 addresses, Indian PAN numbers, Aadhaar formats, and Luhn-validated credit card numbers.
- **3 Redaction Modes:** Full Mask (`[REDACTED]`), Partial Mask, and Deterministic Pseudonymization (`EMAIL_01`, `PHONE_01`, `PAN_01`, etc.).
- **TXT & CSV Support:** Preserves CSV headers, rows, quoted commas, and escaped quotes; exports sanitized `.txt` and `.csv` files via browser `File` / `Blob` APIs.
- **Zero-PII Audit Log:** Tracks scan completions, counts, policy switches, imports, and exports without recording raw PII values.

## Local Development

```bash
npm install
npm test
npm run dev
```

## Production Build & GitHub Pages
This repository includes `.github/workflows/deploy.yml` to test, build, and deploy the static bundle directly to GitHub Pages when pushed to `main` (set **Settings → Pages → Source** to **GitHub Actions**).
