/**
 * 1.2s press-and-hold Parent Gate so young kids don't accidentally open Print / Reset modals.
 * Keyboard users can press Enter/Space directly to unlock.
 */
export function wireParentGate(button, onUnlock) {
  if (!button) return;
  let timer = null;

  const startHold = event => {
    if (event.type === "pointerdown" && event.button !== 0) return;
    button.classList.add("holding");
    clearTimeout(timer);
    timer = setTimeout(() => {
      button.classList.remove("holding");
      onUnlock();
    }, 1200);
  };

  const cancelHold = () => {
    button.classList.remove("holding");
    clearTimeout(timer);
    timer = null;
  };

  button.addEventListener("pointerdown", startHold);
  button.addEventListener("pointerup", cancelHold);
  button.addEventListener("pointerleave", cancelHold);
  button.addEventListener("pointercancel", cancelHold);

  button.addEventListener("keydown", event => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onUnlock();
    }
  });
}
