/* ---------- Movie data ---------- */
// Builds an original SVG artwork as a data URL, so images never break.
// To use your own images, replace "poster" or "background" with an image URL.
function art(title, hue, wide) {
  const w = wide ? 1600 : 400, h = wide ? 900 : 600;
  const text = wide ? "" : title.split(" ").map((word, i) =>
    `<text x="200" y="${90 + i * 58}" fill="#fff" font-family="Impact,sans-serif" font-size="50" text-anchor="middle">${word.toUpperCase()}</text>`).join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
    <defs><linearGradient id="g" x2="0" y2="1"><stop stop-color="hsl(${hue},70%,12%)"/><stop offset="1" stop-color="hsl(${hue + 40},75%,45%)"/></linearGradient></defs>
    <rect width="${w}" height="${h}" fill="url(#g)"/>
    <circle cx="${w * 0.7}" cy="${h * 0.55}" r="${h * 0.23}" fill="hsl(${hue + 60},90%,65%)" opacity=".8"/>
    <path d="M0 ${h} L${w * 0.35} ${h * 0.6} L${w * 0.55} ${h * 0.82} L${w * 0.8} ${h * 0.65} L${w} ${h * 0.85} V${h}Z" fill="#08080c"/>${text}</svg>`;
  return "data:image/svg+xml," + encodeURIComponent(svg);
}

// [title, type, genres, rating, year, colour hue, description]
const movies = [
  ["Interstellar", "movie", "Sci-Fi Drama", 8.7, 2014, 210, "Explorers travel through a wormhole to find humanity a new home."],
  ["Inception", "movie", "Sci-Fi Action", 8.8, 2010, 190, "A thief who steals secrets from dreams is asked to plant an idea instead."],
  ["The Dark Knight", "movie", "Action Crime", 9.0, 2008, 225, "Batman faces the Joker, a criminal who wants to plunge Gotham into chaos."],
  ["Stranger Things", "tv", "Sci-Fi Horror", 8.7, 2016, 340, "A boy vanishes and his friends uncover secret experiments and a strange other world."],
  ["Wednesday", "tv", "Comedy Mystery", 8.0, 2022, 265, "Wednesday Addams investigates a string of mysteries at her new school."],
  ["Extraction", "movie", "Action Thriller", 6.8, 2020, 25, "A mercenary takes on a deadly mission to rescue a kidnapped boy."],
  ["The Adam Project", "movie", "Sci-Fi Comedy", 6.7, 2022, 170, "A time-travelling pilot teams up with his 12-year-old self."],
  ["Jumanji: Welcome to the Jungle", "movie", "Comedy Action", 6.9, 2017, 100, "Four teenagers are pulled into a video game and must play their way out."],
  ["Mad Max: Fury Road", "movie", "Action Sci-Fi", 8.1, 2015, 15, "A wild chase across a desert wasteland to escape a tyrant."],
  ["Free Guy", "movie", "Comedy Action", 7.1, 2021, 290, "A bank teller discovers he is a background character in a video game."],
  ["The Grand Budapest Hotel", "movie", "Comedy Drama", 8.1, 2014, 320, "A concierge and his lobby boy get caught up in a fight over a priceless painting."],
  ["Dark", "tv", "Sci-Fi Thriller", 8.7, 2017, 150, "A missing child exposes secrets that link four families across time."]
].map(([title, type, genre, rating, year, hue, description], i) => ({
  id: i + 1, title, type, genre, rating, year, description,
  poster: art(title, hue, false),
  background: art(title, hue, true)
}));

const categories = [
  ["Trending Now", m => m.year >= 2017],
  ["Popular on Reelix", m => [4, 2, 5, 8, 1, 6, 10].includes(m.id)],
  ["Action Movies", m => m.type === "movie" && m.genre.includes("Action")],
  ["Comedy Movies", m => m.type === "movie" && m.genre.includes("Comedy")],
  ["Sci-Fi Movies", m => m.type === "movie" && m.genre.includes("Sci-Fi")],
  ["Top Rated", m => m.rating >= 8]
];

/* ---------- State ---------- */
const $ = selector => document.querySelector(selector);
let view = "home";      // home, tv, movie or list
let category = "All";
let myList = loadList();
let current;            // movie shown in the modal
const featured = movies[0];

// Reads My List (an array of IDs) from localStorage
function loadList() {
  try { return JSON.parse(localStorage.getItem("reelixList")) || []; }
  catch { return []; }
}

// Adds or removes a movie from My List, then saves and redraws
function toggleList(id) {
  const saved = myList.includes(id);
  myList = saved ? myList.filter(x => x !== id) : [...myList, id];
  try { localStorage.setItem("reelixList", JSON.stringify(myList)); } catch {}
  toast(saved ? "Removed from My List" : "Added to My List");
  render();
}

// Shows a short message at the bottom of the screen
let toastTimer;
function toast(message) {
  $("#toast").textContent = message;
  $("#toast").classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $("#toast").classList.remove("show"), 1800);
}

/* ---------- Rendering ---------- */
// Creates one movie card with its hover details and buttons
function createCard(movie) {
  const card = document.createElement("article");
  const saved = myList.includes(movie.id);
  card.className = "card";
  card.tabIndex = 0;
  card.innerHTML = `
    <img src="${movie.poster}" alt="${movie.title} poster" loading="lazy">
    <div class="info">
      <h3>${movie.title}</h3>
      <small>★ ${movie.rating.toFixed(1)} &nbsp; ${movie.year}</small>
      <div class="extra">
        <span>${movie.genre}</span><br>
        <button data-act="play" aria-label="Play">▶</button>
        <button data-act="list" aria-label="${saved ? "Remove from" : "Add to"} My List">${saved ? "✓" : "+"}</button>
        <button data-act="info" aria-label="More info">ⓘ</button>
      </div>
    </div>`;
  card.addEventListener("click", e => {
    const action = e.target.dataset.act;
    if (action === "list") toggleList(movie.id);
    else openModal(movie, action === "play");
  });
  card.addEventListener("keydown", e => {
    if (e.key === "Enter" && e.target === card) openModal(movie, false);
  });
  return card;
}

// Creates a horizontally scrolling row with arrow buttons
function createRow(name, list) {
  const row = document.createElement("section");
  row.className = "row";
  row.innerHTML = `<h2>${name}</h2>
    <button class="arrow left" aria-label="Scroll left">‹</button>
    <div class="track"></div>
    <button class="arrow right" aria-label="Scroll right">›</button>`;
  const track = row.querySelector(".track");
  list.forEach(m => track.append(createCard(m)));
  row.querySelector(".left").onclick = () => track.scrollBy({ left: -track.clientWidth * 0.8 });
  row.querySelector(".right").onclick = () => track.scrollBy({ left: track.clientWidth * 0.8 });
  return row;
}

// Draws the page based on the search text, current view and category
function render() {
  const query = $("#search").value.trim().toLowerCase();
  const rows = $("#rows");
  const positions = [...rows.querySelectorAll(".track")].map(t => t.scrollLeft);
  rows.innerHTML = "";

  const results = movies.filter(m =>
    (view === "home" || (view === "list" ? myList.includes(m.id) : m.type === view)) &&
    (m.title + " " + m.genre).toLowerCase().includes(query));

  const browsing = !query && view !== "list";
  $("#hero").hidden = !browsing;
  $("#hero").style.display = browsing ? "" : "none";
  $("#filters").style.paddingTop = browsing ? "" : "8rem";

  if (browsing && category === "All") {
    categories.forEach(([name, test]) => {
      // TV view reuses the row rules but ignores the word "movie"
      const list = view === "tv"
        ? results.filter(m => test({ ...m, type: "movie" }))
        : results.filter(test);
      if (list.length) rows.append(createRow(view === "tv" ? name.replace("Movies", "Shows") : name, list));
    });
  } else {
    const list = results.filter(m => category === "All" || m.genre.includes(category));
    const title = document.createElement("h2");
    title.className = "empty";
    title.textContent = list.length
      ? (query ? `Results for “${query}”` : view === "list" ? "My List" : category)
      : view === "list" && !myList.length ? "Your list is empty. Press + on any title to save it." : "No titles match. Try another search or category.";
    const grid = document.createElement("div");
    grid.className = "grid";
    list.forEach(m => grid.append(createCard(m)));
    rows.append(title, grid);
  }

  // Keep each row where the user had scrolled it
  rows.querySelectorAll(".track").forEach((t, i) => {
    t.style.scrollBehavior = "auto";
    t.scrollLeft = positions[i] || 0;
    t.style.scrollBehavior = "";
  });
  $("#listCount").textContent = myList.length ? `(${myList.length})` : "";
  if (current) $("#mList").textContent = myList.includes(current.id) ? "✓ Remove from My List" : "+ Add to My List";
}

/* ---------- Modal ---------- */
// Opens the details window. If play is true, the demo trailer starts.
function openModal(movie, play) {
  current = movie;
  $("#mTitle").textContent = movie.title;
  $("#mMeta").textContent = `★ ${movie.rating.toFixed(1)} | ${movie.year} | ${movie.genre}`;
  $("#mDesc").textContent = movie.description;
  $("#mPlay").hidden = play;
  $("#media").innerHTML = play
    ? `<video controls autoplay muted playsinline poster="${movie.background}">
         <source src="https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4" type="video/mp4">
         <source src="https://www.w3schools.com/html/mov_bbb.mp4" type="video/mp4">
       </video>`
    : `<img src="${movie.background}" alt="">`;
  $("#mList").textContent = myList.includes(movie.id) ? "✓ Remove from My List" : "+ Add to My List";
  if (!$("#modal").open) $("#modal").showModal();
}

/* ---------- Events ---------- */
$("#mPlay").onclick = () => openModal(current, true);
$("#mList").onclick = () => toggleList(current.id);
$(".close").onclick = () => $("#modal").close();
$("#modal").addEventListener("close", () => $("#media").innerHTML = ""); // stops the video
$("#modal").onclick = e => { if (e.target === $("#modal")) $("#modal").close(); };
$("#search").addEventListener("input", render);
window.addEventListener("scroll", () => $("#navbar").classList.toggle("scrolled", scrollY > 40));

// Navigation: switch view and reset search and category
document.querySelectorAll("[data-view]").forEach(link => link.addEventListener("click", e => {
  e.preventDefault();
  view = link.dataset.view;
  $("#search").value = "";
  setCategory("All");
  document.querySelectorAll("nav button").forEach(b => b.classList.toggle("active", b.dataset.view === view));
  scrollTo({ top: 0 });
}));

// Category filter chips
function setCategory(name) {
  category = name;
  document.querySelectorAll("#filters button").forEach(b => b.classList.toggle("active", b.textContent === name));
  render();
}
["All", "Action", "Comedy", "Sci-Fi", "Drama", "Thriller"].forEach(name => {
  const chip = document.createElement("button");
  chip.textContent = name;
  chip.onclick = () => setCategory(name);
  $("#filters").append(chip);
});

/* ---------- Start ---------- */
$("#hero").style.backgroundImage =
  `linear-gradient(to top, #141414, transparent 45%), linear-gradient(to right, #000d, transparent 75%), url("${featured.background}")`;
$("#heroTitle").textContent = featured.title;
$("#heroMeta").textContent = `${featured.genre} | ${featured.year} | ★ ${featured.rating}`;
$("#heroDesc").textContent = featured.description;
$("#heroPlay").onclick = () => openModal(featured, true);
$("#heroInfo").onclick = () => openModal(featured, false);
setCategory("All");
