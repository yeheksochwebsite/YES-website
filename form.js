/*
  YES Foundation website: "Partner with us" form.

  Any link or button with data-open-form opens the pop-up form.
  Entries are sent to the Google Apps Script web app whose address is in the
  Google Sheet ("Website text" tab, key: form_url). The script emails the entry
  to the address in key form_email and saves it in a private sheet.
*/
(function () {
  var dlg = document.getElementById("partner-dialog");
  var form = document.getElementById("partner-form");
  if (!dlg || !form || typeof dlg.showModal !== "function") return; // very old browsers: buttons just scroll to the contact section

  var done = dlg.querySelector(".pd-done");
  var status = dlg.querySelector(".pd-status");
  var submit = form.querySelector('[type="submit"]');
  var FALLBACK_EMAIL = "yeheksoch@gmail.com";

  function sheet() { return Promise.resolve(window.YES_SHEET_READY).then(function () { return window.YES_SHEET || {}; }); }
  function contactEmail() { return (window.YES_SHEET && window.YES_SHEET.contact_email) || FALLBACK_EMAIL; }

  function open(e) {
    e.preventDefault();
    form.hidden = false;
    done.hidden = true;
    status.textContent = "";
    dlg.showModal();
    setTimeout(function () { var f = document.getElementById("pf-name"); if (f) f.focus(); }, 60);
  }

  document.addEventListener("click", function (e) {
    var trigger = e.target.closest("[data-open-form]");
    if (trigger) { open(e); return; }
    var closer = e.target.closest("[data-close]");
    if (closer && dlg.contains(closer)) dlg.close();
  });
  dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); }); // click outside the box

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (!form.reportValidity()) return;
    status.textContent = "";
    submit.disabled = true;
    var label = submit.textContent;
    submit.textContent = "Sending…";

    var body = new URLSearchParams(new FormData(form));
    body.append("page", location.href);

    sheet()
      .then(function (d) {
        var url = (d.form_url || window.YES_FORM_URL || "").trim();
        if (!/^https:\/\/script\.google\.com\//.test(url)) {
          throw new Error("not-connected");
        }
        return fetch(url, { method: "POST", body: body });
      })
      .then(function (r) { return r.json(); })
      .then(function (res) {
        if (!res || !res.ok) throw new Error((res && res.error) || "failed");
        form.reset();
        form.hidden = true;
        done.hidden = false;
      })
      .catch(function (err) {
        var email = contactEmail();
        if (err && err.message === "not-connected") {
          status.textContent = "The form isn’t connected yet. Please write to us at " + email + ".";
        } else if (err && err.message && err.message !== "failed" && !/fetch|network|JSON/i.test(err.message)) {
          status.textContent = err.message;
        } else {
          status.textContent = "We couldn’t send your message just now. Please try again, or write to us at " + email + ".";
        }
      })
      .then(function () {
        submit.disabled = false;
        submit.textContent = label;
      });
  });
})();
