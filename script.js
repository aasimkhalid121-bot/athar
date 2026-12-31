const firebaseConfig = {
  apiKey: "AIzaSyAA9LaR_y5c_llkIaZ3H-RYTHUgnQ5CBMo",
  authDomain: "athar-e693a.firebaseapp.com",
  projectId: "athar-e693a",
  storageBucket: "athar-e693a.firebasestorage.app",
  messagingSenderId: "109992277478",
  appId: "1:109992277478:web:09355d34445b484e125227"
};
firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();
function showSection(id) {
  document.querySelectorAll('.section, #home').forEach(s => s.style.display = 'none');
  document.getElementById(id).style.display = 'block';
  const tools = document.getElementById("readerTools");
  if (tools) tools.style.display = id === "reader" ? "flex" : "none";
  window.scrollTo(0, 0);
}

let library = JSON.parse(localStorage.getItem("library")) || [];
let currentBook = null, currentPages = [], currentPage = 0;
let editingIndex = null;
let bookmarks = JSON.parse(localStorage.getItem("bookmarks")) || [];
let readLog = JSON.parse(localStorage.getItem("readLog")) || {};
let weeklyGoal = +localStorage.getItem("weeklyGoal") || 50;
let profile = JSON.parse(localStorage.getItem("profile")) ||
  { name: "قارئ أثَر", bio: "رحلتي بين الكتب والكلمات", avatar: "" };

let myId = localStorage.getItem("myId");
if (!myId) { myId = "u" + Date.now(); localStorage.setItem("myId", myId); }
function isAdmin() { return localStorage.getItem("isAdmin") === "1"; }

document.querySelector(".logo").ondblclick = () => {
  if (isAdmin()) { localStorage.removeItem("isAdmin"); alert("طلعت من وضع صاحب التطبيق"); }
  else if (prompt("كلمة سر صاحب التطبيق:") === "V7@mQ9#zL2!xR8pK") {
    localStorage.setItem("isAdmin", "1"); alert("أهلًا بك يا صاحب أثر 👑");
  } else return alert("كلمة السر غلط");
  renderUserBooks();
};

function saveLibrary() { localStorage.setItem("library", JSON.stringify(library)); }
function getUserBooks() { return JSON.parse(localStorage.getItem("userBooks") || "[]"); }
function saveUserBooks(books) { localStorage.setItem("userBooks", JSON.stringify(books)); }
function normalizeText(t) {
  return (t || "").toLowerCase().replace(/[أإآ]/g, "ا").replace(/ة/g, "ه")
    .replace(/ى/g, "ي").replace(/[\u064B-\u0652]/g, "").trim();
}

/* الرف */
function showLibrary() {
  const list = document.getElementById("myLibrary");
  list.innerHTML = library.length
    ? library.map((book, i) =>
        `<div class="spine" onclick="openReader(${i})">${book.split(" - ")[0]}<button class="spine-x" onclick="event.stopPropagation(); removeBook(${i})">×</button></div>`
      ).join("")
    : `<p class="empty-shelf">رفك فاضي للحين، أضف أول كتاب لك 📖</p>`;
  document.getElementById("shelfPlaque").textContent =
    library.length ? `على رفك ${library.length} كتاب` : "رفّ أثرك";
  saveLibrary();
}

function chooseBook(bookName) {
  if (library.includes(bookName)) return;
  library.push(bookName);
  showLibrary();
}

function removeBook(i) {
  if (confirm("تشيل الكتاب من رفك؟")) { library.splice(i, 1); showLibrary(); }
}

