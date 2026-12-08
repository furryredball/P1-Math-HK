export function clearSpotlight(root = document) {
  root.querySelectorAll(".spotlight-target").forEach(el => el.classList.remove("spotlight-target"));
  root.querySelectorAll(".spotlight-dimmed").forEach(el => el.classList.remove("spotlight-dimmed"));
}

export function applySpotlight(selector, container = document.getElementById("sandboxCard")) {
  clearSpotlight(document);
  if (!selector || !container) return;
  const target = container.querySelector(selector);
  if (!target) return;

  container.querySelectorAll("[data-spot]").forEach(el => {
    if (el !== target && !target.contains(el) && !el.contains(target)) {
      el.classList.add("spotlight-dimmed");
    }
  });
  target.classList.add("spotlight-target");
}
