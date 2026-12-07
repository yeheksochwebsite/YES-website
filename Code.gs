/**
 * YES Foundation – Stories dashboard (private admin page).
 *
 * SETUP (once):
 * 1. Go to script.google.com → New project. Name it "YES Stories Dashboard".
 * 2. Paste this file into Code.gs. Add an HTML file named "Dashboard" (File → + → HTML) and paste Dashboard.html.
 * 3. Edit ADMIN_EMAILS below: only these Google accounts can open the dashboard.
 * 4. Project Settings (gear) → Script properties → Add:  GITHUB_TOKEN = your token (see the setup steps).
 * 5. Deploy → New deployment → Web app → Execute as: "User accessing the web app",
 *    Who has access: "Anyone with Google account" → Deploy. Copy the URL and share it with admins only.
 * Admins also need EDIT access to the Website Content Google Sheet.
 */

const ADMIN_EMAILS = ['yeheksoch@gmail.com', 'officialexchange@gmail.com']; // ← add or remove admins here (lowercase)
const SHEET_ID = '1cPMaugl0LW3UQCwSvxE_7Vz9poFufptgdT5hrJVKPU0';
const TAB = 'Stories';
const GITHUB_REPO = 'yeheksochwebsite/YES-website';
const GITHUB_BRANCH = 'main';
const PHOTO_FOLDER = 'img/stories';

const FIELDS = [ // key, heading in the Sheet
  ['id', 'ID (short word used in the link)'], ['title', 'Title'], ['name', 'Name'], ['theme', 'Theme'],
  ['tag', 'Small label (e.g. place · programme)'], ['short', 'Short line for home page card'],
  ['full', 'Full story (new line = new paragraph)'], ['quote', 'Highlight quote (optional)'],
  ['place', 'Place & year (optional)'], ['photo', 'Photo (file name, path or link)'],
  ['alt', 'Photo description (alt text)'], ['show', 'Show on website? (Yes/No)']
];

function doGet() {
  const email = me_();
  const t = HtmlService.createTemplateFromFile('Dashboard');
  t.allowed = isAdmin_(email);
  t.email = email;
  return t.evaluate().setTitle('YES Stories Dashboard').addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/* ---------- called from the page ---------- */
function listStories() {
  guard_();
  const { sh, cols } = sheet_();
  const rows = sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, sh.getLastColumn()).getDisplayValues() : [];
  return rows.map((r, i) => {
    const s = { row: i + 2 };
    FIELDS.forEach(([k]) => { s[k] = cols[k] ? r[cols[k] - 1] : ''; });
    return s;
  }).filter(s => s.name || s.title);
}

function saveStory(s, photo) {
  guard_();
  s = s || {};
  const clean = (v, n) => String(v == null ? '' : v).replace(/\r/g, '').trim().slice(0, n);
  const story = {};
  FIELDS.forEach(([k]) => { story[k] = clean(s[k], k === 'full' ? 20000 : 500); });
  if (!story.name) throw new Error('Please add the person’s name.');
  if (!story.full) throw new Error('Please add the full story.');
  story.id = slug_(story.id || story.name);
  story.show = /^no/i.test(story.show) ? 'No' : 'Yes';

  const { sh, cols } = sheet_();
  const all = listStories();
  const row = Number(s.row) || 0;
  if (all.some(x => slug_(x.id || x.name) === story.id && x.row !== row)) {
    throw new Error('Another story already uses the ID "' + story.id + '". Please choose a different ID.');
  }

  if (photo && photo.data) story.photo = uploadPhoto_(story.id, photo.data);

  const target = row >= 2 ? row : sh.getLastRow() + 1;
  FIELDS.forEach(([k]) => {
    const c = sh.getRange(target, cols[k]);
    c.setNumberFormat('@').setValue(/^[=+\-@]/.test(story[k]) ? "'" + story[k] : story[k]);
  });
  return { ok: true, id: story.id, row: target };
}

function setShown(row, shown) {
  guard_();
  const { sh, cols } = sheet_();
  row = Number(row);
  if (row < 2 || row > sh.getLastRow()) throw new Error('Story not found.');
  sh.getRange(row, cols.show).setValue(shown ? 'Yes' : 'No');
  return true;
}

