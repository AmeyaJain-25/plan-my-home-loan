# PlanMyHomeLoan — Product Requirements Document

**Tagline:** _"The home loan math, done right."_
**Version:** 1.1

---

## 1. Product Overview

### What It Is

PlanMyHomeLoan is a client-side, no-login web app that helps Indians plan, calculate, and simulate a home loan with more context than a typical EMI calculator.

It is designed to help users move from:

- "I know the property price, but not the real math"
- "I know my salary, but not what I can safely borrow"
- "I want to test prepayments and see what actually changes"

to:

- a clear EMI view
- a full amortization schedule
- realistic affordability guidance
- a shareable read-only report

### The Problem It Solves

Most home loan calculators in India are too narrow. They usually:

- ask for loan amount, rate, and tenure
- return a single EMI number
- do not help users work backwards from salary
- do not model under-construction disbursement and pre-EMI clearly
- do not make prepayment trade-offs understandable

PlanMyHomeLoan is meant to solve that with a more guided, transparent, and India-specific experience.

### What Makes It Different

- Conversational onboarding instead of a cold form
- Three entry modes based on user intent
- Real-time simulation instead of a single output card
- Built for Indian usage patterns: ₹ formatting, Indian bank rates, registration-cost context, tranche-based disbursement
- No login required
- Public read-only sharing via a generated report link

### Out of Scope for the Current Version

The following are still explicitly deferred:

- Tax benefit calculations (Section 80C / 24b / pre-EMI interest deductions)
- Live bank rates via API
- CIBIL score logic or integration
- Selling-after-purchase ROI calculation
- Multi-bank side-by-side comparison
- PDF export
- Authenticated saved-plan history

---

## 2. Design System

### Theme

**Single theme only. No dark mode / light mode toggle.**

The theme is a warm off-white light theme with a premium but approachable financial-tool feel.

### Color Palette

| Token                    | Hex       | Usage                         |
| ------------------------ | --------- | ----------------------------- |
| `--color-bg`             | `#F7F5F2` | Page background               |
| `--color-surface`        | `#FFFFFF` | Cards and main surfaces       |
| `--color-surface-raised` | `#F0EDE8` | Inputs and secondary surfaces |
| `--color-border`         | `#E4E0D8` | Borders and dividers          |
| `--color-text-primary`   | `#1A1714` | Headings and primary text     |
| `--color-text-secondary` | `#6B6560` | Labels and secondary copy     |
| `--color-text-muted`     | `#A09890` | Helpers and placeholders      |
| `--color-accent`         | `#1B4332` | CTA and active state          |
| `--color-accent-light`   | `#D1FAE5` | Accent backgrounds            |
| `--color-accent-text`    | `#065F46` | Text on accent-light          |
| `--color-success`        | `#059669` | Positive affordability        |
| `--color-warning`        | `#D97706` | Stretch / caution             |
| `--color-danger`         | `#DC2626` | Hard warning                  |
| `--color-chat-bubble`    | `#FFFFFF` | User chat responses           |
| `--color-chat-app`       | `#F0EDE8` | App chat bubbles              |

### Typography

| Role                  | Font                | Weight   | Notes                                 |
| --------------------- | ------------------- | -------- | ------------------------------------- |
| Brand wordmark        | `Plus Jakarta Sans` | 700      | Used for `PlanMyHomeLoan` logo text   |
| Display / hero number | `Fraunces`          | 600      | Used for large EMI and result figures |
| Body / UI             | `DM Sans`           | 400, 500 | Main interface copy                   |
| Numbers / amounts     | `DM Mono`           | 400, 500 | Stable tabular figures                |

Load all four from Google Fonts in `index.html`.

### Spacing & Radius

- Base unit: `4px`
- Card radius: `16px`
- Input radius: `10px`
- Button radius: `10px`
- Chat bubble radius: `18px`
- Section padding: `24px` desktop, `16px` mobile

### Shadows

```css
--shadow-card: 0 1px 3px rgba(0, 0, 0, 0.06), 0 4px 16px rgba(0, 0, 0, 0.04);
--shadow-raised: 0 4px 12px rgba(0, 0, 0, 0.08), 0 1px 3px rgba(0, 0, 0, 0.06);
--shadow-input-focus: 0 0 0 3px rgba(27, 67, 50, 0.15);
```

