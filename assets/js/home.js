const mast = document.querySelector(".mast");
const toggle = mast.querySelector(".toggle");
const links = mast.querySelector("nav");
function menu(open) {
  mast.classList.toggle("open", open);
  toggle.setAttribute("aria-expanded", String(open));
  document.querySelectorAll("main, footer, .intro, .scene, .brand, .hello, .skip")
    .forEach(el => el.inert = open);
  if (open) links.querySelector("a").focus();
  else toggle.focus({ preventScroll: true });
}
toggle.addEventListener("click", () => menu(!mast.classList.contains("open")));
links.addEventListener("click", () => {
  if (mast.classList.contains("open")) menu(false);
});
document.addEventListener("keydown", e => {
  if (e.key === "Escape" && mast.classList.contains("open")) menu(false);
});
matchMedia("(max-width: 900px)").addEventListener("change", () => {
  if (mast.classList.contains("open")) menu(false);
});

// Move from the photographer to the tram, then dissolve into the real street.
// Both crops use the same progress so scrolling upwards retraces the shot.
const cover = document.querySelector("#top");
const stage = cover.querySelector(".hero");
const canal = stage.querySelector(".frame img");
const dusk = stage.querySelector(".dusk");
const caption = stage.querySelector(".caption");
const ease = n => {
  const t = Math.max(0, Math.min(1, n));
  return t * t * (3 - 2 * t);
};
let pending = false;
let shot;
function draw() {
  pending = false;
  if (!shot) return;
  const progress = Math.min(1, Math.max(0, window.scrollY / shot.distance));
  const move = ease(progress / .8);
  const photo = ease((progress - .69) / .24);
  const {x, y, zoom, endX, endY} = shot;
  const panX = x + (endX - x) * move;
  const panY = y + (endY - y) * move;
  canal.style.transform = `translate(${panX}px, ${panY}px) scale(${1 + zoom * move})`;
  canal.style.setProperty("--feather", 22 * (1 - ease((progress - .4) / .3)) + "%");
  dusk.style.opacity = photo;
  dusk.style.transform = `scale(${1 + .09 * (1 - ease((progress - .69) / .31))})`;
  caption.style.opacity = ease((progress - .84) / .15);
  stage.style.setProperty("--copy", 1 - ease(progress / .24));
  stage.style.setProperty("--veil", 1 - ease((progress - .07) / .4));
  stage.style.setProperty("--lift", -24 * ease(progress / .24) + "px");
  stage.classList.toggle("covered", progress >= .24);
}
function layout() {
  const width = stage.offsetWidth, height = stage.offsetHeight;
  const distance = cover.offsetHeight - height;
  if (distance < 1) {
    shot = null;
    stage.style.removeProperty("--copy");
    stage.style.removeProperty("--veil");
    stage.style.removeProperty("--lift");
    [canal, dusk, caption].forEach(el => el.removeAttribute("style"));
    stage.classList.remove("covered");
    return;
  }
  const narrow = width <= 900;
  const fullWidth = Math.max(width, height * 1.5);
  const startWidth = narrow ? Math.max(width, height) : fullWidth;
  const startHeight = startWidth / 1.5;
  // Anchor the first crop on the photographer and keep the tram in the final crop.
  canal.style.width = startWidth + "px";
  canal.style.height = startHeight + "px";
  canal.style.left = (width - startWidth) / 2 + "px";
  canal.style.top = (height - startHeight) / 2 + "px";
  shot = {
    distance,
    x: narrow ? (width - startWidth) * .28 : width * .09 - (fullWidth - width) * .34,
    y: (height - startHeight) / 2,
    endX: width * (narrow ? .06 : .035),
    endY: -height * (narrow ? .04 : .1),
    zoom: fullWidth / startWidth * (narrow ? 1.1 : 1.38) - 1
  };
  draw();
}
window.addEventListener("scroll", () => {
  if (!pending && shot && window.scrollY <= cover.offsetHeight) {
    pending = true;
    requestAnimationFrame(draw);
  }
}, { passive: true });
stage.addEventListener("focusin", e => {
  if (stage.classList.contains("covered") && e.target.matches(":focus-visible")) {
    window.scrollTo({top: 0, behavior: "instant"});
  }
});
const resize = new ResizeObserver(layout);
resize.observe(stage);
resize.observe(cover);
layout();

// Keep the original pictures and captions available even without scripting.
const viewer = document.querySelector(".viewer");
const photos = Array.from(document.querySelectorAll(".album img"));
const expand = document.querySelector(".expand");
// The second set has its own columns so opening it never reshuffles the first.
if (photos.length > 6) {
  const extra = document.createElement("div");
  extra.className = "album";
  extra.id = "more-photos";
  photos.slice(6).forEach(photo => extra.append(photo.closest("figure")));
  expand.before(extra);
  expand.hidden = false;
  expand.setAttribute("aria-controls", extra.id);
  function showExtra(open) {
    extra.hidden = !open;
    expand.setAttribute("aria-expanded", String(open));
    expand.textContent = open ? "Show fewer photos −" : "Show " + extra.childElementCount + " more photos +";
  }
  showExtra(false);
  expand.addEventListener("click", () => {
    showExtra(extra.hidden);
    if (extra.hidden) expand.scrollIntoView({block: "center"});
    else extra.querySelector("button").focus();
  });
}

let current = 0;
function showPhoto(index) {
  current = (index + photos.length) % photos.length;
  const photo = photos[current];
  const full = viewer.querySelector("img");
  full.alt = photo.alt;
  full.src = photo.src;
  full.srcset = photo.srcset;
  viewer.querySelector("span").textContent = (current + 1) + " / " + photos.length + " · " + photo.closest("figure").querySelector("figcaption").textContent;
}
photos.forEach((photo, index) => {
  const button = document.createElement("button");
  button.type = "button";
  button.setAttribute("aria-haspopup", "dialog");
  button.setAttribute("aria-label", "Enlarge photo: " + photo.alt);
  photo.before(button);
  button.append(photo);
  button.addEventListener("click", () => {
    showPhoto(index);
    viewer.showModal();
  });
});
viewer.querySelector(".close").onclick = () => viewer.close();
viewer.querySelector(".next").onclick = () => showPhoto(current + 1);
viewer.querySelector(".previous").onclick = () => showPhoto(current - 1);
viewer.addEventListener("keydown", e => {
  if (e.key === "ArrowLeft") showPhoto(current - 1);
  if (e.key === "ArrowRight") showPhoto(current + 1);
});
viewer.addEventListener("click", e => {
  if (e.target === viewer) viewer.close();
});