/* إضافة وتعديل وحذف كتاب */
function addBook() {
  const title = document.getElementById("bookTitle").value.trim();
  const author = document.getElementById("bookAuthor").value.trim();
  const category = document.getElementById("bookCategory").value;
  const about = document.getElementById("bookAbout").value.trim();
  const content = document.getElementById("bookContent").value;
  const file = document.getElementById("bookCover").files[0];
  if (!title) return alert("اكتب اسم الكتاب أول");

  function save(cover) {
    const books = getUserBooks();
    if (editingIndex !== null) {
      const old = books[editingIndex];
      const oldName = old.title + (old.author ? " - " + old.author : "");
      books[editingIndex] = { ...old, title, author, category, about, content, cover: cover || old.cover };
      library = library.filter(b => b !== oldName);
      editingIndex = null;
      document.querySelector("#add button").textContent = "أضف للرف";
    } else {
      books.push({ title, author, about, content, cover, category, owner: myId });
            db.collection("books").add({ title, author, about, content, cover, category, owner: myId, status: "pending", createdAt: Date.now() }).then(() => alert("وصل كتابك، بيظهر للكل بعد موافقة صاحب أثر ✅")).catch(() => alert("ما قدرنا نرسل الكتاب، تأكد من النت"));
    }
    saveUserBooks(books);
    chooseBook(title + (author ? " - " + author : ""));
    renderUserBooks();
    ["bookTitle","bookAuthor","bookPages","bookAbout","bookContent","bookCover"]
      .forEach(id => { const el = document.getElementById(id); if (el) el.value = ""; });
    showSection("shelf");
  }

  if (!file) return save("");
  const reader = new FileReader();
  reader.onload = () => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement("canvas");
      const w = Math.min(400, img.width);
      c.width = w; c.height = img.height * w / img.width;
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      save(c.toDataURL("image/jpeg", 0.8));
    };
    img.src = reader.result;
  };
  reader.readAsDataURL(file);
}

function editBook(i, e) {
  e.stopPropagation();
  const b = getUserBooks()[i];
  editingIndex = i;
  document.getElementById("bookTitle").value = b.title;
  document.getElementById("bookAuthor").value = b.author || "";
  document.getElementById("bookCategory").value = b.category || "روايات";
  document.getElementById("bookAbout").value = b.about || "";
  document.getElementById("bookContent").value = b.content || "";
  document.querySelector("#add button").textContent = "حفظ التعديل";
  showSection("add");
}

function deleteBook(i, e) {
  e.stopPropagation();
  const books = getUserBooks();
  if (!confirm("تحذف «" + books[i].title + "» نهائيًا؟")) return;
  const name = books[i].title + (books[i].author ? " - " + books[i].author : "");
  books.splice(i, 1);
  saveUserBooks(books);
  library = library.filter(b => b !== name);
  showLibrary();
  renderUserBooks();
}

/* بطاقات الكتب */
function bookCard(book, i) {
  const stars = [1,2,3,4,5].map(n =>
    `<span onclick="rateBook(${i}, ${n}, event)">${n <= (book.rating || 0) ? "★" : "☆"}</span>`
  ).join("");
  const canEdit = isAdmin() || book.owner === myId;
  return `<div class="book user-book" data-category="${book.category || "روايات"}" data-fav="${book.fav ? 1 : 0}" onclick="openUserBook(${i})">
    <button class="fav-btn" onclick="toggleFav(${i}, event)">${book.fav ? "❤️" : "🤍"}</button>
    ${book.cover ? `<img src="${book.cover}">` : `<div class="no-cover">📖</div>`}
    <h3>${book.title}</h3><p>${book.author || ""}</p>
    <span class="book-category">${book.category || "روايات"}</span>
    <div class="stars">${stars}</div>
    <div class="views">👁️ ${book.views || 0} ${book.views === 1 ? "مرة" : "مرات"}</div>
    <button class="details-btn" onclick="event.stopPropagation(); openUserBook(${i})">📖 عرض التفاصيل</button>
    ${canEdit ? `<div class="card-actions">
      <button onclick="editBook(${i}, event)">✏️ تعديل</button>
      <button onclick="deleteBook(${i}, event)">🗑️ حذف</button>
    </div>` : ""}</div>`;
}

function renderUserBooks() {
  const books = getUserBooks();
  const discover = document.getElementById("discoverBooks");
  const latest = document.getElementById("latestBooks");
  discover.querySelectorAll(".user-book").forEach(e => e.remove());
  latest.querySelectorAll(".user-book").forEach(e => e.remove());
  books.forEach((book, i) => discover.insertAdjacentHTML("afterbegin", bookCard(book, i)));
  books.map((book, i) => ({ book, i })).slice(-3).reverse()
    .forEach(({ book, i }) => latest.insertAdjacentHTML("beforeend", bookCard(book, i)));
  sortBooks(sortSelect.value);
  renderStats();
  renderProfile();
}

