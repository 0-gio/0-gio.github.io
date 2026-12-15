// Keep the camera on the shore. Only the ambient scene runs.
startWorld().then(draw => {
 const reduced = matchMedia('(prefers-reduced-motion: reduce)');
 const bands = new Float32Array(32);
 let last = 0, time = 0;
 function frame(now) {
  if (!reduced.matches) requestAnimationFrame(frame);
  if (last && now - last < 38 && !reduced.matches) return;
  if (!reduced.matches) time += Math.min(.12, (now - last) / 1000);
  last = now;
  shore(time, 0);
  draw(0, 0, 0, 0, time, 0, bands);
 }
 reduced.addEventListener('change', () => { if (!reduced.matches) requestAnimationFrame(frame) });
 addEventListener('resize', () => { if (reduced.matches) frame(performance.now()) });
 requestAnimationFrame(frame);
 document.body.classList.add('ready');
}).catch(console.error);
