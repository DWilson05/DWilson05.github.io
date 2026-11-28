"use strict";

const storageKey = "home-portal.secret-santa.profiles";
const group = document.querySelector("#group");
const grid = document.querySelector("#profiles");
const emptyState = document.querySelector("#empty-state");
const addButton = document.querySelector("#add-person");
const profileView = document.querySelector("#profile");
const profileName = document.querySelector("#profile-name");
const profileAvatar = document.querySelector("#profile-avatar");
const profileBio = document.querySelector("#profile-bio");
const editButton = document.querySelector("#edit-profile");
const dialog = document.querySelector("#profile-dialog");
const form = document.querySelector("#profile-form");
const nameInput = document.querySelector("#display-name");
const bioInput = document.querySelector("#bio");
const saveError = document.querySelector("#save-error");
const saveButton = document.querySelector("#save-profile");
const interests = document.querySelector("#interest-options");
const customCategory = document.querySelector("#custom-category");
const categoryError = document.querySelector("#category-error");
const ideaEditors = document.querySelector("#idea-editors");
const addIdea = document.querySelector("#add-idea");
const preferences = document.querySelector("#gift-preferences");
const drawPanel = document.querySelector("#draw-panel");
const drawStatus = document.querySelector("#draw-status");
const drawError = document.querySelector("#draw-error");
const openAssignments = document.querySelector("#open-assignments");
const assignmentDialog = document.querySelector("#assignment-dialog");
const revealForm = document.querySelector("#reveal-form");
const giver = document.querySelector("#giver");
const assignmentResult = document.querySelector("#assignment-result");
const recipientName = document.querySelector("#recipient-name");
const recipientDetails = document.querySelector("#recipient-details");
const recipientPreferences = document.querySelector("#recipient-preferences");
const removeError = document.querySelector("#remove-error");
const defaultCategories = ["Books", "Food & Drinks", "Clothing", "Tech", "Hobbies"];
const uploads = new WeakMap();
let categories = [];
let state;
let editingId = null;

function loadState() {
  const saved = JSON.parse(localStorage.getItem(storageKey) ?? "[]");
  return Array.isArray(saved) ? { profiles: saved, draw: null } : saved;
}

function saveState(updated) {
  localStorage.setItem(storageKey, JSON.stringify(updated));
  state = updated;
}

function initials(name) {
  const words = name.split(/\s+/);
  const ends = words.length > 1 ? [words[0], words.at(-1)] : words;
  return ends.map((word) => Array.from(word)[0]).join("").toLocaleUpperCase();
}

function renderGrid() {
  grid.replaceChildren();
  for (const profile of state.profiles) {
    const item = document.createElement("li");
    const link = document.createElement("a");
    link.className = "profile-card";
    link.href = "#profile-" + profile.id;

    const avatar = document.createElement("span");
    avatar.className = "avatar";
    avatar.setAttribute("aria-hidden", "true");
    avatar.textContent = initials(profile.name);

    const name = document.createElement("span");
    name.className = "card-name";
    name.textContent = profile.name;
    link.append(avatar, name);
    item.append(link);
    grid.append(item);
  }
  grid.hidden = state.profiles.length === 0;
  emptyState.hidden = state.profiles.length > 0;
  renderDraw();
}

function currentProfile() {
  return state.profiles.find(({ id }) => location.hash === "#profile-" + id);
}

function renderDraw() {
  const canDraw = state.profiles.length >= 2;
  const hasAssignments = Boolean(state.draw?.assignments);
  drawPanel.hidden = !canDraw && !state.draw;
  document.querySelector("#draw-names").hidden = !canDraw;
  openAssignments.hidden = !hasAssignments;
  drawError.hidden = true;

  if (hasAssignments) {
    drawStatus.textContent = "Draw saved. Your group can now reveal their assignments.";
  } else if (state.draw) {
    drawStatus.textContent = canDraw
      ? "The participant list changed. Draw names again to get new assignments."
      : "The participant list changed. You need at least two participants to draw again.";
  } else {
    drawStatus.textContent = "";
  }
}

function drawNames() {
  try {
    const latest = loadState();
    const ids = latest.profiles.map(({ id }) => id);
    if (ids.length < 2) {
      state = latest;
      renderGrid();
      return;
    }
    if (latest.draw && !window.confirm("Replace the previous Secret Santa draw? Everyone will need to check their new assignment.")) return;

    // Rejection sampling keeps all permutations without self-matches equally likely.
    const recipients = [...ids];
    do {
      for (let index = recipients.length - 1; index > 0; index--) {
        const other = Math.floor(Math.random() * (index + 1));
        [recipients[index], recipients[other]] = [recipients[other], recipients[index]];
      }
    } while (recipients.some((recipient, index) => recipient === ids[index]));

    const assignments = ids.map((id, index) => [id, recipients[index]]);
    saveState({ ...latest, draw: { assignments } });
    renderGrid();
  } catch {
    drawError.textContent = "Could not save the draw in this browser. Try again.";
    drawError.hidden = false;
  }
}

