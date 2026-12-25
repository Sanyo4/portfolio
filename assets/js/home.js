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

// Use the print's grid cell as the opening crop. Widen that crop as the
// reader scrolls, then dissolve into the real street photograph at dusk.
const cover = document.querySelector("#top");
const stage = cover.querySelector(".hero");
const printArea = cover.querySelector(".scene");
const frame = cover.querySelector(".frame");
const canal = frame.querySelector("img");
const dusk = frame.querySelector(".dusk");
const caption = frame.querySelector(".caption");
const motion = matchMedia("(prefers-reduced-motion: no-preference)");
const ease = n => {
  const t = Math.max(0, Math.min(1, n));
  return t * t * (3 - 2 * t);
};
let pending = false;
let crop;
function draw() {
  pending = false;
  if (!crop) return;
  const progress = Math.max(0, window.scrollY / crop.distance);
  const margin = 1 - ease(progress / .64);
  const photo = ease((progress - .55) / .33);
  const inset = crop.edges.map(edge => edge * margin + "px").join(" ");
  frame.style.clipPath = "inset(" + inset + ")";
  const scale = 1 + (crop.scale - 1) * margin;
  canal.style.transform = 'translate(' + crop.x * margin + 'px,' + crop.y * margin + 'px) scale(' + scale + ')';
  dusk.style.opacity = photo;
  caption.style.opacity = ease((progress - .75) / .2);
  stage.style.setProperty("--copy", 1 - ease(progress / .18));
  // Never let the moving image hide a keyboard target.
  stage.classList.toggle("covered", progress > .08);
}
function layout() {
  const width = stage.offsetWidth, height = stage.offsetHeight;
  const distance = cover.offsetHeight - height;
  if (distance < 1) {
    crop = null;
    stage.style.removeProperty("--copy");
    [frame, canal, dusk, caption].forEach(el => el.removeAttribute("style"));
    stage.classList.remove("covered");
    return;
  }
  const left = printArea.offsetLeft, top = printArea.offsetTop;
  const w = printArea.offsetWidth, h = printArea.offsetHeight;
  const scale = Math.max(w / 1.5, h) / Math.max(width / 1.5, height);
  const fullWidth = Math.max(width, height * 1.5);
  const imageWidth = fullWidth * scale;
  // Keep the whole landscape available even on a tall phone.
  canal.style.width = fullWidth + "px";
  canal.style.height = fullWidth / 1.5 + "px";
  canal.style.left = (width - fullWidth) / 2 + "px";
  canal.style.top = (height - fullWidth / 1.5) / 2 + "px";
  crop = {
    distance, scale,
    edges: [top, width - left - w, height - top - h, left],
    x: left + w / 2 - width / 2 - (imageWidth - w) * .31,
    y: top + h / 2 - height / 2
  };
  draw();
}
window.addEventListener("scroll", () => {
  if (!pending && crop && window.scrollY <= cover.offsetHeight) {
    pending = true;
    requestAnimationFrame(draw);
  }
}, { passive: true });
stage.addEventListener("focusin", e => {
  if (stage.classList.contains("covered") && e.target.matches(":focus-visible")) {
    window.scrollTo({top: 0, behavior: "instant"});
  }
});
motion.addEventListener("change", layout);
new ResizeObserver(layout).observe(printArea);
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