### Motion

- Use Framer Motion for page/section transitions, modals, and chat reveal
- Motion should guide attention, not decorate the screen
- No looping decorative animations

### Input Style

Inputs should feel closer to a conversation than a bank form:

- Soft surface background by default
- White + focused ring on focus
- Label above input in secondary text
- Helper below in muted text
- ₹ integrated into the field visually
- Sliders styled in accent color

---

## 3. Onboarding — Conversational Entry

### Core Principle

Onboarding should still feel like a chat flow, not a stepper form.

Each question appears inside a chat thread. Users answer with:

- option chips
- inline amount fields
- sliders
- month/year inputs where needed

### Landing Screen

The landing page must do three things:

1. confirm the user is in the right place
2. explain the problem clearly
3. let them choose a starting mode

### Hero

Headline:

```text
The home loan math, done right.
```

Supporting copy:

```text
You've done the research. You know the rough numbers.
But the real math — what you can actually afford, what you'll
really pay in interest, whether that prepayment makes sense —
that's what nobody tells you. This does.
```

### Pain-Point Cards

Show three cards that frame real user pain:

1. Found a house, but don’t know the real cost
2. Know salary, but don’t know what is safe to borrow
3. Want to play with numbers and understand trade-offs

### Mode Selector

Three large entry cards:

| Mode            | Title                  | Meaning                         |
| --------------- | ---------------------- | ------------------------------- |
| `EMI_MODE`      | I've found a house     | Start from property value       |
| `PLANNER_MODE`  | I know my salary       | Start from income and expenses  |
| `EXPLORER_MODE` | I just want to explore | Start from a base loan scenario |

### Current Header Behavior During Setup

The current product uses a `Start over` action in the header during chat rather than a low-visibility `Change mode` link.

Behavior:

- if the user has already answered something, confirm before clearing onboarding state
- if they have not answered anything yet, reset directly to mode selection

### Direct Escape Hatch

Include `Skip to calculator →` on the landing page for users who want to enter the calculator directly.

That shortcut:

- sets a default mode
- completes onboarding immediately
- lands the user in the calculator workspace

### Trust Strip

Keep a small trust section:

- `₹0 in data collected`
- `No login required`
- `Works on any device`

---

### Onboarding Chat — `EMI_MODE`

This flow is still property-first and detailed.

1. `"What's the total price of the property?"`
   - inline ₹ input

2. `"How much are you putting in as down payment?"`
   - amount or percent input
   - derive `Loan Required` live
   - show note that registration and stamp duty are separate cash requirements, not part of the loan
   - allow skipping down payment, which defaults effectively to full-loan-on-property-value

3. `"Is the property ready to move in, or still under construction?"`
   - chips: `Ready to move in` / `Under construction`

4. If under construction:
   - `"When is possession expected?"`
   - show explanatory note about stage-wise bank disbursement
   - collect tranche schedule
   - require total tranche amount to equal loan required before continuing

5. `"Will you be living in this house, or renting it out?"`
   - chips: `Living in it` / `Renting it out`

6. If renting out:
   - `"What monthly rent do you expect to earn?"`
   - keep rental income separate from EMI math

7. `"Which bank are you considering?"`
   - bank selector or manual rate entry

8. `"How many years do you want to repay the loan?"`
   - tenure input / slider
   - note: banks usually have minimum tenure norms, but the app can simulate any tenure from 1 year upward

Result:

- open `/plan`
- default active tab: `EMI Calculator`

---

### Onboarding Chat — `PLANNER_MODE`

This flow has changed from the earlier longer version. It is now intentionally finance-first and shorter.

1. `"What's your monthly take-home salary?"`
   - monthly amount only

2. `"What are your total monthly expenses?"`
   - include rent if currently paid

3. `"Will you stop paying rent after buying this home?"`
   - if yes, ask current rent amount
   - if no, keep rent release at zero

4. `"Any monthly savings you want to protect?"`
   - optional

5. `"Which bank / interest rate should we use?"`
   - bank selector or manual rate entry

