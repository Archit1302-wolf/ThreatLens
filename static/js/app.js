import { getHealth, postChat } from "./api.js";
import { el, scrollToBottom } from "./dom.js";
import { assistantBubble } from "./render.js";
import { SAMPLES } from "./samples.js";

const form = document.querySelector("#chat-form");
const input = document.querySelector("#message");
const sendButton = document.querySelector("#send");
const log = document.querySelector("#log");
const samples = document.querySelector("#samples");
const banner = document.querySelector("#banner");
const health = document.querySelector("#health");

function add(node) {
  log.append(node);
  scrollToBottom(log);
  return node;
}

function userBubble(text) {
  const bubble = el("div", "ml-auto max-w-[85%] whitespace-pre-wrap break-words rounded-2xl bg-emerald-600/20 px-4 py-2 text-sm", text);
  bubble.dataset.role = "user";
  return bubble;
}

function loadingBubble() {
  const bubble = el("div", "max-w-[85%] animate-pulse rounded-2xl bg-slate-800 px-4 py-2 text-sm text-slate-400", "Checking...");
  bubble.dataset.role = "loading";
  return bubble;
}

function errorBubble(message, retry) {
  const bubble = el("div", "max-w-[85%] rounded-2xl border border-red-500/40 bg-red-500/10 px-4 py-2 text-sm text-red-200");
  bubble.dataset.role = "error";
  const button = el("button", "ml-3 rounded bg-red-500/20 px-2 py-0.5 text-xs hover:bg-red-500/30", "Retry");
  button.type = "button";
  button.addEventListener("click", () => {
    bubble.remove();
    retry();
  });
  bubble.append(el("span", "", message), button);
  return bubble;
}

function showDemoBanner(llm) {
  if (llm.mode !== "demo" || !llm.notice) return;
  banner.textContent = llm.notice;
  banner.classList.remove("hidden");
}

async function send(message) {
  sendButton.disabled = true;
  const waiting = add(loadingBubble());
  try {
    const data = await postChat(message);
    waiting.remove();
    add(assistantBubble(data));
    showDemoBanner(data.llm);
  } catch (error) {
    waiting.remove();
    add(errorBubble(error.message, () => send(message)));
  } finally {
    sendButton.disabled = false;
    input.focus();
  }
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const message = input.value.trim();
  if (!message || sendButton.disabled) return;
  samples.remove(); // the starter buttons go away after the first message
  add(userBubble(message));
  input.value = "";
  send(message);
});

// Enter sends, Shift+Enter makes a new line.
input.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    form.requestSubmit();
  }
});

for (const sample of SAMPLES) {
  const button = el("button", "rounded-lg border border-slate-700 bg-slate-900 p-3 text-left text-sm hover:border-emerald-400");
  button.type = "button";
  button.dataset.sample = sample.title;
  button.append(el("span", "block font-semibold", sample.title), el("span", "line-clamp-2 text-xs text-slate-400", sample.text));
  button.addEventListener("click", () => {
    input.value = sample.text;
    form.requestSubmit();
  });
  samples.append(button);
}

getHealth()
  .then((info) => {
    health.textContent = info.llm_mode === "live" ? `AI: ${info.provider}` : "Demo mode";
  })
  .catch(() => {
    health.textContent = "Offline";
  });
