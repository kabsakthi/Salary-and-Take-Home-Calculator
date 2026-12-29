# Salary-and-Take-Home-Calculator

Salary and Take-Home Calculator is a web-based application designed to help employees, freshers, and job seekers understand their actual monthly and annual salary after deductions. It calculates take-home salary based on annual CTC, basic salary, HRA, bonuses, provident fund (PF), professional tax, income tax, and other deductions.

The app is called **SalaryWise**. It is a single page built with plain HTML, CSS and JavaScript — no build step, no framework, no backend, no database. Open `index.html` in a browser and it runs.

---

## Problem Statement

A CTC (Cost to Company) number tells you almost nothing about the money that actually reaches your bank account. The same ₹12 LPA offer can pay out very differently depending on how the salary is structured, which tax regime you pick, and how much of the CTC is employer PF, bonus or reimbursements rather than cash in hand.

Concretely, the problems this project set out to solve were:

1. **CTC is not take-home.** People compare offers on CTC, but CTC includes the employer's provident fund contribution and other non-cash components. The real question — "what will I get every month?" — has no obvious answer.
2. **Two tax regimes, opposite outcomes.** Since the new regime became the default, the "old vs new" decision changes the tax you pay, and the winner depends on your deductions (80C, 80D, home loan interest, NPS, HRA). Most people guess.
3. **HRA and house rent are confusing.** The HRA exemption is not simply "the HRA you get" — it is the least of three different amounts. Getting it wrong misstates both taxable income and take-home.
4. **Deductions are opaque.** PF, professional tax, income tax, cess and surcharge all stack up, and payslips rarely explain how the final number was reached.
5. **Offer comparison is manual.** Choosing between two offers usually means opening a calculator, doing it twice, and hoping the assumptions were the same.
6. **Existing tools ask too much.** Many online calculators require a login, are buried in ads, send your salary data to a server, or break when offline.

The goal was a calculator that is honest about its assumptions, shows its working, keeps all data in the browser, and works without a network connection.

---

## Solution

SalaryWise turns a CTC (or a full component-wise salary) into a clear monthly and annual take-home figure, and explains every rupee in between.

**Core features**

- **Salary calculator** — enter annual CTC, basic, HRA, special allowance, bonus, employer/employee PF, professional tax, income tax (automatic or manual) and other deductions. A **"Fill components from CTC"** button derives a sensible structure (basic = 40% of CTC, HRA = 50% of basic, PF = 12% of basic) so you can start from just a CTC number.
- **Tax calculator** — computes tax for both **old and new regimes** for FY 2026-27 (resident individual below 60), including the standard deduction, 80C, 80D, home loan interest, NPS 80CCD(1B), other exemptions and the HRA exemption, then tells you which regime saves you more and by how much.
- **Compare offers** — two offers side by side, each with its own CTC, bonus, basic percentage and other deductions, compared on monthly and annual take-home with a plain-language verdict of which pays more.
- **Salary breakdown** — headline stats, a **pie chart of where your CTC goes**, an earnings-vs-deductions bar chart, and a full monthly/annual table.
- **Export and print** — a formatted, Excel-friendly **CSV export** and a print-friendly breakdown.
- **Convenience** — **dark mode**, and up to five **saved calculations** stored in `localStorage` so nothing leaves your device.

**Assumptions (shown in the app, not hidden)**

- New regime: nil to ₹4L, then 5%, 10%, 15%, 20%, 25% in ₹4L steps, 30% above ₹24L. Standard deduction ₹75,000. Rebate makes tax nil up to ₹12L taxable, with marginal relief just above.
- Old regime: nil to ₹2.5L, 5% to ₹5L, 20% to ₹10L, then 30%. Standard deduction ₹50,000. Rebate up to ₹12,500 if taxable income is ₹5L or less.
- 4% cess and surcharge above ₹50L (with marginal relief) are included.
- Employee PF counts within the ₹1.5L 80C limit; professional tax is deductible in the old regime only.
- Bonus is assumed fully paid and spread over 12 months. Gratuity, NPS, perquisites, other income and tax on large employer PF contributions are ignored.

Results are **estimates only, not tax advice**.

---

## How I came to this solution

**1. Start from the real question, not the input field.**
The obvious design is "enter CTC, get a number". But that hides the interesting part. So the app works backward from the *structure* of a salary — basic, HRA, special allowance, bonus, PF — and computes tax on top. The CTC field is a convenience that fills the structure, not the thing being calculated.

