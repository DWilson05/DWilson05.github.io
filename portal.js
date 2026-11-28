"use strict";

const search = document.querySelector("#search");
const filters = document.querySelector(".filters");
const grid = document.querySelector("#grid");
const status = document.querySelector("#status");
const clear = document.querySelector("#clear");
let projects = [];

const projectIcons = {
  "Web Apps": ["web", "M3 9h18m-7-4 4-3 4 3M21 15H3m7 4-4 3-4-3"],
  "School Projects": ["school", "M8 3v4m8-4v4M8 17v4m8-4v4M3 8h4m-4 8h4m10-8h4m-4 8h4M7 7h10v10H7z M10 10h4v4h-4z"],
  "Write-ups": ["writing", "M6 3h8l4 4v14H6z M14 3v5h4m-9 4h6m-6 4h6"]
};

function projectIcon(category) {
  const [style, outline] = Object.hasOwn(projectIcons, category)
    ? projectIcons[category]
    : ["web", "M4 4h16v16H4z M9 9h6v6H9z"];
  const tile = element("div", "", "project-icon project-icon--" + style);
  tile.setAttribute("aria-hidden", "true");
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  const path = document.createElementNS(svg.namespaceURI, "path");
  path.setAttribute("d", outline);
  svg.append(path);
  tile.append(svg);
  return tile;
}

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function projectUrl(value) {
  try {
    const url = new URL(value, document.baseURI);
    return ["http:", "https:"].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
}

function projectCard(project) {
  const card = element("li", "", "card");
  const label = project.sample ? project.category + " · Sample" : project.category;
  card.append(
    projectIcon(project.category),
    element("p", label, "meta"),
    element("h3", project.title),
    element("p", project.description)
  );

  const tags = element("ul", "", "tags");
  for (const tag of project.tags) tags.append(element("li", tag));
  if (tags.childElementCount) card.append(tags);

  const links = element("div", "", "links");
  for (const [key, text] of [["demo", "Live Demo"], ["source", "Source Code"], ["writeup", "Write-up"]]) {
    if (!project[key]) continue;
    const url = projectUrl(project[key]);
    if (!url) continue;

    const link = element("a", text);
    link.href = url;
    link.setAttribute("aria-label", text + " for " + project.title);
    links.append(link);
  }
  if (links.childElementCount) card.append(links);
  return card;
}

function render() {
  const category = filters.querySelector(":checked").value;
  const query = search.value.trim().toLowerCase();
  const matches = projects.filter((project) => {
    const fields = [project.title, project.description, ...project.tags].join(" ").toLowerCase();
    return (!category || category === project.category) && fields.includes(query);
  });

  grid.replaceChildren(...matches.map(projectCard));
  clear.hidden = matches.length > 0 || (!query && !category);
  if (matches.length) {
    status.textContent = matches.length === 1 ? "1 project" : matches.length + " projects";
  } else {
    status.textContent = clear.hidden ? "No projects have been added yet." : "No projects match your search and filters.";
  }
}

async function loadProjects() {
  try {
    const response = await fetch("./data/projects.json");
    if (!response.ok) throw new Error("Project catalog unavailable");
    projects = await response.json();
    render();
    search.addEventListener("input", render);
    filters.addEventListener("change", render);
    clear.addEventListener("click", () => {
      search.value = "";
      filters.querySelector('[value=""]').checked = true;
      render();
      search.focus();
    });
  } catch (error) {
    status.textContent = "The project list couldn’t load. Refresh to try again.";
    console.error(error);
  }
}

loadProjects();
