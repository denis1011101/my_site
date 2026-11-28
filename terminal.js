const themeButton = document.querySelector(".theme-button");
const themeMeta = document.querySelector('meta[name="theme-color"]');
const themeKey = "portfolio-theme";

function setTheme(theme) {
  const light = theme === "light";
  document.documentElement.dataset.theme = theme;
  themeButton.setAttribute("aria-pressed", String(light));
  themeMeta.content = light ? "#f4eaf3" : "#120f19";

  try {
    localStorage.setItem(themeKey, theme);
  } catch {
    // The theme still works when storage is unavailable.
  }
}

try {
  if (localStorage.getItem(themeKey) === "light") {
    setTheme("light");
  }
} catch {
  // Use the default theme when storage is unavailable.
}

themeButton.addEventListener("click", () => {
  setTheme(document.documentElement.dataset.theme === "light" ? "dark" : "light");
});
themeButton.hidden = false;

const output = document.querySelector("#console-output");
const viewport = document.querySelector(".console-viewport");
const form = document.querySelector(".console-form");
const input = document.querySelector("#command");
const commandPrefix = document.querySelector("#command-prefix");
const commandSuggestion = document.querySelector("#command-suggestion");
const exitStatus = document.querySelector("#exit-status");
const history = [];
let historyPosition = 0;
let draft = "";
let suggestion = "";

const clock = document.querySelector("#local-clock");
const localTime = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Yekaterinburg",
});

function updateClock() {
  clock.dateTime = localTime.format(new Date());
  clock.textContent = clock.dateTime;
}

updateClock();
setInterval(updateClock, 10_000);

function element(tag, content, className) {
  const node = document.createElement(tag);
  node.append(content);
  if (className) {
    node.className = className;
  }
  return node;
}

function copyLink(selector) {
  const original = document.querySelector(selector);
  const link = element("a", original.textContent.trim());
  link.href = original.href;
  if (original.hasAttribute("download")) {
    link.download = original.download;
  }
  return link;
}

function sectionLink(id, label) {
  const link = element("a", label);
  link.href = `#${id}`;
  return element("p", link);
}

function list(items) {
  const result = document.createElement("ul");
  result.append(...items.map((item) => element("li", item)));
  return result;
}

const commands = new Map([
  ["help", { description: "List commands and shortcuts", run: showHelp }],
  ["whoami", { description: "About me", run: showBio }],
  ["ls", { description: "List workspace files · ls projects/", run: showFiles }],
  ["cat", { description: "Read a file · cat experience.log", run: readFile }],
  ["pwd", { description: "Show the current directory", run: () => [element("p", "/home/denis/portfolio")] }],
  ["projects", { description: "List projects", run: showProjects }],
  ["experience", { description: "Show work experience", run: showExperience }],
  ["stack", { description: "Show technologies", run: showStack }],
  ["contact", { description: "Show contact links", run: showContact }],
  ["cv", { description: "Get the CV as a PDF", run: showCV }],
  ["theme", { description: "Switch palette · theme light | dark", run: changeTheme }],
  ["date", { description: "Show local time in Yekaterinburg", run: showDate }],
  ["clear", { description: "Clear the terminal", run: clearTerminal }],
  ["home", { description: "Return to the welcome screen", run: showWelcome }],
  ["tennis", { description: "Serve a ball", run: serveBall }],
]);

const files = new Map([
  ["projects/", showProjects],
  ["experience.log", showExperience],
  ["stack.toml", showStack],
  ["contact.txt", showContact],
  ["cv.pdf", showCV],
]);
const pathCommands = new Set(["cat", "ls"]);