6. `"What tenure should we assume?"`
   - used to estimate affordability

Important update:

- Property-specific inputs are **not** collected in this onboarding flow anymore.
- Those now live inside `What Can I Afford?` section 3 so the flow stays simpler.

Result:

- open `/plan`
- default active tab: `What Can I Afford?`

---

### Onboarding Chat — `EXPLORER_MODE`

Minimal base-seeding flow:

1. Loan amount
2. Bank / rate
3. Tenure

Result:

- open `/plan`
- active workspace is seeded for exploration
- user can immediately move across EMI and Prepayment tabs

---

### Chat UX — Editing & Reference Patterns

These patterns remain useful requirements for the chat:

#### Inline Editing of Previous Answers

Do not add a wizard back button.

Prefer tappable previous answers that can be changed inline with minimal interruption.

Rules:

- use the same control type when editing
- preserve unaffected answers
- re-ask only what becomes invalid

#### Sticky Summary Strip

After 2+ meaningful answers, show a compact summary strip with only key numbers:

- Property
- Down Payment
- Loan Required

For planner flows, use:

- EMI comfort / EMI budget
- Budget context when relevant

This is a reference aid, not a progress bar.

---

## 4. Tab 1 — EMI Calculator

**Tab label:** `EMI Calculator`

**Purpose:** Show real monthly cost and full-loan cost, not just a single EMI number.

### Inputs

- Loan amount
- Interest rate
- Tenure
- Loan start date
- Bank selector

If under construction:

- Possession date
- Tranche schedule

### Primary Output Card

For ready-to-move:

- Monthly EMI
- Total interest payable
- Total amount payable
- "For every ₹1 lakh borrowed, you pay ₹X in interest"

For under-construction:

Phase 1 — During construction:

- Pre-EMI period
- Monthly pre-EMI range
- Total pre-EMI cost
- Plain-English explanation that pre-EMI does not reduce principal

Phase 2 — After possession:

- Monthly EMI
- EMI-phase interest
- Total amount payable

Combined:

- all-in interest cost across pre-EMI + EMI phase

### Donut Chart

Ready-to-move:

- Principal vs interest

Under-construction:

- Principal
- Pre-EMI interest
- EMI interest

### Amortization Table

Requirements:

- monthly and yearly view
- highlight halfway point
- highlight prepayment rows when applicable
- final closing balance should go to zero within rounding tolerance

For under-construction, show:

1. Pre-EMI section
2. Divider when full EMI begins
3. Standard EMI section

### Property Details Panel

Collapsed / expandable panel that shows:

- property value
- down payment
- loan required
- self-occupied vs rented-out
- expected rental income if entered
- construction status
- possession date
- tranche schedule

### Prepayment Teaser

At the bottom of the EMI tab, include live prompt lines that answer:

- What if I put in extra money every year?
- What if I make one extra EMI every year?
- What if I add a smaller extra monthly contribution?

CTA:

`Simulate prepayments →`

Behavior:

- move to `Prepayment Simulator`
- carry existing loan values automatically

---

## 5. Tab 2 — Prepayment Simulator

**Tab label:** `Prepayment Simulator`

**Purpose:** Help users see exactly how much they save by paying extra.

### Base Inputs

This tab reads the main loan from shared state. The user should not need to re-enter the core loan.

### Prepayment Events

The current implementation supports a compact row-based schedule.

Each event supports:

- Year / start year
- Amount
- Frequency:
  - `Once`
  - `Every year`

There is also a global mode across events:

- `Finish earlier` (`reduce_tenure`)
- `Lower EMI` (`reduce_emi`)

### Comparison Card

Show a side-by-side comparison:

| Metric         | Without prepayment | With prepayments |
| -------------- | ------------------ | ---------------- |
| Monthly EMI    | ₹X                 | ₹Y               |
| Total interest | ₹A                 | ₹B               |
| Loan closes in | baseline           | updated          |
| Tenure         | baseline           | updated          |

Savings callout:

`You save ₹X in interest and close the loan N months early.`

### Balance Chart

Line chart with:

- without prepayment
- with prepayments

### Amortization Table

Same base structure as EMI tab, but with prepayment rows clearly highlighted.

### Empty State

