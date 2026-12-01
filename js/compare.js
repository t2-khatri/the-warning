/* compare.js: before/after satellite slider in the story ("Seen from space").
   Works without GSAP. The range input is the control, so it can be used with a keyboard,
   a mouse, a finger or a screen reader; dragging on the image moves it too. */
(function () {
  const fig = document.getElementById('compare');
  if (!fig) return;
  const range = fig.querySelector('#compare-range');
  const frame = fig.querySelector('.compare-frame');

  function set(v) {
    v = Math.max(0, Math.min(100, v));
    range.value = v;
    fig.style.setProperty('--pos', `${v}%`);
    range.setAttribute('aria-valuetext',
      v <= 5 ? 'All 2019' : v >= 95 ? 'All 1989' : `${Math.round(v)}% 1989 on the left, ${Math.round(100 - v)}% 2019 on the right`);
  }
  range.addEventListener('input', () => set(+range.value));

  // Drag directly on the picture
  let dragging = false;
  const fromPointer = e => {
    const r = frame.getBoundingClientRect();
    set(((e.clientX - r.left) / r.width) * 100);
  };
  // preventDefault stops the browser from starting a text or image selection while dragging,
  // which showed as a blue highlight flashing over the picture and the labels
  frame.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    e.preventDefault();
    dragging = true;
    frame.setPointerCapture(e.pointerId);
    fromPointer(e);
  });
  frame.addEventListener('pointermove', e => { if (dragging) fromPointer(e); });
  frame.addEventListener('pointerup', e => { dragging = false; if (frame.hasPointerCapture(e.pointerId)) frame.releasePointerCapture(e.pointerId); });
  frame.addEventListener('pointercancel', () => { dragging = false; });

  frame.addEventListener('dragstart', e => e.preventDefault()); // no ghost copy of the image

  set(50);
})();
