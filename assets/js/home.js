"use strict";

const root = document.documentElement;
const world = document.querySelector(".world");
const canvas = world.querySelector("canvas");
const ctx = canvas.getContext("2d", { alpha: false });
const glow = world.querySelector(".glow");
const scenes = Array.from(document.querySelectorAll(".scene"));
const dock = document.querySelector(".dock");
const motion = matchMedia("(prefers-reduced-motion: reduce)");
const narrow = matchMedia("(max-width: 720px) and (orientation: portrait), (max-aspect-ratio: 4/5)");
const clamp = (v, low = 0, high = 1) => Math.max(low, Math.min(high, v));
const mix = (a, b, t) => a + (b - a) * t;
function ease(a, b, value) {
  const t = clamp((value - a) / (b - a));
  return t * t * (3 - 2 * t);
}

let w, h, stops, frames, portrait, pending, moving, flight, active = -1;
const mast = document.querySelector(".mast");
const city = document.querySelector(".city");
const balcony = document.querySelector(".silhouette");
const closing = balcony.getContext("2d", { alpha: false });
const art = { forest: world.querySelector(".original") };
const ready = image => image?.complete && image.naturalWidth > 0;
// Both scenes share one foreground traced in the photograph's coordinates.
// Place its rail (y=1236) on the canal rail (y=855).
const pose = {left: 1006, top: 405, width: 486, height: 486 * 2000 / 1334};
let photographer, silhouette;
function preparePose() {
  if (photographer || !ready(art.pose) || !ready(art.mist)) return;
  photographer = document.createElement("canvas");
  photographer.width = 256;
  photographer.height = 384;
  photographer.getContext("2d").drawImage(art.pose, 0, 0, 256, 384);

  // Reuse the same pixels in shadow. The mug, fingers, curls and arms
  // therefore cannot drift relative to one another during the dissolve.
  silhouette = document.createElement("canvas");
  silhouette.width = 1024;
  silhouette.height = 1536;
  const layer = silhouette.getContext("2d");
  layer.imageSmoothingEnabled = false;
  layer.drawImage(photographer, 0, 0, 1024, 1536);
  layer.globalCompositeOperation = "source-in";
  layer.fillStyle = "#071416";
  layer.fillRect(0, 0, 1024, 1536);
  layer.globalCompositeOperation = "destination-over";
  layer.drawImage(art.mist, 0, 0, 1024, 1536);
}

function loadArt() {
  const files = {
    clearing: "clearing.webp", bank: "bank.webp", canal: "canal-city.webp",
    balcony: "balcony.jpg", mist: "balcony-mist.webp", pose: "photographer.svg"
  };
  for (const [name, file] of Object.entries(files)) {
    const image = art[name] = new Image();
    image.onload = schedule;
    image.onerror = layout;
    image.src = "assets/img/" + file;
  }
}
art.forest.addEventListener("load", schedule);
for (let i = 0; i < 22; i++) {
  const spark = document.createElement("i");
  spark.style.left = (i * 61 % 99) + "%";
  spark.style.top = (i * 29 % 93) + "%";
  spark.style.animationDelay = -i * .7 + "s";
  glow.append(spark);
}

// Project a point of interest in the artwork onto a point in the viewport.
function frame(zoom, x, y, screenX = .5, screenY = .5) {
  const width = Math.max(w, h * 1.5) * zoom;
  const height = width / 1.5;
  return [clamp(screenX * w - x * width, w - width, 0),
          clamp(screenY * h - y * height, h - height, 0), width, height];
}
function layout() {
  moving = !!ctx && !!closing && !motion.matches && !Object.values(art).some(img => img.complete && !img.naturalWidth);
  root.classList.toggle("moving", moving);
  if (moving && !art.canal) loadArt();
  if (!moving) flight = null;
  samples.clear();
  stops = scenes.map(scene => scene.offsetTop);
  if (moving) {
    w = world.clientWidth;
    h = world.clientHeight;
    const ratio = Math.min(1.6, devicePixelRatio, Math.sqrt(4000000 / (w * h)));
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.fillStyle = "#000";
    // Align the photographer's head with the balcony silhouette and keep
    // the same projection when drawing the city through the morning mist.
    const width = narrow.matches ? w : w * .55;
    const height = width * 2000 / 1334;
    const top = narrow.matches ? 0 : (balcony.parentElement.clientHeight - height) * .4;
    portrait = {left: w - width, top, width, height};
    // At the end of the camera move, the canal foreground fills exactly
    // the rectangle of the balcony photo, in both orientation layouts.
    const scale = width / pose.width;
    const farewell = [portrait.left - pose.left * scale, top - pose.top * scale,
      1536 * scale, 1024 * scale];

    // Canal, footbridge, rooftop gardens, red tram, photographer, farewell.
    const horizon = Math.max(h * .35, Math.min(h * .505, h - w / 1.5 - 74));
    city.style.setProperty("--horizon", horizon + "px");
    frames = narrow.matches ? [
      [0, horizon, w, w / 1.5], frame(1.55, .39, .50, .5, .2),
      frame(1.4, .81, .26, .5, .19), frame(2.32, .48, .69, .21, .28),
      frame(2.22, .806, .636, .5, .208), farewell
    ] : [
      frame(1, .5, .615), frame(1.82, .406, .5, .74, .51),
      frame(1.75, .76, .27, .25, .48), frame(1.88, .48, .69, .77, .73),
      frame(1.57, .806, .72, .76, .55), farewell
    ];
  }
  draw();
}