If loan inputs are missing, show a clear message telling the user to set loan amount, rate, and tenure in the EMI tab first.

---

## 6. Tab 3 — What Can I Afford?

**Tab label:** `What Can I Afford?`

**Purpose:** Start from income and expenses, then progressively move into borrowing range and property fit.

### Important Change From Older Spec

This tab is no longer a single dense calculator block.

It is now intentionally split into **three progressive sections**:

1. `Your Finances`
2. `How Much Can You Borrow?`
3. `Check a Specific Property`

That structure should remain.

---

### 6.1 Section 1 — Your Finances

Inputs:

- Net monthly income
- Monthly expenses
- Savings to protect
- Rent that becomes available after moving in, if applicable
- Annual lump sum / yearly extra payment
- Interest rate
- Tenure

Derived output:

`Your EMI Budget: ₹X/month`

Rules:

- Only add back rent if the user explicitly said rent stops after buying
- Optional fields should not block useful output
- This section should start giving the user signal early

---

### 6.2 Section 2 — How Much Can You Borrow?

This section answers:

- what feels comfortable based on finances
- what a bank may broadly approve
- what loan scenarios look like across tenures

Show:

- max affordable loan
- bank-approval-style number
- scenario cards

Scenario cards should:

- present plausible loan levels
- be easy to tap
- push the user toward section 3 for property testing

When a card is clicked:

- prefill the selected loan amount
- scroll toward section 3

---

### 6.3 Section 3 — Check a Specific Property

Inputs:

- Property value
- Down payment

Rules:

- Down payment should not assume 20% by default
- If blank, treat as zero
- Show registration/stamp duty as context, not a large distracting callout block

Outputs:

- EMI for the selected scenario
- Total interest
- Payoff effect of annual prepayment
- Recommendation card

### Recommendation Card

This should synthesize a realistic suggestion, not just show the maximum possible loan.

Selection logic:

1. Prefer options with breathing room
2. Prefer lower tenure when still comfortable
3. Use annual prepayment when present
4. If a property does not fit, explain what would need to change

---

## 7. Property Metadata

The following may be captured and shown contextually:

- self-occupied vs rented out
- expected monthly rental income
- property status
- possession date
- tranche schedule

Rental income is shown for planning context and reporting, but should not be silently mixed into EMI math unless explicitly intended in a future version.

---

## 7a. Under-Construction Data

Under-construction data is part of the live product math and not just passive metadata.

It drives:

- pre-EMI period
- cumulative disbursement
- pre-EMI total
- all-in interest
- pre-EMI rows in amortization

Captured data:

- under construction vs ready
- possession month/year
- tranche schedule

Rules:

- tranche totals must equal loan required
- pre-EMI is interest-only on disbursed amount

---

## 8. Global UX Rules

### Numbers & Currency

- Always use Indian number formatting
- ₹ always prefixes the number
- Amounts should use tabular figures
- Round display values to nearest rupee unless a more precise internal loop is needed

### Real-Time Updates

- Outputs update instantly as inputs change
- No Calculate button for normal financial updates

### Routing

The app now has **three** routes, not two:

| Route         | Description                    |
| ------------- | ------------------------------ |
| `/`           | Home + onboarding              |
| `/plan`       | Main calculator workspace      |
| `/report/:id` | Public read-only shared report |

### Navigation Behavior

On `/plan`:

- Clicking the **logo** opens a confirmation and then clears everything + returns home
- Clicking **Start Over** clears current calculator data but keeps the user on the same tab
- Clicking **Share plan** opens the share modal

This distinction is important and should remain.

### Sharing

Sharing is now part of the product.

Requirements:

- generate a public read-only URL
- no login required to open the report
- warn the user to save the link because it is not shown again later in-app

### Disclaimer

Persistent footer disclaimer:

_PlanMyHomeLoan is a planning tool. Numbers are indicative. Consult your bank or a financial advisor before making decisions._

### Responsive

- Mobile-first
- Works at 375px width
- Tables may scroll horizontally on mobile
- Tabs remain usable horizontally

---

## 9. Tech Stack

### Framework & Build

- React + Vite
- TypeScript
- React Router

### Styling

