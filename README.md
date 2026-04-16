# Lead-Free Van Audit

Internal tool for Zip Water field technicians to audit van stock against the lead-free transition master list. Guides drivers through identifying which parts need checking, removal, or re-labelling.

## Local Development

```bash
npm install
npm run prebuild   # generate master list from xlsx (requires data/*.xlsx)
npm run dev        # start dev server
npm test           # run tests
npm run build      # production build
```

## Stack

React 18, Vite, TypeScript, Tailwind CSS, Zustand, Vitest. Deployed as a static PWA on Vercel.
