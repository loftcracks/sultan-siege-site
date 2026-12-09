// Davet bağlantısı: kökteki ?davet=<kod> (Fatih Wars ikilisi https://sultansiege.site/?davet= üretir; War of Sultan
// https://warofsultan.sultansiege.site/?davet= üretir — o alt alan bu siteye bağlanırsa aynı kutu çalışır).
// Kod yalnız harf/rakam (en çok 12) olarak, textContent ile gösterilir; başka hiçbir şey yapılmaz.
(function () {
  "use strict";
  var kutu = document.getElementById("davet");
  var hedef = document.getElementById("davet-kod");
  if (!kutu || !hedef || typeof URLSearchParams === "undefined") return;
  var ham = new URLSearchParams(window.location.search).get("davet") || "";
  var kod = ham.replace(/[^A-Za-z0-9]/g, "").slice(0, 12);
  if (!kod) return;
  hedef.textContent = kod.toUpperCase();
  kutu.hidden = false;
})();
