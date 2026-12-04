"use strict";

const byId = id => document.getElementById(id);
const maxBytes = 10 * 1024 * 1024;
const grid = byId("grid");
const statusBox = byId("status");
const viewer = byId("viewer");

// Store the original file so the gallery can be reopened on this device.
const database = new Promise(resolve => {
  try {
    const request = indexedDB.open("SnapZone", 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore("photos", { keyPath: "id", autoIncrement: true });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = request.onblocked = () => resolve(null);
  } catch {
    resolve(null);
  }
});

async function storage(mode, operation) {
  const db = await database;
  if (!db) throw new Error("Storage unavailable");
  return new Promise((resolve, reject) => {
    const transaction = db.transaction("photos", mode);
    const request = operation(transaction.objectStore("photos"));
    transaction.oncomplete = () => resolve(request.result);
    transaction.onabort = transaction.onerror = () => reject(transaction.error);
  });
}

function readPreview(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Could not read this file."));
    reader.readAsDataURL(file);
  });
}

async function validate(file) {
  if (!file.size) throw new Error("This file is empty.");
  if (file.size > maxBytes) throw new Error("Exceeds the 10 MiB limit.");
  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const startsWith = signature => signature.every((value, i) => bytes[i] === value);
  let type;
  if (startsWith([255,216,255])) type = "image/jpeg";
  if (startsWith([137,80,78,71,13,10,26,10])) type = "image/png";
  const header = String.fromCharCode(...bytes);
  if (header.startsWith("RIFF") && header.slice(8) === "WEBP") type = "image/webp";
  if (!type || (file.type && file.type !== type)) {
    throw new Error("Choose a valid JPEG, PNG or WebP image.");
  }
  return type;
}

function formatSize(bytes) {
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1048576) return (bytes / 1024).toFixed(1) + " KiB";
  return (bytes / 1048576).toFixed(2) + " MiB";
}

function showCard(photo, src) {
  const card = document.createElement("article");
  card.className = "card";
  const open = document.createElement("button");
  open.className = "open";
  open.setAttribute("aria-label", "View " + photo.name);
  const thumbnail = new Image();
  thumbnail.alt = "";
  thumbnail.loading = "lazy";
  thumbnail.src = src;
  open.append(thumbnail);
  const info = document.createElement("div");
  const name = document.createElement("h3");
  name.textContent = photo.name;
  const metadata = document.createElement("p");
  metadata.textContent = [photo.type.split("/")[1].toUpperCase(), formatSize(photo.file.size),
    photo.width + " × " + photo.height].join(" · ");
  info.append(name, metadata);
  open.onclick = () => {
    byId("full").src = src;
    byId("full").alt = photo.name;
    byId("caption").textContent = photo.name;
    byId("details").textContent = metadata.textContent;
    viewer.showModal();
  };
  card.append(open, info);
  grid.prepend(card);
  const count = grid.childElementCount;
  byId("count").textContent = count + (count === 1 ? " photo" : " photos");
  byId("empty").hidden = true;
}

async function restore() {
  try {
    const photos = await storage("readonly", store => store.getAll());
    for (const photo of photos) showCard(photo, URL.createObjectURL(photo.file));
  } catch {
    statusBox.textContent = "Device storage is unavailable. You can still preview photos in this tab.";
  }
}

async function addPhotos(files) {
  let added = 0;
  let unsaved = 0;
  const errors = [];
  for (const file of files) {
    statusBox.textContent = "Checking " + file.name + "…";
    try {
      const type = await validate(file);
      const src = await readPreview(file);
      const image = new Image();
      image.src = src;
      try { await image.decode(); }
      catch { throw new Error("The image is damaged or unreadable."); }
      const photo = { file, type, name: file.name, width: image.naturalWidth, height: image.naturalHeight };
      showCard(photo, src);
      added++;
      try { await storage("readwrite", store => store.add(photo)); }
      catch { unsaved++; }
    } catch (error) {
      errors.push(file.name + " — " + error.message);
    }
  }
  const summary = added + (added === 1 ? " photo added." : " photos added.");
  if (unsaved) errors.push(unsaved + " available only in this tab because device storage failed.");
  statusBox.textContent = [summary, ...errors].join("\n");
}

// Queue batches so quickly repeated selections keep their upload order.
let pending = restore();
function enqueue(fileList) {
  const files = Array.from(fileList);
  if (files.length) pending = pending.then(() => addPhotos(files));
}
for (const id of ["files", "camera"]) {
  byId(id).addEventListener("change", event => {
    enqueue(event.target.files);
    event.target.value = "";
  });
}

const drop = byId("drop");
drop.ondragover = event => {
  event.preventDefault();
  drop.classList.add("over");
};
drop.ondragleave = () => drop.classList.remove("over");
drop.ondrop = event => {
  event.preventDefault();
  drop.classList.remove("over");
  enqueue(event.dataTransfer.files);
};