**2. Treat tax as a separate, testable layer.**
Tax logic is the part most likely to be wrong and most likely to change every Budget. So it lives in its own file (`js/tax.js`) with a pure function that takes income and a regime and returns tax. The rest of the app never re-implements a slab; it just calls it. This is why the salary calculator, the tax calculator and the offer comparison all agree with each other.

**3. Make both regimes first-class.**
Rather than force a choice up front, the tax section computes **both** old and new regimes on every input and shows a side-by-side table with a "the X regime saves you ₹Y a year" verdict. That single comparison removes most of the confusion in the problem statement.

**4. Show the working.**
A take-home number alone is not trustworthy. The breakdown section lists every line item (CTC → basic → HRA → gross → PF → tax → take-home) with monthly and annual figures, plus a pie chart and bar chart so the proportions are visible at a glance.

**5. Keep it dependency-free and private.**
No framework, no bundler, no CDN for the logic (only a Google font). The four scripts are plain files loaded in order — `tax.js`, then `calculator.js`, then `comparison.js`, then the `app.js` that wires up the DOM. The consequence is that everything runs offline and no salary data ever leaves the browser.

**6. Be honest where the model is limited.**
The About section spells out every assumption and caveat instead of pretending the number is exact. When your typed components don't add up to your CTC, the app says so rather than silently guessing.

---

## Problems I faced

- **Reproducing India's marginal relief correctly.** The simple slab maths is easy; the edge cases are not. In the new regime tax is nil up to ₹12L of taxable income (via the rebate), but just above ₹12L you must not suddenly pay tax on the whole amount — the relief caps the tax at the excess over ₹12L. My first attempt skipped this and produced a cliff where ₹12,00,001 cost far more tax than ₹12,00,000. I ended up rewriting the tax function so the rebate and the surcharge each have their own marginal-relief cap, including different surcharge rates for old and new regimes above ₹50L.

- **The three-way HRA rule.** HRA exemption is the *least* of (a) the HRA actually received, (b) rent paid minus 10% of basic, and (c) a city-based percentage of basic (50% metro / 40% non-metro). Forgetting that it is a minimum, or mixing up the metro list, throws off the entire old-regime calculation. Encoding it as a single `Math.min` over three independent values made it much easier to reason about.

- **CTC never equals gross, and that confuses everyone.** Employer PF sits inside CTC but is not part of gross salary, so "components + employer PF" must reconcile back to CTC. I added a live check that warns when they differ, and a guard in the offer comparison for the case where basic + HRA + PF + bonus exceed the CTC entirely (I show a clear message instead of a negative-allowance result).

- **Charts without a charting library.** The rule was no dependencies, so there is no Chart.js. I drew the pie chart as a CSS `conic-gradient` built from the component percentages, and the bar charts as plain `div`s scaled to the largest value. It keeps the app tiny, but it meant computing cumulative percentages by hand and being careful when a value is zero.

- **A CSV that actually opens in Excel.** Exporting amounts with thousands separators and a rupee symbol produced files that Excel split across columns. The fix was to export raw numbers per field and prepend a UTF-8 BOM so the encoding was recognised.

- **Persisting state when the browser says no.** `localStorage` throws in some private-browsing and sandboxed contexts. Every read and write is wrapped so the app degrades gracefully — saving is simply disabled with a message instead of the whole page breaking.

- **Validation without annoying the user.** Number inputs can hold blank or partial values mid-typing. I treat invalid or out-of-range entries as 0, flag the field visually and with `aria-invalid`, and only switch the status message to "fix the highlighted fields" when something is actually wrong.

- **Manual override vs automatic tax.** Some users already know their tax and want to type it in. Supporting both meant distinguishing an empty field (use the computed value) from an entered `0` (a real choice) — a small but fiddly bit of state handling.

- **Accessibility for visual output.** Charts and colour-coded output are meaningless to a screen reader, so the pie chart carries a `role="img"` and an `aria-label` pointing to the legend that lists the same numbers in text.

---

## Run

Open `index.html` in a browser. There is nothing to install.

## Deploy on GitHub Pages

1. Upload the contents of this folder so `index.html` is at the repository root.
2. Go to **Settings → Pages**, choose **Deploy from a branch**, `main`, `/ (root)`, and save.
3. Open the URL GitHub shows.

## Project structure

```
index.html        Markup and content
css/style.css     Styling, light/dark theme, charts layout
js/tax.js         Slab tax, rebate, surcharge, cess, HRA exemption
js/calculator.js  Salary structuring and take-home maths
js/comparison.js  Two-offer comparison
js/app.js         DOM wiring, validation, charts, exports, storage
assets/favicon.svg
```

## Updating tax rules

Edit `js/tax.js` and the assumptions in `index.html` after each Budget. Results are estimates, not tax advice.
