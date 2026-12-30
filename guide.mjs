// THE HOME CHEF GUIDE (/home-chef-guide).
// Every rule here was read in FSSAI's own documents, listed in `sources` below.
// Rules change. Read the sources again before launch and every few months, correct the text, then change `checked`.
// Do not change `checked` without really checking: the page shows this date to visitors.

// The day the guide was first published, for search engines. Do not change it when you update the guide.
export const published = '2026-12-23';

export const checked = { iso: '2026-12-23', text: '23 December 2026' };

export const sources = {
  regs: ['Licensing and Registration Regulations, 2011 (Version III, 2026)', 'https://www.fssai.gov.in/docs/food-law/regulations/Comp_Licensing_Registration_Version_III_04_12_2026.pdf'],
  order: ['Order on revised turnover limits, 13 March 2026', 'https://fssai.gov.in/docs/food-law/advisory/69b4054bb6cd6Order%20dated%2013thMarch2026_Revised%20Turnover%20threshold.pdf'],
  faq: ['FAQs on the 2026 amendment, 27 March 2026', 'https://fssai.gov.in/upload/advisories/2026/03/69c6a23234827order_27032026.pdf'],
  kinds: ['Kinds of business, licences and fees, updated 1 April 2026', 'https://foscos.fssai.gov.in/assets/docs/Revised_2ndApril2026KindofBusinessEligibility.pdf'],
  portal: ['FoSCoS, the FSSAI application website', 'https://foscos.fssai.gov.in/'],
};

// The pricing example. These are made-up numbers to show the method, not Mani Ruchi rates.
export const example = {
  portions: 10, profit: 20,
  costs: [['Ingredients', 600], ['Gas and electricity', 60], ['Boxes and packing', 100], ['Your time (3 hours at ₹100)', 300]],
};
