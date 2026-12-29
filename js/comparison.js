'use strict';
const OFFER_FIELDS = [['ctc','Annual CTC'],['bonus','Annual bonus (within CTC)'],['pct','Basic as % of CTC'],['other','Other yearly deductions']];
const OFFER_DEFAULTS = [{ctc:1200000,bonus:100000,pct:40,other:0},{ctc:1500000,bonus:200000,pct:40,other:0}];

function buildOffers() {
  document.getElementById('offers').innerHTML = ['A','B'].map((name, i) =>
    `<div class="card"><h3>Offer ${name}</h3>${OFFER_FIELDS.map(([k, label]) =>
      `<label class="f">${label}<input type="number" min="0" data-offer="${i}" data-key="${k}" value="${OFFER_DEFAULTS[i][k]}"></label>`).join('')}</div>`).join('');
}
function renderComparison(t, regime, profTax) {
  const offers = [0, 1].map(i => {
    const v = {};
    document.querySelectorAll(`[data-offer="${i}"]`).forEach(el => v[el.dataset.key] = readNumber(el, el.dataset.key === 'pct' ? 100 : 1e9));
    const s = structure(v.ctc, v.bonus, v.pct, profTax);
    s.other = v.other;
    return { s, r: calculate(s, t, regime) };
  });
  const out = document.getElementById('compareOut');
  if (offers.some(o => o.s.short)) {
    out.innerHTML = '<p>An offer’s basic, HRA, PF and bonus add up to more than its CTC. Lower the bonus or basic %.</p>';
    return;
  }
  const [a, b] = offers.map(o => o.r);
  const diff = b.annual - a.annual;
  const verdict = Math.abs(diff) < 1 ? 'Both offers pay the same take-home.'
    : `Offer ${diff > 0 ? 'B' : 'A'} pays more: ${inr(Math.abs(diff) / 12)} a month, ${inr(Math.abs(diff))} a year.`;
  const rows = [['Monthly take-home','monthly'],['Annual take-home','annual'],['Annual gross income','gross'],['Total deductions','totalDeductions']];
  out.innerHTML = `<p class="win">${verdict}</p><div class="scroll"><table><tr><th>Per offer</th><th>A</th><th>B</th><th>B minus A</th></tr>${rows.map(([label, k]) =>
    `<tr><td>${label}</td><td>${inr(a[k])}</td><td>${inr(b[k])}</td><td>${inr(b[k] - a[k])}</td></tr>`).join('')}</table></div>`
    + barChart([['Offer A, monthly',a.monthly,'--brand'],['Offer B, monthly',b.monthly,'--gold']]);
}
