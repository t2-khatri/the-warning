/* alerts.js: the "Get an alert for your area" form.
   It sends the details to the separate alert service (folder alert-service). No passwords or
   API keys are here: the service holds those. Until the service is online and approved,
   ALERT_API stays empty and the form says sign-ups are not switched on yet. */
const ALERT_API = ''; // e.g. 'https://two-rivers-alerts.onrender.com' once deployed

(function () {
  const form = document.getElementById('signup');
  if (!form) return;
  const msg = document.getElementById('signup-msg');
  const say = (text, kind = '') => { msg.textContent = text; msg.className = `signup-msg ${kind}`; };

  form.addEventListener('submit', async e => {
    e.preventDefault();
    const email = form.email.value.trim();
    const phone = form.phone.value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { say('Please enter a valid email address.', 'error'); form.email.focus(); return; }
    if (phone && !/^\+[1-9][\d\s-]{7,16}$/.test(phone)) { say('Please add the country code to your mobile number, for example +9779812345678.', 'error'); form.phone.focus(); return; }
    if (!form.querySelector('#su-consent').checked) { say('Please tick the box to agree to receive alerts.', 'error'); return; }
    if (!ALERT_API) { say('Alert sign-ups are not switched on yet: this prototype is still being tested. For real warnings, follow DHM Nepal.', 'error'); return; }

    const button = form.querySelector('button[type="submit"]');
    button.disabled = true;
    say('Sending…');
    try {
      const res = await fetch(`${ALERT_API}/api/subscribe`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ area: form.area.value, email, phone, consent: true })
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || `The alert service replied ${res.status}.`);
      say(json.message || 'Check your email to confirm.', 'ok');
      form.reset();
    } catch (err) {
      // Free servers can take 30 seconds or more to wake up, or be down: say so plainly
      say(`Sign-up did not work: ${err.message} The alert service may be asleep or offline; please try again in a minute.`, 'error');
    } finally {
      button.disabled = false;
    }
  });
})();
