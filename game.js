"use strict";

const width = 1536;
const height = 1024;
const scene = document.querySelector("#scene");
const bailey = document.querySelector("#bailey");
const prompt = document.querySelector("#prompt");
const approach = document.querySelector("#approach");
const progress = document.querySelector("#progress");
const message = document.querySelector("#message");
const celebration = document.querySelector("#celebration");
const search = document.querySelector("#search");
const again = document.querySelector("#again");
const huntControls = document.querySelector("#hunt-controls");
const picnicFooter = document.querySelector("#picnic-footer");

const spots = [
  { name: "Fridge", clue: "in the fridge", x: 438, y: 465 },
  { name: "Curtain", clue: "behind the curtain", x: 655, y: 447 },
  { name: "Wardrobe", clue: "inside the wardrobe", x: 1120, y: 502 },
  { name: "Bed", clue: "under the bed", x: 1090, y: 727 },
  { name: "Fruit bowl", clue: "in the fruit bowl", x: 363, y: 594 },
  { name: "Fireplace", clue: "beside the fireplace", x: 421, y: 829 },
  { name: "Rug", clue: "under the rug", x: 760, y: 673 },
  { name: "Teapot", clue: "inside the teapot", x: 544, y: 524, sprite: ["teapot", 527, 482, 102, 31, 18] },
  { name: "Yarn basket", clue: "under the yarn", x: 555, y: 763, sprite: ["basket", 510, 746, 110, 37, 18] },
  { name: "Fern", clue: "behind the fern", x: 1050, y: 495, sprite: ["fern", 1096, 455, 124, 34, 18] },
  { name: "Storybooks", clue: "between the storybooks", x: 916, y: 476, sprite: ["books", 921, 430, 102, 34, 17] },
  { name: "Potion pot", clue: "in the potion pot", x: 1025, y: 872, sprite: ["cauldron", 1082, 879, 118, 37, 21] }
];

