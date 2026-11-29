// Build elements without innerHTML, so pasted text can never become code.
export function el(tag, className = "", text = "") {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

export function scrollToBottom(container) {
  container.scrollTop = container.scrollHeight;
}