function hideAssignment() {
  assignmentResult.hidden = true;
  recipientName.textContent = "";
  recipientPreferences.replaceChildren();
  recipientDetails.open = false;
  giver.value = "";
  revealForm.hidden = false;
}

function showAssignments() {
  if (!state.draw?.assignments) return;
  giver.replaceChildren(new Option("Choose your name", ""));
  const counts = new Map();
  for (const { name } of state.profiles) counts.set(name, (counts.get(name) ?? 0) + 1);
  const occurrences = new Map();
  for (const { id, name } of state.profiles) {
    const occurrence = (occurrences.get(name) ?? 0) + 1;
    occurrences.set(name, occurrence);
    const label = counts.get(name) > 1 ? name + " (" + occurrence + ")" : name;
    giver.add(new Option(label, id));
  }
  hideAssignment();
  assignmentDialog.showModal();
}

function revealAssignment(event) {
  event.preventDefault();
  const pair = state.draw?.assignments?.find(([id]) => id === giver.value);
  const recipient = state.profiles.find(({ id }) => id === pair?.[1]);
  if (!recipient) return;
  recipientName.textContent = recipient.name;
  renderPreferences(recipient, recipientPreferences);
  revealForm.hidden = true;
  assignmentResult.hidden = false;
  recipientName.focus();
}

function removeProfile() {
  const profile = currentProfile();
  if (!profile || !window.confirm("Remove " + profile.name + " from your group? Any existing draw will need to be redone.")) return;
  try {
    const latest = loadState();
    saveState({
      profiles: latest.profiles.filter(({ id }) => id !== profile.id),
      draw: latest.draw ? { assignments: null } : null
    });
  } catch {
    removeError.textContent = "Could not remove the participant in this browser. Try again.";
    removeError.hidden = false;
    return;
  }
  renderGrid();
  location.hash = "group";
}

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function webUrl(value) {
  if (!value) return "";
  try {
    const url = new URL(value);
    return ["https:", "http:"].includes(url.protocol) ? url.href : "";
  } catch {
    return "";
  }
}

function renderPicture(frame, source) {
  const placeholder = element("span", "No picture", "picture-placeholder");
  frame.replaceChildren(placeholder);
  const url = /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(source) ? source : webUrl(source);
  if (!url) return;

  const image = element("img");
  image.alt = "";
  image.referrerPolicy = "no-referrer";
  image.addEventListener("load", () => {
    image.hidden = false;
    placeholder.hidden = true;
  }, { once: true });
  image.addEventListener("error", () => image.remove(), { once: true });
  image.hidden = true;
  frame.append(image);
  image.src = url;
}

function renderPreferences(profile, container) {
  const selected = profile.interests ?? [];
  const ideas = profile.ideas ?? [];
  container.replaceChildren();
  if (!selected.length && !ideas.length) {
    container.append(element("p", "No gift preferences yet."));
    return;
  }

  if (selected.length) {
    const list = element("ul", "", "interest-list");
    list.setAttribute("aria-label", "Gift interests");
    for (const category of selected) list.append(element("li", category));
    container.append(list);
  }

  const groups = new Map();
  for (const idea of ideas) {
    if (!groups.has(idea.category)) groups.set(idea.category, []);
    groups.get(idea.category).push(idea);
  }
  for (const [category, items] of groups) {
    const section = element("section", "", "gift-group");
    const list = element("ul", "", "gift-grid");
    for (const idea of items) {
      const card = element("li", "", "gift-card");
      const picture = element("div", "", "gift-media");
      renderPicture(picture, idea.picture);
      const details = element("div", "", "gift-details");
      details.append(element("h5", idea.name));
      if (idea.notes) details.append(element("p", idea.notes));
      const url = webUrl(idea.link);
      if (url) {
        const link = element("a", "Product link");
        link.href = url;
        details.append(link);
      }
      card.append(picture, details);
      list.append(card);
    }
    section.append(element("h4", category), list);
    container.append(section);
  }
}

function renderView(moveFocus = false) {
  const profile = currentProfile();
  group.hidden = Boolean(profile);
  profileView.hidden = !profile;

  if (profile) {
    profileName.textContent = profile.name;
    profileAvatar.textContent = initials(profile.name);
    profileBio.textContent = profile.bio || "No bio added yet.";
    renderPreferences(profile, preferences);
    removeError.hidden = true;
  }
  if (moveFocus) {
    const heading = profile ? profileName : document.querySelector("#people-title");
    heading.focus();
  }
}

