'use strict';
const $ = id => document.getElementById(id);
const SALARY = [['ctc','Annual CTC',1200000],['basic','Basic salary',480000],['hra','HRA',240000],['special','Special allowance',322400],['bonus','Bonus',100000],['employerPF','Employer PF',57600],['employeePF','Employee PF',57600],['profTax','Professional tax',2500],['manualTax','Income tax (blank = automatic)',''],['other','Other deductions',0]];
const TAX = [['rent','Rent paid per year'],['c80','80C investments (excluding PF)'],['d80','80D health insurance (eligible amount)'],['homeLoan','Home loan interest'],['nps','Extra NPS, 80CCD(1B)'],['exempt','Other exemptions, such as LTA']];
const KEY = 'salarywise';
let latest;

const field = ([id, label, value = 0]) => `<label class="f">${label}<input id="${id}" type="number" min="0" inputmode="numeric" value="${value}"></label>`;
function readNumber(el, max = 1e9) {
  const n = Number(el.value);
  const bad = el.validity.badInput || n < 0 || n > max;
  el.classList.toggle('bad', bad);
  el.setAttribute('aria-invalid', bad);
  return bad ? 0 : n;
}
function update() {
  const s = {}, t = { metro: Number($('metro').value) }, regime = $('regime').value;
  SALARY.forEach(([id]) => s[id] = readNumber($(id)));
  if ($('manualTax').value === '' && !$('manualTax').validity.badInput) s.manualTax = null;
  TAX.forEach(([id]) => t[id] = readNumber($(id)));
  const r = latest = calculate(s, t, regime);
  const gap = s.ctc - (r.gross + s.employerPF);
  $('msg').textContent = document.querySelector('.bad') ? 'Fix the highlighted fields. Use amounts from 0 upwards; invalid entries count as 0.'
    : Math.abs(gap) > 1 ? `Components plus employer PF differ from CTC by ${inr(Math.abs(gap))} (${gap > 0 ? 'below' : 'above'} CTC). Results use the components.`
    : r.annual < 0 ? 'Deductions are larger than earnings. Check your entries.' : 'Your components match your CTC.';

  $('heroNet').textContent = inr(r.monthly);
  $('heroSub').textContent = `${inr(r.annual)} a year, ${regime} regime`;
  $('stats').innerHTML = [['Monthly gross',r.monthlyGross],['Monthly take-home',r.monthly],['Annual take-home',r.annual],['Total deductions',r.totalDeductions]]
    .map(([label, v]) => `<div>${label}<b>${inr(v)}</b></div>`).join('');

  const parts = [['Take-home',Math.max(0, r.annual),'--teal'],['Income tax',r.tax,'--red'],['Employee PF',s.employeePF,'--brand'],['Employer PF',s.employerPF,'--gold'],['Professional tax and other',s.profTax + s.other,'--mute']];
  const total = parts.reduce((sum, p) => sum + p[1], 0) || 1;
  let at = 0;
  $('pie').style.background = `conic-gradient(${parts.map(p => `var(${p[2]}) ${at}% ${at += p[1] / total * 100}%`).join(',')})`;
  $('pie').setAttribute('role', 'img');
  $('pie').setAttribute('aria-label', 'Salary breakdown pie chart; values listed below');
  $('legend').innerHTML = parts.map(([l, v, c]) => `<li><i style="background:var(${c})"></i>${l}: ${inr(v)} (${(v / total * 100).toFixed(1)}%)</li>`).join('');
  $('bars').innerHTML = barChart([['Gross earnings',r.gross,'--teal'],['Total deductions',r.totalDeductions,'--red'],['Take-home',r.annual,'--brand']]);

  latest.rows = [['CTC',s.ctc],['Basic salary',s.basic],['HRA',s.hra],['Special allowance',s.special],['Bonus',s.bonus],['Gross salary',r.gross],['Employer PF',s.employerPF],['Employee PF',s.employeePF],['Professional tax',s.profTax],['Income tax',r.tax],['Other deductions',s.other],['Total deductions',r.totalDeductions],['Take-home',r.annual]];
  $('table').innerHTML = `<tr><th>Item (${regime} regime)</th><th>Monthly</th><th>Annual</th></tr>` + latest.rows.map(([l, v]) => `<tr><td>${l}</td><td>${inr(v / 12)}</td><td>${inr(v)}</td></tr>`).join('');

  const both = ['old','new'].map(g => computeTax(s, t, g));
  $('taxOut').innerHTML = `<div class="scroll"><table><tr><th>FY 2026-27</th><th>Old</th><th>New</th></tr>${[['Deductions and exemptions','deductions'],['HRA exemption','hraExempt'],['Taxable income','taxable'],['Tax with cess','tax']].map(([l, k]) => `<tr><td>${l}</td><td>${inr(both[0][k])}</td><td>${inr(both[1][k])}</td></tr>`).join('')}</table></div>
  <p class="win">${both[0].tax === both[1].tax ? 'Both regimes give the same tax.' : `The ${both[0].tax < both[1].tax ? 'old' : 'new'} regime saves ${inr(Math.abs(both[0].tax - both[1].tax))} a year.`}</p>`;
  renderComparison(t, regime, s.profTax);
}

