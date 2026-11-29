import { postChat } from "./api.js";
import { el, scrollToBottom } from "./dom.js";
import { assistantBubble } from "./render.js";

const form = document.querySelector("#chat-form");
const input = document.querySelector("#message");
const log = document.querySelector("#log");

function addUserBubble(text) {
  const bubble = el("div", "ml-auto max-w-[85%] whitespace-pre-wrap rounded-2xl bg-emerald-600/20 px-4 py-2 text-sm", text);
  bubble.dataset.role = "user";
  log.append(bubble);
  scrollToBottom(log);
}

function addError(text) {
  const bubble = el("div", "max-w-[85%] rounded-2xl border border-red-500/40 bg-red-500/10 px-4 py-2 text-sm text-red-200", text);
  bubble.dataset.role = "error";
  log.append(bubble);
  scrollToBottom(log);
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const message = input.value.trim();
  if (!message) return;
  addUserBubble(message);
  input.value = "";
  try {
    const data = await postChat(message);
    log.append(assistantBubble(data));
    scrollToBottom(log);
  } catch (error) {
    addError(`Error: ${error.message}`);
  }
});
