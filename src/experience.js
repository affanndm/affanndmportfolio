import { playSectionMotion } from "./main.js";

const tablist = document.querySelector("[data-experience-tabs]");
const main = document.querySelector("#main");
const tabs = [...tablist.querySelectorAll("a")].map(link => ({
  link,
  panel: document.querySelector(link.hash),
}));
let restoreHistoryFocus = false;

tablist.setAttribute("role", "tablist");
tablist.setAttribute("aria-label", "Experience sections");

for (const { link, panel } of tabs) {
  link.id = `tab-${panel.id}`;
  link.setAttribute("role", "tab");
  link.setAttribute("aria-controls", panel.id);
  panel.setAttribute("role", "tabpanel");
  panel.setAttribute("aria-labelledby", link.id);
  panel.tabIndex = 0;
}

function selectTab(active) {
  for (const tab of tabs) {
    const selected = tab === active;
    tab.link.setAttribute("aria-selected", String(selected));
    tab.link.tabIndex = selected ? 0 : -1;
    tab.panel.hidden = !selected;
  }
}

function focusedTab() {
  const focus = document.activeElement;
  return tabs.find(tab => tab.link === focus || tab.panel.contains(focus));
}

function syncLocation() {
  const selected = tabs.find(tab => tab.link.hash === location.hash) ?? tabs[0];
  const previousFocus = focusedTab();
  const restoreFocus = (previousFocus && previousFocus !== selected)
    || (restoreHistoryFocus && document.activeElement === document.body);
  restoreHistoryFocus = false;
  selectTab(selected);
  if (restoreFocus) selected.link.focus({ preventScroll: true });
}

function activate(tab, animate = false) {
  const changed = tab.panel.hidden;
  if (location.hash !== tab.link.hash) history.pushState(null, "", tab.link.hash);
  selectTab(tab);
  tab.link.focus();
  if (changed && animate) playSectionMotion(tab.panel);
}

tablist.addEventListener("click", event => {
  const tab = tabs.find(item => item.link === event.target.closest("a"));
  if (!tab || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  activate(tab, event.detail > 0);
});

tablist.addEventListener("keydown", event => {
  const current = tabs.findIndex(tab => tab.link === event.target);
  if (current < 0) return;

  let next;
  switch (event.key) {
    case "ArrowLeft": next = (current + tabs.length - 1) % tabs.length; break;
    case "ArrowRight": next = (current + 1) % tabs.length; break;
    case "Home": next = 0; break;
    case "End": next = tabs.length - 1; break;
    case " ": next = current; break;
    default: return;
  }

  event.preventDefault();
  activate(tabs[next]);
});

document.querySelector(".skip-link").addEventListener("click", event => {
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  main.focus({ preventScroll: true });
  main.scrollIntoView({ block: "start" });
});

window.addEventListener("popstate", () => {
  // Fragment navigation can clear focus between popstate and hashchange.
  restoreHistoryFocus = Boolean(focusedTab());
});
window.addEventListener("hashchange", syncLocation);
syncLocation();