function showFiles(path) {
  const name = path.replace(/^\.\//, "");
  if (name === "" || name === ".") {
    return [element("p", [...files.keys()].join("  "))];
  }

  if (name === "projects" || name === "projects/") {
    return showProjects();
  }

  if (files.has(name)) {
    return [element("p", name)];
  }

  return [element("p", `ls: ${path}: No such file or directory`, "command-error")];
}

function readFile(path) {
  if (!path) {
    return [element("p", "Usage: cat FILE. Type ls to list the workspace files.", "command-error")];
  }

  const name = path.replace(/^\.\//, "");
  const file = files.get(name) ?? files.get(`${name}/`);
  if (file) {
    return file();
  }

  return [element("p", `cat: ${path}: No such file`, "command-error")];
}

function clearTerminal() {
  viewport.classList.add("is-cleared");
  output.replaceChildren();
  viewport.scrollTop = 0;
  return [];
}

function showWelcome() {
  viewport.classList.remove("is-cleared");
  viewport.scrollTop = 0;
  return [];
}

function showHelp() {
  const items = [...commands].map(([name, command]) => {
    const line = document.createDocumentFragment();
    line.append(element("code", name), ` — ${command.description}`);
    return line;
  });

  return [
    list(items),
    element("p", "↑ / ↓ history · Tab or → to complete · Ctrl+L to clear", "console-muted"),
  ];
}

function showBio() {
  return [
    element("p", document.querySelector("#intro-title").textContent.trim()),
    element("p", document.querySelector(".hero-role").textContent.trim()),
    element("p", document.querySelector("#bio").textContent.trim().replace(/\s+/g, " ")),
    element("p", document.querySelector(".hero-location").textContent.trim(), "console-muted"),
  ];
}

function showProjects() {
  const cards = document.querySelectorAll(".project");
  const items = Array.from(cards, (card) => {
    const action = card.querySelector(".project-link");
    const link = element("a", action.textContent.trim());
    link.href = action.href;
    const summary = card.querySelector(".project-summary").textContent;
    const line = document.createDocumentFragment();
    line.append(link, ` — ${summary}`);
    return line;
  });

  return [list(items), sectionLink("projects", "Project details")];
}

function showExperience() {
  const highlights = document.querySelectorAll("#experience [data-experience-highlight]");
  return [
    element("p", copyLink("#experience .group-company a")),
    element("p", document.querySelector("#experience .job-role").textContent),
    list(Array.from(highlights, (item) => item.textContent)),
    sectionLink("experience", "Work history"),
  ];
}

function showStack() {
  const groups = document.querySelectorAll("#skills .skill-group");
  const items = Array.from(groups, (group) => {
    const label = group.querySelector("h3").textContent;
    const technologies = group.querySelector("p").textContent;
    const line = document.createDocumentFragment();
    line.append(element("strong", label), ` — ${technologies}`);
    return line;
  });

  return [list(items), sectionLink("skills", "Full skills list")];
}

function showContact() {
  const profiles = [...document.querySelectorAll("#contact-links a")].map((profile) => profile.cloneNode(true));
  return [list([
    copyLink("#contact-email"),
    ...profiles,
  ])];
}

function showCV() {
  const link = copyLink("#cv-download");
  link.textContent = "Download CV (PDF)";
  return [element("p", link)];
}

function changeTheme(argument) {
  const current = document.documentElement.dataset.theme || "dark";
  const theme = argument.toLowerCase() || (current === "light" ? "dark" : "light");
  if (!["dark", "light"].includes(theme)) {
    return [element("p", `Theme: ${current}. Use theme light or theme dark.`, "command-error")];
  }

  setTheme(theme);
  return [element("p", `Theme set to ${theme}.`)];
}

function showDate() {
  const time = new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Yekaterinburg",
  }).format(new Date());

  return [element("p", `${time} · Yekaterinburg (UTC+5)`)];
}

function serveBall() {
  const court = [
    "+-------------------+",
    "|        |          |",
    "|   o    |          |",
    "|        |          |",
    "+-------------------+",
  ].join("\n");

  const drawing = element("pre", court);
  drawing.setAttribute("aria-hidden", "true");
  const message = element("p", "First serve. Find a court on ");
  message.append(copyLink(".project-link"), ".");
  return [drawing, message];
}