function rateBook(i, n, e) {
  e.stopPropagation();
  const books = getUserBooks();
  books[i].rating = books[i].rating === n ? 0 : n;
  saveUserBooks(books);
  renderUserBooks();
}

function toggleFav(i, e) {
  e.stopPropagation();
  const books = getUserBooks();
  books[i].fav = !books[i].fav;
  saveUserBooks(books);
  renderUserBooks();
}

/* ترتيب الكتب */
const sortSelect = document.createElement("select");
sortSelect.id = "sortBooks";
sortSelect.innerHTML = `
  <option value="newest">🆕 الأحدث</option>
  <option value="rating">⭐ الأعلى تقييمًا</option>
  <option value="views">👁️ الأكثر مشاهدة</option>
  <option value="title">🔤 حسب الاسم</option>
`;
document.getElementById("latestBooks").before(sortSelect);
sortSelect.onchange = () => sortBooks(sortSelect.value);

function sortBooks(type) {
  ["latestBooks", "discoverBooks"].forEach(id => {
    const box = document.getElementById(id);
    if (!box) return;
    const cards = [...box.querySelectorAll(".book")];
    cards.forEach((c, i) => { if (c.dataset.orig === undefined) c.dataset.orig = i; });
    const num = (card, sel) => {
      const el = card.querySelector(sel);
      return el ? Number(el.textContent.replace(/[^\d]/g, "")) || 0 : 0;
    };
    const stars = card => {
      const el = card.querySelector(".stars");
      return el ? (el.textContent.match(/★/g) || []).length : 0;
    };
    cards.sort((a, b) => {
      if (type === "rating") return stars(b) - stars(a);
      if (type === "views") return num(b, ".views") - num(a, ".views");
      if (type === "title") return a.querySelector("h3").textContent
        .localeCompare(b.querySelector("h3").textContent, "ar");
      return a.dataset.orig - b.dataset.orig;
    });
    cards.forEach(c => box.appendChild(c));
  });
}

/* صناديق الرئيسية: أكمل القراءة، الإحصائيات، الهدف، الاقتباس */
const contBox = document.createElement("div");
contBox.id = "continueBox";
sortSelect.before(contBox);

const statsBox = document.createElement("div");
statsBox.id = "statsBox";
const goalBox = document.createElement("div");
goalBox.id = "goalBox";
const latestHeading = [...document.querySelectorAll(".home-title")]
  .find(h => h.textContent.includes("أحدث"));
if (latestHeading) {
  latestHeading.before(statsBox);
  statsBox.after(goalBox);
}

function renderContinue() {
  const items = getUserBooks().map((book, i) => {
    const page = +localStorage.getItem("progress_" + (book.id || book.title)) || 0;
    const total = Math.max(2, Math.ceil((book.content || "").length / 700) + 1);
    return { book, i, page, pct: Math.min(100, Math.round(page / total * 100)) };
  }).filter(x => x.page > 0);

  contBox.innerHTML = items.length
    ? `<h2 class="home-title">📖 أكمل القراءة</h2>` + items.map(({ book, i, page, pct }) => `
      <div class="continue-card" onclick="openUserBook(${i})">
        ${book.cover ? `<img src="${book.cover}">` : `<div class="continue-no-cover">📖</div>`}
        <div class="continue-info">
          <h3>${book.title}</h3>
          <p>وصلت لصفحة ${page + 1} · ${pct}٪</p>
          <div class="progress-bar"><div style="width:${pct}%"></div></div>
        </div>
        <button>أكمل ←</button>
      </div>`).join("")
    : "";
}

function renderStats() {
  const books = getUserBooks();
  const favs = books.filter(b => b.fav).length;
  const views = books.reduce((s, b) => s + (b.views || 0), 0);
  const rated = books.filter(b => b.rating);
  const avg = rated.length
    ? (rated.reduce((s, b) => s + b.rating, 0) / rated.length).toFixed(1)
    : "—";
  let pagesRead = 0, inProgress = 0;
  books.forEach(b => {
    const p = +localStorage.getItem("progress_" + (b.id || b.title)) || 0;
    pagesRead += p;
    if (p > 0) inProgress++;
  });

  const stats = [
    ["📚", books.length, "كتاب في مكتبتي"],
    ["❤️", favs, "في المفضلة"],
    ["📖", inProgress, "أقرأها حاليًا"],
    ["📄", pagesRead, "صفحة قرأتها"],
    ["🔖", bookmarks.length, "علامة مرجعية"],
    ["⭐", avg, "متوسط تقييمي"],
    ["👁️", views, "مرة فُتحت كتبي"]
  ];

  statsBox.innerHTML = `<h2 class="home-title">📊 إحصائياتي</h2>
    <div class="stats-row">${stats.map(([icon, num, label]) => `
      <div class="stat-card">
        <div class="num">${icon} ${num}</div>
        <div class="label">${label}</div>
      </div>`).join("")}
    </div>`;
}

