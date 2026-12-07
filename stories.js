/*
  YES Foundation website: Stories of change.

  Stories come from the "Stories" tab of the same Google Sheet as the website text.
  One row = one story. Row order = order on the website.
    ID          short word used in the link, e.g. azka  ->  story.html?id=azka
    Name, Small label, Short line (home page card), Full story,
    Highlight quote (optional), Place & year (optional),
    Photo       a file name in img/stories/ (e.g. priya.webp), a path (img/x.webp) or a full https link
    Photo description (for people using screen readers)
    Show on website?  Yes / No

  If the Sheet can't be reached, the three built-in stories below are used.
*/
(function () {
  var SHEET_ID = "1cPMaugl0LW3UQCwSvxE_7Vz9poFufptgdT5hrJVKPU0";
  var SHEET_TAB = "Stories";
  var URL = "https://docs.google.com/spreadsheets/d/" + SHEET_ID +
    "/gviz/tq?tqx=out:csv&headers=1&sheet=" + encodeURIComponent(SHEET_TAB) +
    "&t=" + Math.floor(Date.now() / 60000);

  /* Built-in stories (used until the Sheet tab exists, or if it can't load). */
  var BUILT_IN = [
    {
      id: "azka", name: "Azka", tag: "Sandila · YES fellow", theme: "Gender equality",
      title: "Azka’s journey: from hesitant participant to empowered fellow",
      short: "Azka grew up in a traditional family where girls rarely spoke in public. Today she is a YES fellow, leading sessions with other young women in her town.",
      full: "Azka grew up in a traditional family in Sandila, Uttar Pradesh, where girls were rarely encouraged to speak in public. When she joined the programme in 2021, at the height of the pandemic, she mostly listened.\n" +
        "Slowly, the sessions became a place where she could share her thoughts without being judged. She was drawn to questions of gender discrimination and menstrual health, topics that were seldom discussed at home.\n" +
        "Speaking up was not easy. Her family worried about a young woman taking such a public role. With support from the team, Azka travelled to a five-day residential workshop in Jaipur, Rajasthan, learning alongside young leaders from other places.\n" +
        "Today Azka is a Youth Fellow in Uttar Pradesh. She works with adolescent girls in schools, helping them find their voice and question harmful norms, including the taboos and myths around menstruation.",
      quote: "", place: "Sandila, Uttar Pradesh", photo: "img/classroom.webp",
      alt: "A facilitator smiling as students work at their desks in a classroom", pos: "50% 38%"
    },
    {
      id: "radha", name: "Radha", tag: "Inclusive education", theme: "Disability inclusion",
      title: "Radha’s journey to independence and learning",
      short: "With physiotherapy support, Radha now attends school every day.",
      full: "Radha is a child with severe locomotor difficulties. For a long time, getting to school and staying there through the day felt out of reach.\n" +
        "Today she attends school with physiotherapy support. Her teachers use methods that suit how she learns best: breaking tasks into small steps, learning with and from classmates, and lessons that use sight, sound and touch.\n" +
        "An upright rolator walker has made a big difference. It has eased the tension in her shoulders and neck, helped her move around more freely and given her new confidence.\n" +
        "Her physiotherapist, Mr. Tauseef, works with her on exercises to strengthen her legs, with the goal of walking on her own. This will take several more months. Next steps include support with bladder control, communication, language and social skills, so that Radha can attend school with less help.",
      quote: "", place: "Uttar Pradesh", photo: "img/learning-cards.webp",
      alt: "A child pointing at Hindi picture cards beside a stacking-ring toy", pos: "62% 50%"
    },
    {
      id: "rahul", name: "Rahul", tag: "Disability inclusion", theme: "Disability inclusion",
      title: "Rahul’s triumph: overcoming challenges with hope and support",
      short: "A young person with cerebral palsy, and a family that found support.",
      full: "Rahul has cerebral palsy, which affects his movement and his speech and, for a long time, kept him from attending school.\n" +
        "Through the SAFAL programme, his needs were identified and he was connected with physiotherapist Antima Yadav, who runs regular sessions with him to build strength in his upper body and limbs.\n" +
        "Life has not been easy. After his father passed away, his mother became the family's only earner. But his family and community have stood by him. His school worked with Samagra Shiksha Abhiyan to get him a wheelchair, his sister helps him move around school, and he follows a personal learning plan focused on numbers. The school now has ramps and an accessible washroom.\n" +
        "Rahul has a goal of his own: one day, he wants to help his family by running their shop.",
      quote: "", place: "Uttar Pradesh", photo: "img/rahul.webp",
      alt: "A smiling boy in a wheelchair with his mother standing beside him", pos: "40% 50%"
    }
  ];

  /* ---------- helpers ---------- */
  function $(s, r) { return (r || document).querySelector(s); }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  }
  function slug(s) { return String(s || "").toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); }
  function arrow() {
    var ns = "http://www.w3.org/2000/svg", svg = document.createElementNS(ns, "svg"), use = document.createElementNS(ns, "use");
    svg.setAttribute("aria-hidden", "true"); svg.setAttribute("width", "16"); svg.setAttribute("height", "16");
    use.setAttribute("href", "#arrow"); svg.appendChild(use);
    return svg;
  }

  // "priya.webp" -> img/stories/priya.webp ; a Drive share link -> a Drive image link ; https links as they are
  function photoUrl(v) {
    v = String(v || "").trim();
    if (!v) return "";
    var drive = v.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:export=\w+&)?id=)([\w-]{20,})/);
    if (drive) return "https://drive.google.com/thumbnail?id=" + drive[1] + "&sz=w1400";
    if (/^https:\/\//i.test(v)) return v;
    if (/^[\w./-]+$/.test(v) && v.indexOf("..") === -1) return v.indexOf("/") > -1 ? v : "img/stories/" + v;
    return "";
  }

  function parseCSV(t) {
    var rows = [], row = [], f = "", q = false;
    for (var i = 0; i < t.length; i++) {
      var c = t[i];
      if (q) {
        if (c === '"') { if (t[i + 1] === '"') { f += '"'; i++; } else { q = false; } }
        else f += c;
      } else if (c === '"') q = true;
      else if (c === ",") { row.push(f); f = ""; }
      else if (c === "\n") { row.push(f); rows.push(row); row = []; f = ""; }
      else if (c !== "\r") f += c;
    }
    if (f || row.length) { row.push(f); rows.push(row); }
    return rows;
  }

  // Match columns by their heading, so admins can reorder columns safely.
  function fieldFor(h) {
    h = h.toLowerCase();
    if (/^id\b/.test(h)) return "id";
    if (/^title/.test(h)) return "title";
    if (/^theme/.test(h)) return "theme";
    if (/photo desc|alt text/.test(h)) return "alt";
    if (/photo|image|picture/.test(h)) return "photo";
    if (/^show/.test(h)) return "show";
    if (/^name/.test(h)) return "name";
    if (/label|tag/.test(h)) return "tag";
    if (/short/.test(h)) return "short";
    if (/full|story/.test(h)) return "full";
    if (/quote/.test(h)) return "quote";
    if (/place|year/.test(h)) return "place";
    return null;
  }

  function fromSheet(rows) {
    if (!rows.length) return [];
    var fields = rows[0].map(fieldFor), out = [], seen = {};
    if (fields.indexOf("name") === -1 || fields.indexOf("full") === -1) return [];
    rows.slice(1).forEach(function (r) {
      var s = {};
      fields.forEach(function (f, i) { if (f) s[f] = String(r[i] || "").trim(); });
      if (!s.name || /^no\b|^hide/i.test(s.show || "")) return;
      if (/\[[^\]]*\]/.test(s.name)) return; // still a [placeholder]
      s.id = slug(s.id || s.name);
      if (!s.id || seen[s.id]) return;
      seen[s.id] = 1;
      s.photo = photoUrl(s.photo);
      out.push(s);
    });
    return out;
  }

  function load() {
    var timeout = new Promise(function (res) { setTimeout(function () { res(null); }, 6000); });
    var req = fetch(URL, { cache: "no-store" })
      .then(function (r) { if (!r.ok) throw 0; return r.text(); })
      .then(function (t) {
        if (/^\s*</.test(t)) return null; // tab missing or Sheet not shared: Google sends a web page
        var list = fromSheet(parseCSV(t));
        return list.length ? list : null;
      })
      .catch(function () { return null; });
    return Promise.race([req, timeout]);
  }

  /* ---------- home page: scrolling cards ---------- */
  function card(s) {
    var li = el("li", "story-card"), a = el("a");
    a.href = "story.html?id=" + encodeURIComponent(s.id);
    var ph = el("span", "sc-photo");
    if (s.photo) {
      var img = el("img");
      img.src = s.photo; img.alt = ""; img.loading = "lazy"; img.width = 600; img.height = 520;
      if (s.pos) img.style.objectPosition = s.pos;
      img.onerror = function () { img.remove(); }; // photo missing: show the plain colour shape
      ph.appendChild(img);
    }
    a.appendChild(ph);
    var label = s.theme || s.tag;
    if (label) a.appendChild(el("span", "sc-tag", label));
    a.appendChild(el("strong", "sc-name", s.name));
    if (s.short) a.appendChild(el("span", "sc-line", s.short));
    var more = el("span", "sc-more", "Read full story ");
    more.appendChild(arrow());
    a.appendChild(more);
    li.appendChild(a);
    return li;
  }

  function fillRow(row, list, exclude) {
    var items = list.filter(function (s) { return s.id !== exclude; });
    if (!items.length) return false;
    row.textContent = "";
    items.forEach(function (s) { row.appendChild(card(s)); });
    return true;
  }

  function setupScroll(row) {
    var section = row.closest("section"), btns = section ? section.querySelectorAll(".sr-btn") : [];
    function update() {
      var more = row.scrollWidth > row.clientWidth + 4;
      section.classList.toggle("stories-scrolls", more);
      if (btns.length) {
        btns[0].disabled = row.scrollLeft < 8;
        btns[1].disabled = row.scrollLeft + row.clientWidth >= row.scrollWidth - 8;
      }
    }
    Array.prototype.forEach.call(btns, function (b) {
      b.addEventListener("click", function () {
        var first = row.querySelector(".story-card");
        var step = first ? first.getBoundingClientRect().width + 28 : row.clientWidth * 0.8;
        row.scrollBy({ left: step * Number(b.getAttribute("data-dir")), behavior: "smooth" });
      });
    });
    row.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    update();
    return update;
  }

  /* ---------- all-stories page: grid with theme filter ---------- */
  function renderGrid(grid, list) {
    grid.textContent = "";
    list.forEach(function (s) {
      var li = card(s);
      li.setAttribute("data-theme", s.theme || s.tag || "");
      grid.appendChild(li);
    });
    var chips = document.querySelector("[data-theme-chips]");
    var themes = [];
    list.forEach(function (s) { var t = s.theme || s.tag; if (t && themes.indexOf(t) === -1) themes.push(t); });
    if (!chips || themes.length < 2) return;
    chips.textContent = "";
    ["All"].concat(themes).forEach(function (t, i) {
      var b = el("button", "chip", t);
      b.type = "button";
      b.setAttribute("aria-pressed", i === 0 ? "true" : "false");
      b.addEventListener("click", function () {
        Array.prototype.forEach.call(chips.children, function (c) { c.setAttribute("aria-pressed", c === b ? "true" : "false"); });
        Array.prototype.forEach.call(grid.children, function (li) { li.hidden = i !== 0 && li.getAttribute("data-theme") !== t; });
      });
      chips.appendChild(b);
    });
    chips.hidden = false;
  }

  /* ---------- story page ---------- */
  function renderStory(page, list) {
    var id = slug(new URLSearchParams(location.search).get("id"));
    var s = list.filter(function (x) { return x.id === id; })[0];
    var name = $("#sp-name"), body = $("#sp-text");
    $(".sp-loading") && $(".sp-loading").remove();

    if (!s) {
      name.textContent = "Story not found";
      $("#sp-line").textContent = "This story may have moved. Have a look at our other stories below.";
      $("#sp-tag").textContent = "Stories of change";
      $(".sp-hero .story-photo").hidden = true;
      $(".sp-body").hidden = true;
      document.title = "Story not found | Yeh Ek Soch Foundation";
      return "";
    }

    document.title = (s.title || s.name) + " · Stories of change | Yeh Ek Soch Foundation";
    var meta = document.querySelector('meta[name="description"]');
    if (meta && s.short) meta.setAttribute("content", s.short);

    $("#sp-tag").textContent = s.theme || s.tag || "Stories of change";
    name.textContent = s.title || (s.name + "’s story");
    $("#sp-line").textContent = s.short || "";
    var place = $("#sp-place");
    place.textContent = s.place || ""; place.hidden = !s.place;

    var img = $("#sp-img");
    if (s.photo) {
      img.onerror = function () { $(".sp-hero .story-photo").hidden = true; };
      img.src = s.photo; img.alt = s.alt || ("Photo for " + s.name + "’s story");
      if (s.pos) img.style.objectPosition = s.pos;
    } else {
      $(".sp-hero .story-photo").hidden = true;
    }
    $("#sp-caption").textContent = s.name;

    var q = $("#sp-quote");
    q.textContent = s.quote ? s.quote.replace(/^["“]|["”]$/g, "") : "";
    q.hidden = !s.quote;

    body.textContent = "";
    String(s.full || s.short || "").split(/\n+/).forEach(function (p) {
      p = p.trim();
      if (p) body.appendChild(el("p", "", p));
    });
    return s.id;
  }

  /* ---------- start ---------- */
  var row = document.querySelector("[data-stories-row]");
  var page = document.querySelector("[data-story-page]");
  var grid = document.querySelector("[data-stories-grid]");
  if (!row && !page && !grid) return;
  var update = row ? setupScroll(row) : null;

  load().then(function (list) {
    var data = list || BUILT_IN;
    var current = page ? renderStory(page, data) : "";
    if (grid) renderGrid(grid, data);
    if (row && fillRow(row, data, current) && update) update();
    if (row && page) row.closest("section").hidden = row.children.length === 0;
  });
})();