const inputs = () => [...document.querySelectorAll('input,select')];
const getSaved = () => { try { const v = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(v) ? v : []; } catch { return []; } };
function putSaved(list) {
  try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { $('msg').textContent = 'This browser blocked saving.'; return; }
  showSaved();
}
function showSaved() {
  $('saved').innerHTML = getSaved().map((x, i) => `<li>CTC ${inr(Number(x.values[0]))}, saved ${new Date(x.at).toLocaleString('en-IN')} <button class="ghost" data-load="${i}">Load</button> <button class="ghost" data-del="${i}">Delete</button></li>`).join('');
}
const keyOf = el => el.id || el.dataset.offer + el.dataset.key;
function setTheme(mode) {
  document.documentElement.dataset.theme = mode;
  $('theme').textContent = mode === 'dark' ? 'Light mode' : 'Dark mode';
}

$('salaryFields').innerHTML = SALARY.map(field).join('');
$('taxFields').innerHTML = TAX.map(field).join('');
buildOffers();
const defaults = inputs().map(el => el.value);
let theme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
try { theme = localStorage.getItem(KEY + '-theme') || theme; } catch {}
setTheme(theme);
document.addEventListener('input', update);
$('theme').onclick = () => {
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  setTheme(next);
  try { localStorage.setItem(KEY + '-theme', next); } catch {}
};
$('fill').onclick = () => {
  const s = structure(readNumber($('ctc')), readNumber($('bonus')), 40, readNumber($('profTax')));
  ['basic','hra','special','employerPF','employeePF'].forEach(k => $(k).value = s[k]);
  update();
};
$('reset').onclick = () => { inputs().forEach((el, i) => el.value = defaults[i]); update(); };
$('save').onclick = () => {
  const els = inputs();
  putSaved([{ at: Date.now(), values: [$('ctc').value], data: Object.fromEntries(els.map(el => [keyOf(el), el.value])) }, ...getSaved()].slice(0, 5));
};
$('saved').onclick = e => {
  const { load, del } = e.target.dataset, list = getSaved();
  if (load !== undefined) { inputs().forEach(el => el.value = list[load].data[keyOf(el)] ?? el.value); update(); }
  if (del !== undefined) { list.splice(del, 1); putSaved(list); }
};
$('print').onclick = () => window.print();
$('csv').onclick = () => {
  const lines = [['Item','Monthly (INR)','Annual (INR)'], ...latest.rows.map(([l, v]) => [l, (v / 12).toFixed(2), v.toFixed(2)])];
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['\ufeff' + lines.map(r => r.join(',')).join('\n')], { type: 'text/csv;charset=utf-8' }));
  a.download = 'salarywise-breakdown.csv';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
showSaved();
update();