function weekKey() {
  const d = new Date();
  const monday = new Date(d);
  monday.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return monday.toISOString().slice(0, 10);
}

function renderGoal() {
  const done = readLog[weekKey()] || 0;
  const pct = Math.min(100, Math.round(done / weeklyGoal * 100));
  goalBox.innerHTML = `
    <h3>🎯 هدفي هذا الأسبوع</h3>
    <div class="goal-row">
      <input type="number" id="goalInput" value="${weeklyGoal}" min="1">
      <span style="align-self:center">صفحة</span>
      <button onclick="setGoal()">حفظ الهدف</button>
    </div>
    <div class="progress-bar"><div style="width:${pct}%"></div></div>
    <p>${done >= weeklyGoal
      ? "🏆 حققت هدفك هذا الأسبوع، كفو!"
      : `قرأت ${done} من ${weeklyGoal} صفحة (${pct}٪) · باقي لك ${weeklyGoal - done} صفحة`}</p>
  `;
}

function setGoal() {
  weeklyGoal = Math.max(1, +document.getElementById("goalInput").value || 50);
  localStorage.setItem("weeklyGoal", weeklyGoal);
  renderGoal();
}

const quotes = [
  ["الخيل والليل والبيداء تعرفني، والسيف والرمح والقرطاس والقلم", "المتنبي"],
  ["على قدر أهل العزم تأتي العزائم، وتأتي على قدر الكرام المكارم", "المتنبي"],
  ["إذا غامرت في شرف مروم، فلا تقنع بما دون النجوم", "المتنبي"],
  ["قفا نبك من ذكرى حبيب ومنزل، بسقط اللوى بين الدخول فحومل", "امرؤ القيس"],
  ["ألا ليت الشباب يعود يومًا، فأخبره بما فعل المشيب", "أبو العتاهية"],
  ["العلم في الصغر كالنقش على الحجر", "مثل عربي"],
  ["خير جليس في الزمان كتاب", "المتنبي"],
  ["من طلب العلا سهر الليالي", "مثل عربي"],
  ["الوقت كالسيف، إن لم تقطعه قطعك", "مثل عربي"],
  ["إنما الأمم الأخلاق ما بقيت، فإن هم ذهبت أخلاقهم ذهبوا", "أحمد شوقي"],
  ["العلم يبني بيوتًا لا عماد لها، والجهل يهدم بيوت العز والكرم", "أحمد شوقي"],
  ["وما نيل المطالب بالتمني، ولكن تؤخذ الدنيا غلابا", "أحمد شوقي"],
  ["تعلم فليس المرء يولد عالمًا، وليس أخو علم كمن هو جاهل", "الإمام الشافعي"],
  ["بقدر الكد تكتسب المعالي، ومن طلب العلا سهر الليالي", "الإمام الشافعي"],
  ["دع الأيام تفعل ما تشاء، وطب نفسًا إذا حكم القضاء", "الإمام الشافعي"]
];
const dayNumber = Math.floor(Date.now() / 86400000);
const [quoteText, quoteAuthor] = quotes[dayNumber % quotes.length];
const quoteBox = document.createElement("div");
quoteBox.id = "quoteBox";
quoteBox.innerHTML = `
  <div class="quote-mark">❝</div>
  <p>${quoteText}</p>
  <small>— ${quoteAuthor}</small>
`;
document.querySelector(".home-banner").after(quoteBox);