// Subdivide a fixed grid so the edges of each coarse pixel stay in place
// as its four smaller pixels appear. Both renditions use the same grid.
const samples = new Map();
function sample(image, columns, rows) {
  const key = (image.src || "silhouette") + ":" + columns;
  if (!samples.has(key)) {
    const layer = document.createElement("canvas");
    layer.width = columns;
    layer.height = rows;
    const brush = layer.getContext("2d");
    brush.imageSmoothingQuality = "high";
    brush.drawImage(image, 0, 0, columns, rows);
    samples.set(key, layer);
  }
  return samples.get(key);
}

// Run from 0 to 1 in the forest and from 1 to 0 on the balcony.
// Mix the two palettes continuously while the pixel size grows and recedes.
// Adjacent resolutions share one crop and the same illustration weight.
function pixelate(context, photo, illustration, rect, width, progress) {
  const columns = Math.min(256, Math.round(width / clamp(width / 144, 6, 10)));
  const rows = Math.round(columns * photo.naturalHeight / photo.naturalWidth);
  const steps = [0, 4, 2, 1];
  const phase = (1 - Math.abs(2 * progress - 1)) * (steps.length - 1);
  const step = Math.floor(phase);
  const ink = ease(.035, .965, progress);
  function layer(source, index, opacity) {
    if (!opacity) return;
    const scale = steps[index];
    const image = scale ? sample(source, columns * scale, rows * scale) : source;
    context.imageSmoothingEnabled = image === photo;
    context.globalAlpha = opacity;
    context.drawImage(image, ...rect);
  }
  context.save();
  const fraction = ease(0, 1, phase - step);
  if (ink < 1) {
    layer(photo, step, 1);
    layer(photo, step + 1, fraction);
  }
  // Source-over attenuates the preceding layer. Compensate to keep the
  // total weight of the drawing steady as the pixel grid changes.
  const next = ink * fraction;
  if (next < 1) layer(illustration, step, (ink - next) / (1 - next));
  layer(illustration, step + 1, next);
  context.restore();
}

// Silhouette traced in clearing.webp's native coordinates. The clean forest
// behind the subject and the closer figure move on different depth planes.
const figure = new Path2D("M748 321 L758 311 L748 282 L752 263 L769 249 L794 238 L815 244 L836 258 L844 286 L835 309 L822 305 L808 333 L833 345 L849 366 L862 424 L882 486 L863 497 L872 553 L878 585 L872 606 L849 617 L849 756 L835 888 L864 907 L846 916 L761 924 L757 899 L726 889 L719 773 L712 590 L682 581 L684 500 L662 482 L687 381 L695 360 L710 346Z");
function forest(p) {
  const change = clamp((p - .005) / .19);
  const reveal = ease(.2, .26, p);
  const travel = ease(.26, .615, p);
  // Arc around the right shoulder, then return towards the shaded bank.
  const x = .5 + .078 * Math.sin(travel * Math.PI) + .022 * travel;
  const y = mix(.5, .48, travel) - .072 * Math.sin(travel * Math.PI);
  const zoom = 1 / (1 - .88 * travel);
  const background = frame(zoom, x, y);
  if (reveal < 1) {
    pixelate(ctx, art.forest, art.clearing, background, background[2], change);
    if (!reveal) return;
  }
  ctx.imageSmoothingEnabled = false;
  // The clean plate only fills the pixels uncovered as the figure moves.
  ctx.globalAlpha = reveal;
  ctx.drawImage(art.bank, ...background);
  ctx.globalAlpha = 1;
  if (travel < .54) {
    const depth = travel * reveal;
    const scale = 1 / (1 - depth * 1.65);
    const [left, top, width] = frame(scale, x + .30 * depth, y);
    ctx.save();
    ctx.translate(left, top);
    ctx.scale(width / 1536, width / 1536);
    ctx.clip(figure);
    ctx.drawImage(art.clearing, 0, 0, 1536, 1024);
    ctx.restore();
  }
  ctx.globalAlpha = ease(.49, .59, p);
  ctx.fillRect(0, 0, w, h);
  ctx.globalAlpha = 1;
}