function run(raw) {
  const commandLine = raw.trim();
  if (!commandLine) {
    return;
  }

  if (history.at(-1) !== commandLine) {
    history.push(commandLine);
    if (history.length > 50) {
      history.shift();
    }
  }

  historyPosition = history.length;
  input.value = "";
  draft = "";
  updateSuggestion();

  const [command] = commandLine.split(/\s+/, 1);
  const argument = commandLine.slice(command.length).trimStart();
  const handler = commands.get(command.toLowerCase());
  const result = handler
    ? handler.run(argument)
    : [element("p", `fish: Unknown command: ${command}. Type help to list commands.`, "command-error")];

  const error = result.some((line) => line.classList.contains("command-error"));
  exitStatus.textContent = `exit ${handler ? Number(error) : 127}`;
  exitStatus.dataset.error = String(error);
  exitStatus.hidden = false;

  if (result.length === 0) {
    return;
  }

  const entry = document.createElement("div");
  entry.className = "console-entry";

  const prompt = element("span", "❯", "prompt-symbol");
  prompt.setAttribute("aria-hidden", "true");
  const line = element("p", prompt, "console-command");
  line.append(` ${commandLine}`);
  entry.append(line, ...result);
  output.append(entry);

  if (output.childElementCount > 40) {
    output.firstElementChild.remove();
  }
  viewport.scrollTop += entry.getBoundingClientRect().top - viewport.getBoundingClientRect().top - 18;
}

function findSuggestion(value) {
  const query = value.trimStart();
  if (!query) {
    return "";
  }

  const [, command, path] = query.match(/^(\S+)\s+(.*)$/) ?? [];
  if (pathCommands.has(command?.toLowerCase())) {
    const name = path.replace(/^\.\//, "");
    const file = [...files.keys()].find((entry) => entry.startsWith(name) && entry.length > name.length);
    return file ? file.slice(name.length) : "";
  }

  const prefix = query.toLowerCase();
  const historyMatch = history.findLast((line) => {
    const [previousCommand] = line.split(/\s+/, 1);
    return !pathCommands.has(previousCommand.toLowerCase()) && line.toLowerCase().startsWith(prefix) && line.length > query.length;
  });
  const match = historyMatch ?? [...commands.keys()].find((name) => name.startsWith(prefix) && name.length > prefix.length);
  return match ? match.slice(query.length) : "";
}

function updateSuggestion() {
  const value = input.value;
  suggestion = findSuggestion(value);
  commandPrefix.textContent = suggestion ? value : "";
  commandSuggestion.textContent = suggestion;
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  input.focus({ preventScroll: true });
  run(input.value);
});

document.querySelectorAll("[data-command]").forEach((control) => {
  control.addEventListener("click", (event) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) {
      return;
    }

    event.preventDefault();
    run(control.dataset.command);
    if (viewport.getBoundingClientRect().bottom <= 0) {
      viewport.scrollIntoView({ block: "start" });
    }
  });
});

document.querySelector("#terminal-home").addEventListener("click", (event) => {
  event.preventDefault();
  showWelcome();
});
input.addEventListener("input", updateSuggestion);

input.addEventListener("keydown", (event) => {
  if (!event.isComposing && event.ctrlKey && !event.altKey && !event.metaKey && event.key.toLowerCase() === "l") {
    event.preventDefault();
    run("clear");
    return;
  }

  if (event.isComposing || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
    return;
  }

  if (event.key === "ArrowUp" || event.key === "ArrowDown") {
    if (history.length === 0) {
      return;
    }
    event.preventDefault();
    if (historyPosition === history.length) {
      draft = input.value;
    }
    const direction = event.key === "ArrowUp" ? -1 : 1;
    historyPosition = Math.min(history.length, Math.max(0, historyPosition + direction));
    input.value = history[historyPosition] ?? draft;
    input.setSelectionRange(input.value.length, input.value.length);
    updateSuggestion();
  }

  const atEnd = input.selectionStart === input.value.length && input.selectionEnd === input.value.length;
  if (suggestion && atEnd && (event.key === "Tab" || event.key === "ArrowRight")) {
    event.preventDefault();
    input.value += suggestion;
    updateSuggestion();
  }
});

document.querySelector(".console-tip").hidden = false;
document.querySelector("#keyboard-hint").hidden = false;
form.hidden = false;