/* البحث والتصنيفات */
function searchBooks() {
  const words = normalizeText(document.getElementById("searchInput").value).split(/\s+/).filter(Boolean);
  document.querySelectorAll(".book").forEach(card => {
    const text = normalizeText(card.textContent);
    card.style.display = words.every(w => text.includes(w)) ? "" : "none";
  });
}

function showSuggestions() {
  const q = normalizeText(document.getElementById("searchInput").value);
  const box = document.getElementById("searchSuggestions");
  if (!q) { box.innerHTML = ""; return; }
  const matches = getUserBooks().map((book, i) => ({ book, i }))
    .filter(({ book }) => normalizeText(book.title).includes(q) || normalizeText(book.author).includes(q))
    .sort((a, b) => normalizeText(b.book.title).startsWith(q) - normalizeText(a.book.title).startsWith(q))
    .slice(0, 5);
  box.innerHTML = matches.map(({ book, i }) =>
    `<div class="suggestion" onclick="document.getElementById('searchSuggestions').innerHTML=''; openUserBook(${i})">${book.title}<small>${book.author || ""}</small></div>`
  ).join("");
}

document.getElementById("searchInput").addEventListener("input", e => {
  if (e.target.value.trim()) showSection("home");
  searchBooks();
  showSuggestions();
});

document.addEventListener("click", e => {
  if (!e.target.closest(".search-box")) document.getElementById("searchSuggestions").innerHTML = "";
});

function filterBooks(cat, btn) {
  const norm = s => normalizeText(s).replace("روايات", "روايه");
  document.querySelectorAll(".book").forEach(card => {
    const c = card.dataset.category || "";
    card.style.display = (cat === "الكل" || norm(c).includes(norm(cat))) ? "" : "none";
  });
  document.querySelectorAll(".categories span").forEach(b => b.classList.remove("active"));
  if (btn) btn.classList.add("active");
}

function filterFavs(btn) {
  document.querySelectorAll(".book").forEach(card => {
    card.style.display = card.dataset.fav === "1" ? "" : "none";
  });
  document.querySelectorAll(".categories span").forEach(b => b.classList.remove("active"));
  if (btn) btn.classList.add("active");
}

const favSpan = document.createElement("span");
favSpan.textContent = "❤️ المفضلة";
favSpan.onclick = () => filterFavs(favSpan);
document.querySelector(".categories").appendChild(favSpan);

document.addEventListener("keydown", e => {
  if (e.key === "Enter" && ["bookTitle","bookAuthor","bookPages"].includes(document.activeElement.id)) addBook();
});

