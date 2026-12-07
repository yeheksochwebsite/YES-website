/* YES Foundation website: drop-down menus (About, Our work) and the hidden admin link. */
(function () {
  var subs = Array.prototype.slice.call(document.querySelectorAll(".has-sub"));
  function closeAll(except) {
    subs.forEach(function (li) {
      if (li === except) return;
      li.classList.remove("open");
      li.querySelector(".sub-btn").setAttribute("aria-expanded", "false");
    });
  }
  subs.forEach(function (li) {
    var btn = li.querySelector(".sub-btn");
    btn.addEventListener("click", function (e) {
      e.stopPropagation();
      var open = !li.classList.contains("open");
      closeAll(li);
      li.classList.toggle("open", open);
      btn.setAttribute("aria-expanded", open ? "true" : "false");
    });
    li.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && li.classList.contains("open")) { closeAll(); btn.focus(); }
    });
  });
  document.addEventListener("click", function (e) { if (!e.target.closest(".has-sub")) closeAll(); });

  // Admin login link: shown only when the Sheet has a row with key admin_dashboard_url.
  var admin = document.querySelector("[data-admin-link]");
  if (admin) {
    Promise.resolve(window.YES_SHEET_READY).then(function () {
      var url = (window.YES_SHEET || {}).admin_dashboard_url || "";
      if (/^https:\/\/script\.google\.com\//.test(url)) { admin.href = url; admin.rel = "nofollow noopener"; admin.target = "_blank"; admin.hidden = false; }
    });
  }
})();