// The cave is a transition through shadow, with no new structures painted
// into the forest. The field of view opens from a point on the waterway.
function exitCave(p) {
  ctx.imageSmoothingEnabled = false;
  const t = ease(.59, .978, p);
  const start = narrow.matches
    ? [-w * .05, frames[0][1] - w * .03, 1.1 * w, 1.1 * w / 1.5]
    : frame(1.17, .49, .55);
  panorama(start.map((v, i) => mix(v, frames[0][i], ease(.68, .955, p))));
  const r = Math.hypot(w, h) * .8;
  const cy = narrow.matches ? frames[0][1] + w * .32 : h * .54;
  const edge = ctx.createRadialGradient(w / 2, cy, r * t * t, w / 2, cy, r * (t + .035));
  edge.addColorStop(0, "transparent");
  edge.addColorStop(1, "#000");
  ctx.save();
  ctx.fillStyle = edge;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
  ctx.globalAlpha = 1 - ease(.59, .714, p);
  ctx.fillRect(0, 0, w, h);
  ctx.globalAlpha = 1;
}

// Show the full wide composition on phones. Soft shadow extends beyond
// its edges until the camera has moved close enough to fill the viewport.
function panorama(rect) {
  const [x, y, width, height] = rect;
  const bottom = y + height;
  ctx.save();
  if (y > 0) {
    ctx.fillStyle = "#061b16";
    ctx.fillRect(0, 0, w, y + 1);
  }
  if (bottom < h) {
    ctx.fillStyle = "#08251f";
    ctx.fillRect(0, bottom - 1, w, h - bottom + 2);
  }
  ctx.drawImage(art.canal, ...rect);
  const k = width / 1536;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, width, height);
  ctx.clip();
  ctx.drawImage(photographer, x + pose.left * k, y + pose.top * k, pose.width * k, pose.height * k);
  ctx.restore();
  const soft = Math.min(height * .19, 75);
  if (y > -soft) {
    const forestEdge = ctx.createLinearGradient(0, y, 0, y + soft);
    forestEdge.addColorStop(0, "#061b16");
    forestEdge.addColorStop(1, "#061b1600");
    ctx.fillStyle = forestEdge;
    ctx.globalAlpha = clamp(1 + y / soft);
    ctx.fillRect(0, Math.floor(y) - 1, w, soft + 2);
  }
  if (bottom < h + soft) {
    const shade = ctx.createLinearGradient(0, bottom - soft, 0, bottom);
    shade.addColorStop(0, "#08251f00");
    shade.addColorStop(1, "#08251f");
    ctx.fillStyle = shade;
    ctx.globalAlpha = clamp(1 + (h - bottom) / soft);
    ctx.fillRect(0, bottom - soft, w, soft + 1);
  }
  ctx.restore();
}

function paint(position) {
  preparePose();
  const canalReady = ready(art.canal) && !!photographer;
  const loaded = position >= 1 ? canalReady :
    position > 0 && ready(art.forest) && ready(art.clearing) &&
    (position <= .2 || ready(art.bank)) &&
    (position <= .59 || canalReady);
  canvas.hidden = !loaded;
  glow.style.opacity = ease(.14, .3, position) - .85 * ease(.48, .58, position);
  if (!loaded) return;
  if (position < .59) return forest(position);
  if (position < 1) return exitCave(position);
  // A direct selection travels to the requested landmark in a single shot.
  if (flight) {
    const { from, to, t } = flight;
    const shot = frames[from].map((v, i) => mix(v, frames[to][i], t));
    shot[0] = clamp(shot[0] + w * .08 * Math.sin(t * Math.PI), w - shot[2], 0);
    ctx.imageSmoothingEnabled = false;
    panorama(shot);
    return;
  }
  const a = Math.min(Math.floor(position) - 1, frames.length - 2);
  const farewell = a === frames.length - 2;
  const t = farewell ? ease(.045, .25, position - a - 1) : ease(.1, .9, position - a - 1);
  ctx.imageSmoothingEnabled = false;
  const rect = frames[a].map((v, i) => mix(v, frames[a + 1][i], t));
  if (farewell) {
    panorama(rect);
    return;
  }
  // Rise over the rooftops, then dip down the waterway towards the tram.
  const arc = Math.sin(Math.PI * t);
  rect[0] = clamp(rect[0] + arc * w * (a % 2 ? -.09 : .09), w - rect[2], 0);
  rect[1] += arc * h * (a % 2 ? .09 : -.09);
  if (!narrow.matches || a > 0) rect[1] = clamp(rect[1], h - rect[3], 0);
  panorama(rect);
}

