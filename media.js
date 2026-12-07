/* YES Foundation website: "In the news" page — topic filter and full-size view. */
(function () {
  var grid = document.querySelector("[data-clips]");
  if (!grid) return;
  var chips = document.querySelectorAll(".chips .chip");
  Array.prototype.forEach.call(chips, function (b) {
    b.addEventListener("click", function () {
      var t = b.getAttribute("data-filter");
      Array.prototype.forEach.call(chips, function (c) { c.setAttribute("aria-pressed", c === b ? "true" : "false"); });
      Array.prototype.forEach.call(grid.children, function (li) { li.hidden = !!t && li.getAttribute("data-topic") !== t; });
    });
  });
  var box = document.getElementById("lightbox"), img = document.getElementById("lb-img"), cap = document.getElementById("lb-cap");
  if (!box || typeof box.showModal !== "function") return;
  grid.addEventListener("click", function (e) {
    var b = e.target.closest(".clip-btn");
    if (!b) return;
    img.src = b.getAttribute("data-full");
    img.alt = b.querySelector("img").alt;
    cap.textContent = b.getAttribute("data-caption");
    box.showModal();
  });
  box.addEventListener("click", function (e) { if (e.target === box || e.target.closest("[data-lb-close]")) box.close(); });
  box.addEventListener("close", function () { img.removeAttribute("src"); });
})();
