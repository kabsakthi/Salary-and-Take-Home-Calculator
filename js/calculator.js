'use strict';
const inr = n => new Intl.NumberFormat('en-IN', { style:'currency', currency:'INR', maximumFractionDigits:0 }).format(n);

function structure(ctc, bonus, basicPct, profTax) {
  const basic = Math.round(ctc * basicPct / 100);
  const hra = Math.round(basic * .5), pf = Math.round(basic * .12);
  const special = ctc - basic - hra - pf - bonus;
  return { ctc, basic, hra, special: Math.max(0, special), bonus, employerPF: pf, employeePF: pf,
           profTax, other: 0, manualTax: null, short: special < 0 };
}
function calculate(s, t, regime) {
  const info = computeTax(s, t, regime);
  const gross = s.basic + s.hra + s.special + s.bonus;
  const tax = s.manualTax === null ? info.tax : s.manualTax;
  const deductions = s.employeePF + s.profTax + tax + s.other;
  const annual = gross - deductions;
  return { ...info, gross, tax, totalDeductions: deductions, annual, monthly: annual / 12, monthlyGross: gross / 12 };
}
const barChart = rows => {
  const max = Math.max(1, ...rows.map(r => Math.abs(r[1])));
  return rows.map(([label, value, color]) =>
    `<div class="bar"><span>${label}<b>${inr(value)}</b></span><em style="width:${Math.max(0, value) / max * 100}%;background:var(${color})"></em></div>`).join('');
};