// Reveal the railing before the skyline. The mist follows the pixel grid.
const mist = document.createElement("canvas");
mist.width = 512;
mist.height = 768;
const sky = mist.getContext("2d");
function balconyScene(scene, progress) {
  const photo = moving ? clamp((progress - .61) / .36) : 1;
  scene.style.setProperty("--photo", ease(.24, .95, photo));
  balcony.hidden = progress <= .25 || photo === 1 || !ready(art.balcony) || !silhouette;
  if (balcony.hidden) return;

  pixelate(closing, art.balcony, silhouette,
    [0, 0, balcony.width, balcony.height], portrait.width, 1 - photo);
  if (progress >= .585) return;

  // Reproject the exact view underneath the balcony, then lift the fog.
  const {left, top, width, height} = portrait;
  sky.clearRect(0, 0, mist.width, mist.height);
  sky.save();
  sky.scale(mist.width / width, mist.height / height);
  sky.drawImage(canvas, -left, -top, w, h);
  sky.restore();

  const line = (.66 - .28 * ease(.25, .38, progress)
    - .62 * ease(.38, .615, progress)) * mist.height;
  const edge = sky.createLinearGradient(0, line - 160, 36, line + 160);
  edge.addColorStop(0, "#fff");
  edge.addColorStop(1, "transparent");
  sky.save();
  sky.globalCompositeOperation = "destination-in";
  sky.fillStyle = edge;
  sky.fillRect(0, 0, mist.width, mist.height);
  sky.restore();

  closing.save();
  closing.globalCompositeOperation = "overlay";
  closing.globalAlpha = .95 * (1 - ease(.35, .59, progress));
  closing.imageSmoothingEnabled = false;
  closing.drawImage(mist, 0, 0, balcony.width, balcony.height);
  closing.restore();
}

const labels = ["The forest","The canal","My story","Work","43 flights","Photography","Say hello"];
function setDock(index) {
  if (index === active) return;
  active = index;
  const previous = dock.querySelector(".prev");
  const next = dock.querySelector(".next");
  previous.href = index <= 1 ? "#top" : "#" + scenes[index - 1].id;
  previous.setAttribute("aria-label", "Back to " + labels[index - 1]);
  const last = index === scenes.length - 1;
  next.href = last ? "#top" : "#" + scenes[index + 1].id;
  next.textContent = last ? "Top ↑" : labels[index + 1] + " ↓";
  dock.querySelector(".overview").style.display = index === 1 ? "none" : "";
}
function draw() {
  pending = false;
  const scroll = Math.max(0, window.scrollY);
  const last = stops.length - 1;
  let from = 0;
  while (from < last && stops[from + 1] <= scroll) from++;
  const progress = from === last ? 0 : clamp((scroll - stops[from]) / (stops[from + 1] - stops[from]));
  const position = from + progress;
  const nearest = Math.round(position);
  const settled = Math.abs(nearest - position) < .32;
  mast.classList.toggle("paper", !narrow.matches && [2,4,5].includes(nearest) && settled);
  mast.classList.toggle("right", !narrow.matches && nearest === 3 && settled);
  dock.hidden = position < .97;
  if (!dock.hidden) setDock(Math.round(position));
  if (moving) paint(position);
  scenes.forEach((scene, i) => {
    // Preserve the extra height needed for zoomed text and short screens.
    const d = scroll - stops[i];
    const excess = Math.max(0, scene.firstElementChild.offsetHeight - innerHeight);
    const offset = d < 0 ? d : Math.max(0, d - excess);
    const distance = Math.abs(offset) / innerHeight;
    let show = 1 - ease(.18, .48, distance);
    if (i === 0) show = 1 - ease(0, .105, position);
    if (i === 1) {
      show = ease(.51, .67, position) * (1 - ease(1.1, 1.45, position));
      scene.style.setProperty("--lift", ease(1, 1.53, position));
    }
    if (i === last) {
      const farewell = position - last + 1;
      show = ease(.25, .425, farewell);
      balconyScene(scene, farewell);
    }
    if (flight && i === flight.to + 1) show = ease(.28, 1, flight.t);
    if (flight && i === 1 && flight.from === 0) {
      show = 1 - ease(0, .42, flight.t);
      scene.style.setProperty("--lift", flight.t);
    }
    if (!moving) show = 1;
    scene.classList.toggle("active", show > .36 && (i !== last || !moving || position > last - .28));
    scene.style.setProperty("--show", show);
    const pinned = i === last || i === 1 || (i === last - 1 && offset > 0);
    scene.style.setProperty("--shift", (pinned ? offset : i ? offset * .76 : 0) + "px");
  });
}
function schedule() {
  if (!pending) {
    pending = true;
    requestAnimationFrame(draw);
  }
}
root.classList.replace("no-js", "js");
window.addEventListener("scroll", schedule, {passive: true});
window.addEventListener("resize", layout);
motion.addEventListener("change", layout);
const resize = new ResizeObserver(layout);
scenes.forEach(scene => resize.observe(scene));
layout();

