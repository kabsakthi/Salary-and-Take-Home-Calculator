'use strict';
// FY 2026-27 rules, resident individual below 60
const SLABS = {
  new: [[400000,0],[800000,.05],[1200000,.10],[1600000,.15],[2000000,.20],[2400000,.25],[Infinity,.30]],
  old: [[250000,0],[500000,.05],[1000000,.20],[Infinity,.30]]
};
function slabTax(income, regime) {
  let tax = 0, low = 0;
  for (const [high, rate] of SLABS[regime]) {
    if (income > low) tax += (Math.min(income, high) - low) * rate;
    low = high;
  }
  return tax;
}
function afterRebate(income, regime) {
  const tax = slabTax(income, regime);
  if (regime === 'old') return income <= 500000 ? Math.max(0, tax - 12500) : tax;
  return income <= 1200000 ? 0 : Math.min(tax, income - 1200000);
}
function incomeTax(income, regime) {
  const base = afterRebate(income, regime);
  const bands = [[50000000, regime === 'old' ? .37 : .25], [20000000,.25], [10000000,.15], [5000000,.10]];
  let total = base;
  const i = bands.findIndex(b => income > b[0]);
  if (i >= 0) {
    const [limit, rate] = bands[i];
    const lowerRate = bands[i + 1] ? bands[i + 1][1] : 0;
    const cap = afterRebate(limit, regime) * (1 + lowerRate) + income - limit;
    total = Math.min(base * (1 + rate), cap);
  }
  return Math.round(total * 1.04);
}
function computeTax(s, t, regime) {
  const gross = s.basic + s.hra + s.special + s.bonus;
  let deductions = 75000, hraExempt = 0;
  if (regime === 'old') {
    hraExempt = Math.max(0, Math.min(s.hra, t.rent - .1 * s.basic, t.metro * s.basic));
    deductions = 50000 + hraExempt + Math.min(150000, s.employeePF + t.c80) + t.d80
      + Math.min(200000, t.homeLoan) + Math.min(50000, t.nps) + t.exempt + s.profTax;
  }
  const taxable = Math.max(0, gross - deductions);
  return { taxable, hraExempt, deductions: Math.min(deductions, gross), tax: incomeTax(taxable, regime) };
}