function addInterest(category, checked) {
  const label = element("label");
  const input = element("input");
  input.type = "checkbox";
  input.value = category;
  input.checked = checked;
  label.append(input, element("span", category));
  interests.append(label);
}

function addCustomCategory() {
  const name = customCategory.value.trim().replace(/\s+/g, " ");
  if (!name) {
    categoryError.hidden = false;
    customCategory.focus();
    return;
  }
  const existing = Array.from(interests.querySelectorAll("input"))
    .find((input) => input.value.toLowerCase() === name.toLowerCase());
  if (existing) {
    existing.checked = true;
  } else {
    categories.push(name);
    addInterest(name, true);
    for (const select of ideaEditors.querySelectorAll("select")) select.add(new Option(name, name));
  }
  customCategory.value = "";
  customCategory.focus();
}

async function resizeUpload(file) {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 5 * 1024 * 1024) {
    throw new Error("Choose a JPEG, PNG, or WebP image up to 5 MB.");
  }
  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1, 640 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d");
    context.fillStyle = "#fffdf7";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const picture = canvas.toDataURL("image/jpeg", 0.78);
    if (!picture.startsWith("data:image/jpeg;base64,")) throw new Error();
    return picture;
  } finally {
    bitmap.close();
  }
}

function updateSaveAvailability() {
  saveButton.disabled = Boolean(ideaEditors.querySelector('[aria-busy="true"]'));
}

function addIdeaEditor(idea = {}) {
  const editor = document.querySelector("#idea-template").content.firstElementChild.cloneNode(true);
  editor.dataset.id = idea.id ?? crypto.randomUUID();
  const name = editor.querySelector(".idea-name");
  const category = editor.querySelector(".idea-category");
  const imageUrl = editor.querySelector(".image-url");
  const imageFile = editor.querySelector(".image-file");
  const clear = editor.querySelector(".clear-picture");
  const imageError = editor.querySelector(".image-error");
  const frame = editor.querySelector(".gift-media");
  name.value = idea.name ?? "";
  editor.querySelector(".idea-notes").value = idea.notes ?? "";
  editor.querySelector(".idea-link").value = idea.link ?? "";
  category.add(new Option("Choose a category", ""));
  for (const option of categories) category.add(new Option(option, option));
  category.value = idea.category ?? "";
  if (idea.picture?.startsWith("data:")) uploads.set(editor, idea.picture);
  else imageUrl.value = idea.picture ?? "";

  function preview() {
    const picture = uploads.get(editor) || imageUrl.value.trim();
    renderPicture(frame, picture);
    clear.hidden = !picture;
  }

  imageUrl.addEventListener("input", () => {
    uploads.delete(editor);
    imageError.hidden = true;
    preview();
  });
  imageFile.addEventListener("change", async () => {
    const file = imageFile.files[0];
    if (!file) return;
    editor.setAttribute("aria-busy", "true");
    imageUrl.disabled = imageFile.disabled = clear.disabled = true;
    imageError.hidden = true;
    updateSaveAvailability();
    try {
      uploads.set(editor, await resizeUpload(file));
      imageUrl.value = "";
      imageUrl.setCustomValidity("");
      preview();
    } catch (error) {
      imageError.textContent = "Could not save this picture. " + (error.message.startsWith("Choose")
        ? error.message : "Try another image.");
      imageError.hidden = false;
    } finally {
      imageFile.value = "";
      imageUrl.disabled = imageFile.disabled = clear.disabled = false;
      editor.removeAttribute("aria-busy");
      updateSaveAvailability();
    }
  });
  clear.addEventListener("click", () => {
    imageUrl.value = "";
    imageUrl.setCustomValidity("");
    uploads.delete(editor);
    imageError.hidden = true;
    preview();
    imageUrl.focus();
  });
  editor.querySelector(".remove-idea").addEventListener("click", () => {
    editor.remove();
    updateSaveAvailability();
    addIdea.focus();
  });
  for (const field of [name, imageUrl, editor.querySelector(".idea-link")]) {
    field.addEventListener("input", () => field.setCustomValidity(""));
  }
  preview();
  ideaEditors.append(editor);
  return name;
}

