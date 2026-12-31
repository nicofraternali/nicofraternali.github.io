// A pulse of light going back and forth in real time over data-km. It leaves
// when the reader first sees the figure and keeps its own time from then on:
// drawing rests while off screen, but the light is where it should be when the
// reader comes back. It stays still for readers who ask for reduced motion.
(function () {
  "use strict";

  var C = 300000; // km/s, the value the post uses
  var TAIL = 34;  // length of .lt-tail, in viewBox units
  var still = window.matchMedia("(prefers-reduced-motion: reduce)");

  function clock(s, leg) {
    if (leg < 60) return s.toFixed(2) + " s";
    return Math.floor(s / 60) + " min " + String(Math.floor(s % 60)).padStart(2, "0") + " s";
  }

  function build(root) {
    var leg = +root.dataset.km / C; // seconds, one way
    var way = root.querySelector(".lt-way");
    var pulse = root.querySelector(".lt-pulse"), tail = root.querySelector(".lt-tail");
    var readout = root.querySelector(".uq-readout"), rest = readout.textContent;
    var span = way.x2.baseVal.value - way.x1.baseVal.value;
    var visible = false, frame = 0, left = null; // left: when the light left Earth

    var flight = pulse.animate(
      [{ transform: "translateX(0)" }, { transform: "translateX(" + span + "px)" }],
      { duration: leg * 1000, iterations: Infinity, direction: "alternate" });
    flight.pause();

    function show() {
      var t = ((flight.currentTime || 0) / 1000) % (2 * leg), back = t >= leg;
      // The tail grows out of the end the light just left.
      var grown = Math.min(1, (t % leg) / leg * span / TAIL);
      tail.setAttribute("transform", "scale(" + (back ? -grown : grown).toFixed(3) + " 1)");
      readout.textContent = (back ? "back to Earth · " : "to " + root.dataset.target + " · ") + clock(t, leg) + (leg < 60 ? "" : " of " + clock(back ? 2 * leg : leg, leg));
      frame = requestAnimationFrame(show);
    }
    function update() {
      var go = visible && !still.matches;
      cancelAnimationFrame(frame);
      root.classList.toggle("lt-on", !still.matches);
      if (go) {
        if (left === null) left = performance.now();
        flight.currentTime = performance.now() - left;
        flight.play();
        show();
      } else flight.pause();
      if (still.matches) readout.textContent = rest;
    }
    new IntersectionObserver(function (entries) {
      visible = entries[entries.length - 1].isIntersecting;
      update();
    }).observe(root.querySelector("svg"));
    still.addEventListener("change", update);
  }

  document.querySelectorAll(".lt").forEach(build);
})();