/* القراءة */
function buildPages(book) {
  const paras = (book.content || "").split("\n").filter(p => p.trim());
  currentPages = []; let cur = "";
  const flush = () => { if (cur) { currentPages.push(cur); cur = ""; } };
  paras.forEach(p => {
    p = p.trim();
    if (p.startsWith("#")) {
      flush();
      currentPages.push('<div class="chapter-page"><h2>' + p.replace(/^#+\s*/, "").replace(/</g, "&lt;") + "</h2></div>");
      return;
    }
    if ((cur + p).length > 700 && cur) flush();
    cur += "<p>" + p.replace(/</g, "&lt;") + "</p>";
  });
  flush();
  if (!currentPages.length) currentPages = ["<p>لا يوجد محتوى لهذا الكتاب بعد.</p>"];
}

function showPage() {
  const first = currentPage === 0;
  document.getElementById("readerCover").style.display = first && currentBook.cover ? "block" : "none";
  ["readerTitle","readerAuthor","readerAbout"].forEach(id =>
    document.getElementById(id).style.display = first ? "" : "none");
  document.getElementById("readerContent").innerHTML = first ? "" : currentPages[currentPage - 1];
  document.getElementById("pageInfo").textContent =
    "صفحة " + (currentPage + 1) + " من " + (currentPages.length + 1);
}

function nextPage() {
  if (currentPage < currentPages.length) {
    currentPage++;
    showPage();
    readLog[weekKey()] = (readLog[weekKey()] || 0) + 1;
    localStorage.setItem("readLog", JSON.stringify(readLog));
    renderGoal();
  }
}
function prevPage() { if (currentPage > 0) { currentPage--; showPage(); } }

function openUserBook(i) {
  const books = getUserBooks();
  books[i].views = (books[i].views || 0) + 1;
  saveUserBooks(books);
  const book = books[i];
  const cover = document.getElementById("readerCover");
  cover.src = book.cover || "";
  cover.style.display = book.cover ? "block" : "none";
  document.getElementById("readerTitle").textContent = book.title;
  document.getElementById("readerAuthor").textContent = book.author || "";
  document.getElementById("readerAbout").textContent = book.about || "";
  currentBook = book;
  buildPages(book);
  currentPage = Math.min(+localStorage.getItem("progress_" + (book.id || book.title)) || 0, currentPages.length);
  showPage();
  showSection("reader");
  renderUserBooks();
}

function openReader(i) {
  const name = library[i];
  const idx = getUserBooks().findIndex(b =>
    b.title + (b.author ? " - " + b.author : "") === name);
  if (idx >= 0) return openUserBook(idx);
  document.getElementById("readerCover").style.display = "none";
  document.getElementById("readerTitle").textContent = name;
  document.getElementById("readerAuthor").textContent = "";
  document.getElementById("readerAbout").textContent = "";
  document.getElementById("readerContent").textContent = "ما فيه محتوى مكتوب لهذا الكتاب للحين.";
  showSection("reader");
}

let touchX = null;
document.addEventListener("touchstart", e => { touchX = e.touches[0].clientX; });
document.addEventListener("touchend", e => {
  if (touchX === null || !currentBook) return;
  const dx = e.changedTouches[0].clientX - touchX;
  if (dx < -50) nextPage();
  if (dx > 50) prevPage();
  touchX = null;
});

function closeBook() {
  if (currentBook && currentPage > 0 &&
      confirm("هل تريد حفظ الصفحة التي وصلت إليها؟")) {
    localStorage.setItem("progress_" + (currentBook.id || currentBook.title), currentPage);
  }
  currentBook = null;
  showSection("home");
  renderContinue();
  renderStats();
  renderProfile();
}
function closeReader() { closeBook(); }

/* أدوات القراءة: الخط واللون والعلامات */
let readerFontSize = Number(localStorage.getItem("readerFontSize")) || 18;

function applyReaderFont() {
  document.querySelectorAll("#readerContent p").forEach(p => {
    p.style.fontSize = readerFontSize + "px";
  });
  localStorage.setItem("readerFontSize", readerFontSize);
}

function changeReaderFont(step) {
  readerFontSize = Math.min(30, Math.max(14, readerFontSize + step));
  applyReaderFont();
}

const readerThemes = {
  beige: { bg: "#f7efe0", color: "#30251f" },
  white: { bg: "#ffffff", color: "#222222" },
  night: { bg: "#16283f", color: "#f0e6d8" }
};

function setReaderTheme(name) {
  const t = readerThemes[name];
  const box = document.getElementById("readerContent");
  box.style.background = t.bg;
  box.style.color = t.color;
  localStorage.setItem("readerTheme", name);
}

function saveBookmark() {
  if (!currentBook) return;
  const title = currentBook.title;
  const page = currentPage + 1;
  if (bookmarks.some(b => b.title === title && b.page === page)) {
    alert("العلامة موجودة أصلًا 🔖");
    return;
  }
  bookmarks.push({ title, page });
  localStorage.setItem("bookmarks", JSON.stringify(bookmarks));
  renderStats();
  alert("انحفظت العلامة عند صفحة " + page + " 🔖");
}

function goToBookmark(index) {
  currentPage = Math.min(bookmarks[index].page - 1, currentPages.length);
  showPage();
  document.getElementById("bookmarkList").remove();
}

function deleteBookmark(event, index) {
  event.stopPropagation();
  bookmarks.splice(index, 1);
  localStorage.setItem("bookmarks", JSON.stringify(bookmarks));
  renderStats();
  showBookmarks();
}

function showBookmarks() {
  document.getElementById("bookmarkList")?.remove();
  const title = currentBook ? currentBook.title : "";
  const mine = bookmarks
    .map((b, i) => ({ ...b, i }))
    .filter(b => b.title === title);

  const box = document.createElement("div");
  box.id = "bookmarkList";
  box.innerHTML = `
    <div class="bookmark-box">
      <h3>🔖 علاماتي في هذا الكتاب</h3>
      ${mine.length ? mine.map(b => `
        <div class="bookmark-item" onclick="goToBookmark(${b.i})">
          <span>صفحة ${b.page}</span>
          <button onclick="deleteBookmark(event, ${b.i})">🗑️</button>
        </div>`).join("")
      : "<p>ما عندك علامات بعد، اضغط 🔖 لحفظ صفحتك</p>"}
      <button onclick="document.getElementById('bookmarkList').remove()"
        style="width:100%;padding:10px;border:none;border-radius:10px;cursor:pointer">إغلاق</button>
    </div>`;
  box.onclick = e => { if (e.target === box) box.remove(); };
  document.body.appendChild(box);
}

const readerTools = document.createElement("div");
readerTools.id = "readerTools";
readerTools.style.display = "none";
readerTools.innerHTML = `
  <button onclick="changeReaderFont(2)">A+</button>
  <button onclick="changeReaderFont(-2)">A-</button>
  <button class="theme-dot" style="background:#f7efe0" onclick="setReaderTheme('beige')"></button>
  <button class="theme-dot" style="background:#ffffff" onclick="setReaderTheme('white')"></button>
  <button class="theme-dot" style="background:#16283f" onclick="setReaderTheme('night')"></button>
  <button onclick="saveBookmark()" title="حفظ علامة">🔖</button>
  <button onclick="showBookmarks()" title="علاماتي">📑</button>
`;
document.getElementById("readerContent").before(readerTools);

new MutationObserver(applyReaderFont)
  .observe(document.getElementById("readerContent"), { childList: true });
setReaderTheme(localStorage.getItem("readerTheme") || "beige");

/* الحساب */
function profilePoints() {
  const books = getUserBooks();
  let pages = 0;
  books.forEach(b => pages += (+localStorage.getItem("progress_" + (b.id || b.title)) || 0));
  return books.length * 20 + pages * 10 + bookmarks.length * 5 +
    books.filter(b => b.fav).length * 5;
}

function profileLevel(points) {
  if (points >= 1000) return "👑 أسطورة أثَر";
  if (points >= 600) return "🏆 قارئ محترف";
  if (points >= 300) return "📚 قارئ نهم";
  if (points >= 100) return "🌿 قارئ صاعد";
  return "🌱 قارئ جديد";
}

function renderProfile(editing = false) {
  const card = document.querySelector(".profile-card");
  if (!card) return;
  const points = profilePoints();
  card.innerHTML = editing ? `
    <div class="avatar" onclick="changeAvatar()">
      ${profile.avatar ? `<img src="${profile.avatar}">` : profile.name[0]}
    </div>
    <p style="font-size:12px;opacity:.7">اضغط الصورة لتغييرها</p>
    <div class="profile-form">
      <input id="profileName" value="${profile.name}" placeholder="اسمك">
      <textarea id="profileBio" placeholder="نبذة عنك">${profile.bio}</textarea>
    </div>
    <button class="profile-edit-btn" onclick="saveProfile()">💾 حفظ</button>
  ` : `
    <div class="avatar">
      ${profile.avatar ? `<img src="${profile.avatar}">` : profile.name[0]}
    </div>
    <h3>${profile.name}</h3>
    <p class="bio">${profile.bio}</p>
    <div class="points">⭐ ${points} نقطة</div>
    <div class="badge">${profileLevel(points)}</div>
    <button class="profile-edit-btn" onclick="renderProfile(true)">✏️ تعديل حسابي</button>
  `;
}

function saveProfile() {
  profile.name = document.getElementById("profileName").value.trim() || profile.name;
  profile.bio = document.getElementById("profileBio").value.trim();
  localStorage.setItem("profile", JSON.stringify(profile));
  renderProfile();
}

function changeAvatar() {
  const input = document.createElement("input");
  input.type = "file";
  input.accept = "image/*";
  input.onchange = () => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const c = document.createElement("canvas");
        c.width = c.height = 200;
        const size = Math.min(img.width, img.height);
        c.getContext("2d").drawImage(img,
          (img.width - size) / 2, (img.height - size) / 2, size, size,
          0, 0, 200, 200);
        profile.avatar = c.toDataURL("image/jpeg", 0.85);
        localStorage.setItem("profile", JSON.stringify(profile));
        renderProfile(true);
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(input.files[0]);
  };
  input.click();
}

/* نسخة احتياطية */
const backupBtn = document.createElement("button");
backupBtn.textContent = "💾 تصدير نسخة";
backupBtn.onclick = () => {
  const data = {};
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    data[k] = localStorage.getItem(k);
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: "application/json" }));
  a.download = "athar-backup.json";
  a.click();
};