- Tailwind CSS
- CSS variables in `index.css`

### State Management

Use a single React Context + `useReducer` global store.

Rules:

- One shared state object across tabs
- Derived values are computed, not stored
- All core financial math lives in `src/lib/calculations.ts`

### Charts

- Recharts for donut and line charts

### Animations

- Framer Motion

### Data / Sharing

- Firebase Firestore for report storage
- Firebase Hosting for deployment

### Environment Variables

Use:

- `VITE_FIREBASE_API_KEY`
- `VITE_FIREBASE_AUTH_DOMAIN`
- `VITE_FIREBASE_PROJECT_ID`
- `VITE_FIREBASE_STORAGE_BUCKET`
- `VITE_FIREBASE_MESSAGING_SENDER_ID`
- `VITE_FIREBASE_APP_ID`

---

## 10. Calculation Accuracy Requirements

- EMI result should stay within normal calculator tolerance
- Amortization final balance should close to zero
- Prepayment simulation must be month-by-month, not approximate
- Under-construction pre-EMI must reflect cumulative disbursed amount over time

### Core Formulas

#### Standard EMI

```text
r = annualRate / 12 / 100
EMI = principal × r × (1 + r)^n / ((1 + r)^n − 1)
where n = tenureMonths
```

#### Pre-EMI Interest

```text
For each pre-EMI month:
preEMI = disbursedSoFar × monthlyRate
```

#### Loan Required

```text
Loan Required = Property Value − Down Payment
```

Rules:

- if down payment is blank, treat it as zero
- if a direct loan amount exists, it can override derived loan required for exploration flows

#### Prepayment Logic

Support both:

- reduce tenure, keep EMI roughly same
- reduce EMI, keep tenure

Support both:

- one-time events
- recurring yearly events

---

## 11. File & Folder Structure

Recommended high-level structure:

```text
src/
  lib/
    calculations.ts
    formatters.ts
    bankRates.ts
    firebase.ts
    reportService.ts
  context/
    AppContext.tsx
  pages/
    Home.tsx
    Plan.tsx
    Report.tsx
  components/
    onboarding/
    tabs/
    shared/
  App.tsx
  index.css
```

Key route files:

- `Home.tsx`
- `Plan.tsx`
- `Report.tsx`

Key logic files:

- `AppContext.tsx`
- `calculations.ts`
- `reportService.ts`

---

## 12. Future Scope

The following are good future candidates:

1. Tax-saving calculator
2. Live bank-rate integration
3. CIBIL-sensitive rate modeling
4. Side-by-side multi-bank comparison
5. PDF export
6. ROI / resale planning
7. Persistent saved-plan history for logged-in users

---

## 13. Report / Share Requirements

This is now part of the shipped product and should be captured explicitly.

### Share Modal

Requirements:

- open from the `/plan` header
- create a unique public URL
- auto-copy when possible
- allow manual copy
- allow opening in a new tab
- show a warning that the user should save the link

### Public Report Route

Route:

`/report/:id`

Report should show:

- key inputs
- main result card
- donut chart
- amortization schedule
- prepayment impact when relevant
- EMI budget breakdown when shared from affordability mode

### Serialization Rule

Report data should be tab-aware:

- EMI reports: core loan + property data
- Prepayment reports: explicit prepayment events
- Affordability reports: income-side data + annual lump sum

Critical rule:

- Explicit prepayment events must take precedence over annual lump sum style events in reports
- Do not double-count both

---

## 14. Edge Cases — Handle Explicitly

| Scenario                                    | Expected Behavior                                   |
| ------------------------------------------- | --------------------------------------------------- |
| Prepayment > outstanding principal          | Show validation / prevent invalid schedule          |
| Interest rate = 0%                          | EMI becomes principal divided by months             |
| Tenure < 1 year                             | Disallow                                            |
| Down payment > property value               | Show validation                                     |
| Income insufficient for positive EMI budget | Show warning, not broken result                     |
| Loan amount = 0                             | Show empty state                                    |
| Tranche total ≠ loan required               | Block continuation in under-construction onboarding |
| Share link invalid / missing                | Show "Report not found" state                       |

---

_End of PRD — detailed version updated to match the current product_
