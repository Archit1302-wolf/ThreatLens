import { postChat } from "./api.js";
import { el, scrollToBottom } from "./dom.js";

const form = document.querySelector("#chat-form");
const input = document.querySelector("#message");
const log = document.querySelector("#log");

function addBubble(text, who) {
  const style = who === "user"
    ? "ml-auto max-w-[85%] whitespace-pre-wrap rounded-2xl bg-emerald-600/20 px-4 py-2 text-sm"
    : "max-w-[85%] whitespace-pre-wrap rounded-2xl bg-slate-800 px-4 py-2 text-sm";
  const bubble = el("div", style, text); // textContent, never innerHTML
  bubble.dataset.role = who;
  log.append(bubble);
  scrollToBottom(log);
}

form.addEventListener("submit", async (event) => {
  event.preventDefault(); // stop the browser from reloading the page
  const message = input.value.trim();
  if (!message) return;
  addBubble(message, "user");
  input.value = "";
  try {
    const data = await postChat(message);
    addBubble(data.reply, "assistant");
  } catch (error) {
    addBubble(`Error: ${error.message}`, "assistant");
  }
});
