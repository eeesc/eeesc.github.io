// Anonymní počítadlo přes abacus.jasoncameron.dev, stejné jako u playlistu: bez cookies a osobních údajů.
// Čísla vypíše python3 scripts/navstevy.py
(function () {
  if (location.hostname !== "eeesc.github.io") return; // místní náhled se nepočítá
  function hit(key) {
    try { fetch("https://abacus.jasoncameron.dev/hit/eeesc-web/" + key, { keepalive: true, mode: "cors" }).catch(function () {}); } catch (e) {}
  }
  // Návštěva i čtení jednoho textu se počítají jednou za otevření panelu
  function once(key) {
    try {
      if (sessionStorage.getItem("web-" + key)) return;
      sessionStorage.setItem("web-" + key, "1");
    } catch (e) {}
    hit(key);
  }
  once("navstevy");
  var text = document.documentElement.getAttribute("data-text");
  if (text) once("cteni-" + text);
  function onLink(e) {
    if (e.type === "auxclick" && e.button !== 1) return; // prostřední tlačítko ano, pravé ne
    var a = e.target.closest && e.target.closest("a[data-count]");
    if (a) hit("klik-" + a.getAttribute("data-count"));
  }
  document.addEventListener("click", onLink);
  document.addEventListener("auxclick", onLink);
})();