function moveStory(row, dir) {
  guard_();
  const { sh } = sheet_();
  row = Number(row); const other = row + (dir < 0 ? -1 : 1);
  if (row < 2 || other < 2 || other > sh.getLastRow()) return false;
  const w = sh.getLastColumn();
  const a = sh.getRange(row, 1, 1, w), b = sh.getRange(other, 1, 1, w);
  const av = a.getValues(), bv = b.getValues();
  a.setValues(bv); b.setValues(av);
  return true;
}

/* ---------- helpers ---------- */
function me_() { return String(Session.getActiveUser().getEmail() || '').toLowerCase(); }
function isAdmin_(e) { return !!e && ADMIN_EMAILS.map(x => x.toLowerCase().trim()).indexOf(e) > -1; }
function guard_() { if (!isAdmin_(me_())) throw new Error('You are not on the admin list.'); }
function slug_(s) { return String(s || '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60); }

// Opens the Stories tab and makes sure every column exists (adds missing ones at the end).
function sheet_() {
  const ss = SpreadsheetApp.openById(SHEET_ID);
  let sh = ss.getSheetByName(TAB);
  if (!sh) {
    sh = ss.insertSheet(TAB);
    sh.getRange(1, 1, 1, FIELDS.length).setValues([FIELDS.map(f => f[1])]).setFontWeight('bold').setBackground('#E2EAD9');
    sh.setFrozenRows(1);
  }
  const heads = sh.getRange(1, 1, 1, Math.max(1, sh.getLastColumn())).getValues()[0].map(h => String(h).toLowerCase());
  const find = k => {
    const tests = { id: /^id\b/, title: /^title/, theme: /^theme/, alt: /photo desc|alt text/, photo: /photo|image|picture/,
      show: /^show/, name: /^name/, tag: /label|tag/, short: /short/, full: /full|story/, quote: /quote/, place: /place|year/ };
    for (let i = 0; i < heads.length; i++) {
      const h = heads[i];
      if (k === 'photo' && tests.alt.test(h)) continue;
      if ((k === 'full') && (tests.title.test(h) || tests.id.test(h) || tests.short.test(h))) continue;
      if (tests[k].test(h)) return i + 1;
    }
    return 0;
  };
  const cols = {};
  FIELDS.forEach(([k, label]) => {
    let c = find(k);
    if (!c) { c = sh.getLastColumn() + 1; sh.getRange(1, c).setValue(label).setFontWeight('bold').setBackground('#E2EAD9'); heads.push(label.toLowerCase()); }
    cols[k] = c;
  });
  return { sh, cols };
}

// Saves the (already resized) photo into the website's GitHub repo. Vercel then republishes the site.
function uploadPhoto_(id, dataUrl) {
  const token = PropertiesService.getScriptProperties().getProperty('GITHUB_TOKEN');
  if (!token) throw new Error('The GitHub key is not set up yet. Ask the website owner to add GITHUB_TOKEN.');
  const m = String(dataUrl).match(/^data:image\/(webp|jpeg|png);base64,([A-Za-z0-9+/=]+)$/);
  if (!m) throw new Error('That photo could not be read. Please use a JPG or PNG.');
  if (m[2].length > 4 * 1024 * 1024) throw new Error('That photo is too large. Please choose a smaller one.');
  const ext = m[1] === 'jpeg' ? 'jpg' : m[1];
  const name = id + '-' + Utilities.formatDate(new Date(), 'Asia/Kolkata', 'yyyyMMdd-HHmmss') + '.' + ext;
  const path = PHOTO_FOLDER + '/' + name;
  const res = UrlFetchApp.fetch('https://api.github.com/repos/' + GITHUB_REPO + '/contents/' + path, {
    method: 'put', muteHttpExceptions: true, contentType: 'application/json',
    headers: { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json' },
    payload: JSON.stringify({ message: 'Add story photo: ' + id + ' (via dashboard, ' + me_() + ')', content: m[2], branch: GITHUB_BRANCH })
  });
  if (res.getResponseCode() >= 300) throw new Error('Photo upload to GitHub failed (' + res.getResponseCode() + '). Check the GitHub key.');
  return name; // the website reads plain file names from img/stories/
}
