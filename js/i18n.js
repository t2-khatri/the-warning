/* i18n.js: picks English or Nepali text for the dashboard, from the page's lang attribute.
   TR('English', 'नेपाली') returns the one that matches. Numbers stay in 0-9 digits in both,
   so chart values read the same; dates use Nepali month and weekday names on the Nepali page. */
const LANG_NE = document.documentElement.lang === 'ne';
const TR = (en, ne) => (LANG_NE ? ne : en);
const LOCALE = LANG_NE ? 'ne-NP-u-nu-latn' : 'en-GB';

// Dates are formatted by hand on the Nepali page, because some browsers ship without Nepali
// date data and would fall back to English month names.
const NE_MONTHS = ['जनवरी', 'फेब्रुअरी', 'मार्च', 'अप्रिल', 'मे', 'जुन', 'जुलाई', 'अगस्ट', 'सेप्टेम्बर', 'अक्टोबर', 'नोभेम्बर', 'डिसेम्बर'];
const NE_DAYS = ['आइत', 'सोम', 'मङ्गल', 'बुध', 'बिही', 'शुक्र', 'शनि'];
/* localDate(dateObject, Intl options) — same options as toLocaleDateString. timeZone 'UTC' is
   assumed for the Nepali version, which is how every caller on this page builds its dates. */
function localDate(d, opts = {}) {
  if (!LANG_NE) return d.toLocaleDateString('en-GB', opts);
  const parts = [];
  if (opts.weekday) parts.push(NE_DAYS[d.getUTCDay()] + ',');
  if (opts.day) parts.push(String(d.getUTCDate()));
  if (opts.month) parts.push(NE_MONTHS[d.getUTCMonth()]);
  if (opts.year) parts.push(String(d.getUTCFullYear()));
  return parts.join(' ').replace(/,$/, '');
}
