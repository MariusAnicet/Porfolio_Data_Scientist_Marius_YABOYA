/* Thème choisi par le visiteur (Papier & Cobalt par défaut), appliqué avant l'affichage pour éviter un flash. */
(function () {
  var ok = ["marine", "minuit", "foret", "cobalt", "terracotta", "petrole", "ardoise", "prune"], t = "cobalt";
  try { var s = localStorage.getItem("mp-theme"); if (ok.indexOf(s) !== -1) t = s; } catch (e) {}
  document.documentElement.setAttribute("data-theme", t);
  document.documentElement.classList.add("js");
})();