function collectIdeas() {
  const ideas = [];
  for (const editor of ideaEditors.children) {
    const nameInput = editor.querySelector(".idea-name");
    const linkInput = editor.querySelector(".idea-link");
    const imageInput = editor.querySelector(".image-url");
    const name = nameInput.value.trim();
    const link = webUrl(linkInput.value.trim());
    const image = webUrl(imageInput.value.trim());
    nameInput.setCustomValidity(name ? "" : "Enter a gift idea name.");
    linkInput.setCustomValidity(!linkInput.value || link ? "" : "Enter an HTTP or HTTPS product link.");
    imageInput.setCustomValidity(!imageInput.value || image ? "" : "Enter an HTTP or HTTPS image URL.");
    ideas.push({
      id: editor.dataset.id,
      name,
      category: editor.querySelector(".idea-category").value,
      notes: editor.querySelector(".idea-notes").value.trim(),
      link,
      picture: uploads.get(editor) || image
    });
  }
  return form.reportValidity() ? ideas : null;
}

function openForm(profile) {
  editingId = profile?.id ?? null;
  const title = profile ? "Edit profile" : "Create profile";
  document.querySelector("#form-title").textContent = title;
  saveButton.textContent = profile ? "Save changes" : title;
  nameInput.value = profile?.name ?? "";
  bioInput.value = profile?.bio ?? "";
  nameInput.setCustomValidity("");
  customCategory.value = "";
  categoryError.hidden = true;
  interests.replaceChildren();
  ideaEditors.replaceChildren();
  const ideas = profile?.ideas ?? [];
  const selected = profile?.interests ?? [];
  categories = [...new Set([...defaultCategories, ...(profile?.customCategories ?? []), ...selected,
    ...ideas.map(({ category }) => category)])];
  for (const category of categories) addInterest(category, selected.includes(category));
  for (const idea of ideas) addIdeaEditor(idea);
  updateSaveAvailability();
  saveError.hidden = true;
  dialog.showModal();
}

function saveProfile(event) {
  event.preventDefault();
  if (saveButton.disabled) return;
  const name = nameInput.value.trim();
  if (!name) {
    nameInput.setCustomValidity("Enter a display name.");
    nameInput.reportValidity();
    return;
  }

  const ideas = collectIdeas();
  if (!ideas) return;
  try {
    const latest = loadState();
    const profile = {
      id: editingId ?? crypto.randomUUID(),
      name,
      bio: bioInput.value.trim(),
      interests: Array.from(interests.querySelectorAll("input:checked"), (input) => input.value),
      customCategories: categories.filter((category) => !defaultCategories.includes(category)),
      ideas
    };
    const updated = editingId
      ? latest.profiles.map((entry) => entry.id === editingId ? profile : entry)
      : [...latest.profiles, profile];

    if (editingId && !updated.includes(profile)) {
      saveError.textContent = "This participant was removed in another tab.";
      saveError.hidden = false;
      return;
    }
    saveState({ profiles: updated, draw: editingId || !latest.draw ? latest.draw : { assignments: null } });
  } catch (error) {
    saveError.textContent = error.name === "QuotaExceededError"
      ? "Browser storage is full. Remove an uploaded picture or use an image URL, then try again."
      : "Could not save the profile in this browser. Try again.";
    saveError.hidden = false;
    saveError.scrollIntoView({ block: "nearest" });
    return;
  }

  dialog.close();
  renderGrid();
  renderView();
}

try {
  state = loadState();
  renderGrid();
  renderView();
  addButton.disabled = false;
  addButton.addEventListener("click", () => openForm());
  editButton.addEventListener("click", () => openForm(currentProfile()));
  document.querySelector("#remove-profile").addEventListener("click", removeProfile);
  document.querySelector("#draw-names").addEventListener("click", drawNames);
  openAssignments.addEventListener("click", showAssignments);
  revealForm.addEventListener("submit", revealAssignment);
  document.querySelector("#hide-assignment").addEventListener("click", () => {
    hideAssignment();
    giver.focus();
  });
  document.querySelector("#close-assignments").addEventListener("click", () => assignmentDialog.close());
  assignmentDialog.addEventListener("close", hideAssignment);
  document.querySelector("#cancel").addEventListener("click", () => dialog.close());
  nameInput.addEventListener("input", () => nameInput.setCustomValidity(""));
  customCategory.addEventListener("input", () => { categoryError.hidden = true; });
  customCategory.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" || event.isComposing) return;
    event.preventDefault();
    addCustomCategory();
  });
  document.querySelector("#add-category").addEventListener("click", addCustomCategory);
  addIdea.addEventListener("click", () => addIdeaEditor().focus());
  form.addEventListener("submit", saveProfile);
  window.addEventListener("hashchange", () => renderView(true));
  window.addEventListener("storage", (event) => {
    if (event.storageArea !== localStorage || (event.key !== storageKey && event.key !== null)) return;
    if (assignmentDialog.open) assignmentDialog.close();
    state = loadState();
    renderGrid();
    renderView();
  });
} catch {
  emptyState.hidden = true;
  const loadError = document.querySelector("#load-error");
  loadError.textContent = "Could not load profiles from this browser.";
  loadError.hidden = false;
}