const importBtn = document.createElement("button");
importBtn.textContent = "📥 استيراد نسخة";
importBtn.onclick = () => {
  const input = document.createElement("input");
  input.type = "file";
  input.accept = ".json";
  input.onchange = () => {
    const reader = new FileReader();
    reader.onload = () => {
      const data = JSON.parse(reader.result);
      Object.entries(data).forEach(([k, v]) => localStorage.setItem(k, v));
      alert("تم الاستيراد ✅");
      location.reload();
    };
    reader.readAsText(input.files[0]);
  };
  input.click();
};
document.getElementById("sidebar").append(backupBtn, importBtn);

/* الوضع الليلي */
function toggleTheme() {
  const dark = document.body.classList.toggle("dark");
  localStorage.setItem("theme", dark ? "dark" : "light");
  document.getElementById("themeBtn").textContent = dark ? "☀️ الوضع النهاري" : "🌙 الوضع الليلي";
}
if (localStorage.getItem("theme") === "dark") {
  document.body.classList.add("dark");
  document.getElementById("themeBtn").textContent = "☀️ الوضع النهاري";
}

/* كتب افتراضية تظهر على كل جهاز */
if (!localStorage.getItem("seededBooks") && getUserBooks().length === 0) {
  localStorage.setItem("seededBooks", "1");
  saveUserBooks([
    { title: "كليلة ودمنة", author: "ابن المقفع", category: "أدب",
      about: "حكايات على ألسنة الحيوانات تحمل حكمًا خالدة.", cover: "",
      content: "# باب الأسد والثور\nزعموا أن تاجرًا كان له ثلاثة بنين، فلما كبروا أخذوا مال أبيهم فأسرفوا فيه.\nفقال لهم أبوهم: يا بني، إن صاحب الدنيا يحتاج إلى ثلاثة أمور: اكتساب المال من حله، وحسن القيام عليه، وإنفاقه فيما يصلح المعاد والمعاش." },
    { title: "البخلاء", author: "الجاحظ", category: "أدب",
      about: "نوادر وحكايات طريفة عن البخلاء بأسلوب الجاحظ الساخر.", cover: "",
      content: "# مقدمة\nذكرت حفظك الله أنك قرأت كتابي في تصنيف حيل لصوص النهار، وفي تفصيل حيل سراق الليل، وأنك سددت به خللًا كبيرًا." },
    { title: "حي بن يقظان", author: "ابن طفيل", category: "فلسفة",
      about: "طفل ينشأ وحيدًا في جزيرة ويكتشف العالم بعقله.", cover: "",
      content: "# البداية\nذكر سلفنا الصالح رضي الله عنهم أن جزيرة من جزائر الهند التي تحت خط الاستواء، هي الجزيرة التي يتولد بها الإنسان من غير أم ولا أب." }
  ]);
}

/* التشغيل الأول */
(function () {
  const books = getUserBooks();
  books.forEach(b => { if (!b.owner) b.owner = myId; });
  saveUserBooks(books);
})();

getUserBooks().forEach(b => {
  const n = b.title + (b.author ? " - " + b.author : "");
  if (!library.includes(n)) library.push(n);
});
showLibrary();
renderUserBooks();
renderContinue();
renderGoal();
showSection("home");

/* جلب الكتب المعتمدة من Firebase */
db.collection("books").where("status", "==", "approved").onSnapshot(snap => {
  let books = getUserBooks().filter(b => !b.remoteId);
  snap.forEach(doc => {
    const d = doc.data();
    if (!books.some(b => b.title === d.title && b.owner === d.owner))
      books.push({ ...d, id: doc.id, remoteId: doc.id });
  });
  saveUserBooks(books);
  books.forEach(b => {
    const n = b.title + (b.author ? " - " + b.author : "");
    if (!library.includes(n)) library.push(n);
  });
  showLibrary();
  renderUserBooks();
  renderContinue();
}, e => console.log("Firebase:", e));

