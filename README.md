# PlanMyHomeLoan

The home loan math, done right.

PlanMyHomeLoan is a React app for Indian home loan planning. It was built because most loan calculators stop at a single EMI number, while actual decisions need more context: what you can safely afford, what under-construction disbursements do to cash flow, and how much prepayments really save.

This is a fully **VIBE CODED** project, built end-to-end through iterative prompting, product thinking, and UI/calculation refinement.

Try it here: [https://plan-my-home-loan.web.app/](https://plan-my-home-loan.web.app/)

## Why We Built It

Typical calculators are too narrow:

- they ask for loan amount, rate, and tenure, then stop
- they do not help users work backwards from salary and expenses
- they usually ignore Indian home-buying realities like down payment, registration cash, tranche-based disbursement, and pre-EMI interest
- they make prepayment planning feel like a spreadsheet exercise

This project tries to turn that into a clearer product experience:

- start with a guided conversational entry point
- keep the calculations transparent
- show both comfort and bank-approval style numbers
- make the trade-offs visible before someone talks to a lender

## What’s Inside

The app has three main planning workflows:

1. `EMI Calculator`
   For users who already know the property price and want the real monthly and lifetime cost.

2. `Prepayment Simulator`
   For testing extra payments, yearly recurring prepayments, and the difference between reducing tenure vs reducing EMI.

3. `What Can I Afford?`
   For starting from monthly income and expenses, deriving an EMI budget, estimating borrowing capacity, and checking whether a specific property fits.

It also includes a `Share plan` flow that creates a public read-only report link with Firebase Firestore.

## Core Product Features

- conversational onboarding from the landing page
- three entry modes based on user intent
- Indian rupee formatting and Indian bank rate defaults
- ready-to-move and under-construction property flows
- tranche-based pre-EMI modeling for under-construction loans
- monthly and yearly amortization tables
- prepayment schedule builder with one-time and yearly events
- affordability explorer with scenario cards and recommendation logic
- read-only shareable reports at `/report/:id`
- no login required

## Routes

| Route         | Description                                                                 |
| ------------- | --------------------------------------------------------------------------- |
| `/`           | Landing page, pain-point framing, mode selection, conversational onboarding |
| `/plan`       | Main calculator workspace with the three tabs                               |
| `/report/:id` | Public read-only shared report                                              |

## Tech Stack

- React 19
- Vite
- TypeScript
- Tailwind CSS v4
- React Router
- Framer Motion
- Recharts
- Firebase Firestore for report sharing

Calculations are client-side. Firebase is only used to persist shareable report snapshots.

## Run Locally

```bash
npm install
npm run dev
```

Then open `http://localhost:5173`.

## Environment Variables

Report sharing needs Firebase config. Copy `.env.example` to `.env` and fill in:

```bash
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
```

If you do not configure Firebase, the calculators still work locally, but share-link generation will fail.

## Build And Preview

```bash
npm run build
npm run preview
```

## Deploy

Firebase Hosting is configured for SPA rewrites.

```bash
npm run deploy
```

This runs the production build and deploys hosting via Firebase CLI.

## Notes

- This is a planning tool, not lending advice.
- Numbers are indicative and should be confirmed with a bank or advisor.
- The app is optimized for Indian home loan scenarios, not generic global mortgage flows.
