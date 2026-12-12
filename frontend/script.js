// Change this if your backend runs somewhere else
const API_URL = "http://127.0.0.1:8000";

const $ = (id) => document.getElementById(id);
let currentFilter = "";
let rating = 0;

// ---------- Names (saved in the browser) ----------
const names = {
  person1: localStorage.getItem("name1") || "Person 1",
  person2: localStorage.getItem("name2") || "Person 2",
};

function renderNames() {
  $("name1").value = names.person1;
  $("name2").value = names.person2;
  $("radio1").textContent = $("chip1").textContent = names.person1;
  $("radio2").textContent = $("chip2").textContent = names.person2;
}

["1", "2"].forEach((n) => {
  $("name" + n).addEventListener("input", (e) => {
    names["person" + n] = e.target.value || "Person " + n;
    localStorage.setItem("name" + n, names["person" + n]);
    renderNames();
    loadMovies();
  });
});

// ---------- Star rating ----------
function setRating(v) {
  rating = v;
  document.querySelectorAll("#stars span").forEach((s) =>
    s.classList.toggle("on", Number(s.dataset.v) <= v)
  );
}
document.querySelectorAll("#stars span").forEach((s) =>
  s.addEventListener("click", () => setRating(rating === Number(s.dataset.v) ? 0 : Number(s.dataset.v)))
);

// ---------- API helpers ----------
async function api(path, options = {}) {
  const res = await fetch(API_URL + path, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail ? JSON.stringify(err.detail) : res.statusText);
  }
  return res.json();
}

// ---------- READ ----------
async function loadMovies() {
  $("status").textContent = "Loading…";
  try {
    const query = currentFilter ? `?added_by=${currentFilter}` : "";
    const movies = await api("/movies" + query);
    $("status").textContent = `${movies.length} movie${movies.length === 1 ? "" : "s"}`;
    renderMovies(movies);
  } catch (e) {
    $("status").textContent = "Could not reach the backend. Is it running? (" + e.message + ")";
    $("movieList").innerHTML = "";
  }
}

function escapeHtml(str) {
  const d = document.createElement("div");
  d.textContent = str ?? "";
  return d.innerHTML;
}

function renderMovies(movies) {
  const list = $("movieList");
  if (!movies.length) {
    list.innerHTML = `<div class="empty">No movies yet — add your first favourite! 🍿</div>`;
    return;
  }
  list.innerHTML = movies
    .map((m) => {
      const meta = [m.genre, m.year].filter(Boolean).map(escapeHtml).join(" · ");
      const stars = m.rating ? "★".repeat(m.rating) + "☆".repeat(5 - m.rating) : "";
      return `
      <article class="movie ${m.added_by}">
        <span class="badge">${escapeHtml(names[m.added_by])}'s pick</span>
        <h3>${escapeHtml(m.title)}</h3>
        ${meta ? `<div class="meta">${meta}</div>` : ""}
        ${stars ? `<div class="rating">${stars}</div>` : ""}
        ${m.notes ? `<p class="notes">“${escapeHtml(m.notes)}”</p>` : ""}
        <div class="card-actions">
          <button onclick="editMovie(${m.id})">✏️ Edit</button>
          <button class="del" onclick="deleteMovie(${m.id})">🗑 Delete</button>
        </div>
      </article>`;
    })
    .join("");
}

// ---------- CREATE / UPDATE ----------
$("movieForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const id = $("movieId").value;
  const body = {
    added_by: document.querySelector('input[name="added_by"]:checked').value,
    title: $("title").value.trim(),
    genre: $("genre").value.trim() || null,
    year: $("year").value ? Number($("year").value) : null,
    rating: rating || null,
    notes: $("notes").value.trim() || null,
  };
  try {
    if (id) {
      await api(`/movies/${id}`, { method: "PUT", body: JSON.stringify(body) });
    } else {
      await api("/movies", { method: "POST", body: JSON.stringify(body) });
    }
    resetForm();
    loadMovies();
  } catch (err) {
    alert("Save failed: " + err.message);
  }
});

async function editMovie(id) {
  const m = await api(`/movies/${id}`);
  $("movieId").value = m.id;
  document.querySelector(`input[name="added_by"][value="${m.added_by}"]`).checked = true;
  $("title").value = m.title;
  $("genre").value = m.genre || "";
  $("year").value = m.year || "";
  $("notes").value = m.notes || "";
  setRating(m.rating || 0);
  $("formTitle").textContent = "Edit movie";
  $("submitBtn").textContent = "Save changes";
  $("cancelBtn").classList.remove("hidden");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function resetForm() {
  $("movieForm").reset();
  $("movieId").value = "";
  setRating(0);
  $("formTitle").textContent = "Add a movie";
  $("submitBtn").textContent = "Add movie";
  $("cancelBtn").classList.add("hidden");
}
$("cancelBtn").addEventListener("click", resetForm);

// ---------- DELETE ----------
async function deleteMovie(id) {
  if (!confirm("Delete this movie?")) return;
  try {
    await api(`/movies/${id}`, { method: "DELETE" });
    loadMovies();
  } catch (err) {
    alert("Delete failed: " + err.message);
  }
}

// ---------- Filters ----------
document.querySelectorAll(".chip").forEach((chip) =>
  chip.addEventListener("click", () => {
    document.querySelectorAll(".chip").forEach((c) => c.classList.remove("active"));
    chip.classList.add("active");
    currentFilter = chip.dataset.filter;
    loadMovies();
  })
);

renderNames();
loadMovies();