// Clicks can guide the camera. All wheel, touch and keyboard scrolling
// stays native and can interrupt a guided move at any time.
let guided;
function cancelGuide() {
  cancelAnimationFrame(guided);
  if (flight) {
    flight = null;
    schedule();
  }
}
for (const event of ["wheel", "touchstart", "pointerdown", "keydown", "popstate"]) {
  window.addEventListener(event, cancelGuide, {passive: true});
}
function visit(target, duration, direct) {
  cancelGuide();
  const start = scrollY;
  const destination = target.offsetTop;
  if (!moving) duration = 0;
  if (moving && direct && scrollY >= stops[1] - 2 && active >= 1 && active <= 5) {
    flight = {from: active - 1, to: scenes.indexOf(target) - 1, t: 0};
    duration = 780;
    window.scrollTo(0, destination);
  }
  const begin = performance.now();
  function step(now) {
    const time = duration ? clamp((now - begin) / duration) : 1;
    if (flight) {
      flight.t = ease(0, 1, time);
      if (time === 1) flight = null;
      draw();
    } else window.scrollTo(0, mix(start, destination, time));
    if (time < 1) guided = requestAnimationFrame(step);
    else {
      target.tabIndex = -1;
      target.focus({preventScroll: true});
    }
  }
  step(begin);
}
document.addEventListener("click", e => {
  const link = e.target.closest('a[href^="#"]');
  if (!link || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
  const target = document.getElementById(link.hash.slice(1));
  if (!target) return;
  e.preventDefault();
  link.closest("dialog")?.close();
  if (location.hash !== link.hash) history.pushState(null, "", link.hash);
  let duration = 0;
  if (link.classList.contains("enter")) duration = 4300;
  else if (link.matches(".next, .prev") && target.id !== "top") duration = target.id === "contact" ? 2900 : 810;
  visit(target, duration, link.matches(".places a, .overview"));
});
document.addEventListener("focusin", e => {
  const scene = e.target.closest(".scene");
  if (moving && scene && e.target !== scene && !scene.classList.contains("active")) {
    window.scrollTo(0, scene.offsetTop);
  }
});
document.querySelectorAll("[data-open]").forEach(button => {
  const dialog = document.getElementById(button.dataset.open);
  button.setAttribute("aria-haspopup", "dialog");
  button.setAttribute("aria-controls", dialog.id);
  button.addEventListener("click", () => {
    dialog.showModal();
    dialog.scrollTop = 0;
  });
});
document.querySelectorAll(".reader").forEach(dialog => {
  dialog.querySelector(".close").onclick = () => dialog.close();
  dialog.addEventListener("click", e => {
    if (e.target === dialog && e.clientX < dialog.getBoundingClientRect().left) dialog.close();
  });
});

const viewer = document.querySelector(".viewer");
const photos = Array.from(document.querySelectorAll(".album img"));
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
let startX;
viewer.addEventListener("touchstart", e => { startX = e.touches[0].clientX; }, {passive: true});
viewer.addEventListener("touchend", e => {
  const dx = e.changedTouches[0].clientX - startX;
  if (Math.abs(dx) > 55 && !e.touches.length) showPhoto(current - Math.sign(dx));
});
