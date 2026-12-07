/* Thème choisi par le visiteur (Minuit par défaut), appliqué avant l'affichage pour éviter un flash. */
(function () {
  var ok = ["marine", "minuit", "foret", "cobalt", "terracotta", "petrole", "ardoise", "prune"], t = "minuit";
  try { var s = localStorage.getItem("mp-theme"); if (ok.indexOf(s) !== -1) t = s; } catch (e) {}
  document.documentElement.setAttribute("data-theme", t);
  document.documentElement.classList.add("js");
})();