const directions = {
  ArrowLeft: [-1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
  ArrowRight: [1, 0]
};
const held = new Map();
const found = new Set();
const markers = [];
const player = { x: 766, y: 900 };
let lastFrame = 0;
let wasWalking = false;

function place(element, x, y) {
  element.style.left = (x / width) * 100 + "%";
  element.style.top = (y / height) * 100 + "%";
}

for (const spot of spots) {
  if (!spot.sprite) continue;
  const [name, x, y, size] = spot.sprite;
  const image = document.createElement("img");
  image.className = "prop";
  image.src = "art/" + name + ".webp";
  image.alt = "";
  image.draggable = false;
  image.style.width = (size / width) * 100 + "%";
  image.style.zIndex = Math.round(y);
  place(image, x, y);
  scene.append(image);
}

function walkable(x, y) {
  if (y < 420 || y > 930 || x < 333 || x > 1210) return false;
  if (y < 548 && (x < 401 || x > 1160)) return false;
  if (y >= 548 && y < 705 && x < 341) return false;
  if (y >= 710 && x < 392) return false;
  if (y >= 543 && y < 817 && x > 1137) return false;
  if (y >= 817 && x > 1180) return false;
  return !spots.some(({ sprite }) => {
    if (!sprite) return false;
    const [, px, py, , halfWidth, halfDepth] = sprite;
    return Math.abs(x - px) < halfWidth && Math.abs(y - py) < halfDepth;
  });
}

function move(dx, dy) {
  const oldX = player.x;
  const oldY = player.y;
  if (walkable(player.x + dx, player.y)) player.x += dx;
  if (walkable(player.x, player.y + dy)) player.y += dy;
  return oldX !== player.x || oldY !== player.y;
}

function nearestSpot() {
  let nearest = null;
  let distance = 78;
  for (const spot of spots) {
    const gap = Math.hypot(player.x - spot.x, player.y - spot.y);
    if (gap < distance) {
      nearest = spot;
      distance = gap;
    }
  }
  return nearest;
}

function paint(walking = false) {
  place(bailey, player.x, player.y);
  bailey.style.zIndex = Math.round(player.y);
  bailey.classList.toggle("walking", walking);
  const spot = nearestSpot();
  const visible = Boolean(spot) && celebration.hidden;
  prompt.hidden = !visible;
  approach.hidden = !visible;
  if (visible) {
    prompt.textContent = found.has(spot) ? spot.name + " · checked" : "S · " + spot.name;
    place(prompt, player.x, player.y - 138);
    place(approach, spot.x, spot.y);
  }
}

function startMove(direction, source) {
  if (!celebration.hidden || held.has(source)) return;
  const [x, y] = directions[direction];
  held.set(source, { x, y, since: performance.now() });
  paint(move(x * 20, y * 20));
}

function frame(time) {
  const seconds = Math.min((time - lastFrame) / 1000, 0.05);
  lastFrame = time;
  let x = 0;
  let y = 0;
  for (const direction of held.values()) {
    if (time - direction.since < 120) continue;
    x += direction.x;
    y += direction.y;
  }
  x = Math.sign(x);
  y = Math.sign(y);
  const length = Math.hypot(x, y);
  const walking = length > 0 && move(x * 330 * seconds / length, y * 330 * seconds / length);
  if (walking || wasWalking) paint(walking);
  wasWalking = walking;
  requestAnimationFrame(frame);
}

function look() {
  if (!celebration.hidden) return;
  const spot = nearestSpot();
  if (!spot) {
    message.textContent = "Walk a little closer to something you’d like to search.";
    return;
  }
  if (found.has(spot)) {
    message.textContent = "Bailey already checked here. Try another hiding spot.";
    return;
  }

  found.add(spot);
  progress.textContent = "🍓 " + found.size + " / " + spots.length;
  message.textContent = "Bailey found a strawberry " + spot.clue + "!";
  const marker = document.createElement("span");
  marker.className = "marker";
  marker.textContent = "🍓";
  marker.setAttribute("aria-hidden", "true");
  place(marker, spot.x, spot.y - 20);
  markers.push(marker);
  scene.append(marker);
  if (found.size === spots.length) {
    held.clear();
    celebration.hidden = false;
    huntControls.hidden = true;
    picnicFooter.hidden = false;
    again.focus({ preventScroll: true });
  }
  paint();
}

function reset() {
  held.clear();
  found.clear();
  markers.splice(0).forEach(marker => marker.remove());
  player.x = 766;
  player.y = 900;
  progress.textContent = "🍓 0 / " + spots.length;
  message.textContent = "Try the fridge. Bailey has a feeling about it.";
  celebration.hidden = true;
  huntControls.hidden = false;
  picnicFooter.hidden = true;
  paint();
}

window.addEventListener("keydown", event => {
  if (event.metaKey || event.ctrlKey || event.altKey) return;
  if (Object.hasOwn(directions, event.key)) {
    event.preventDefault();
    if (!event.repeat) startMove(event.key, event.key);
  } else if (event.key.toLowerCase() === "s" && !event.repeat) {
    event.preventDefault();
    look();
  }
});
window.addEventListener("keyup", event => held.delete(event.key));
window.addEventListener("blur", () => held.clear());
document.addEventListener("visibilitychange", () => {
  if (document.hidden) held.clear();
});

for (const button of document.querySelectorAll("[data-direction]")) {
  const direction = button.dataset.direction;
  button.addEventListener("pointerdown", event => {
    if (event.button !== 0) return;
    button.setPointerCapture(event.pointerId);
    startMove(direction, event.pointerId);
  });
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
    button.addEventListener(type, event => held.delete(event.pointerId));
  }
  button.addEventListener("click", event => {
    if (event.detail !== 0) return;
    startMove(direction, button);
    held.delete(button);
  });
}

search.addEventListener("click", look);
document.querySelector("#restart").addEventListener("click", reset);
again.addEventListener("click", () => {
  reset();
  search.focus();
});
paint();
requestAnimationFrame(frame);
