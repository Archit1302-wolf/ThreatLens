const TIMEOUT_MS = 30000;

// One error type with a message that is safe to show the user.
export class ApiError extends Error {}

export async function postChat(message, timeoutMs = TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message }),
      signal: controller.signal,
    });
    const data = await response.json().catch(() => null); // a crashed server may not send JSON
    if (response.status === 429) throw new ApiError("Too many messages. Wait a minute and try again.");
    if (!response.ok) throw new ApiError(data?.error || `Server error (${response.status}). Try again.`);
    return data;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (error.name === "AbortError") throw new ApiError("The server took too long. Try again.");
    throw new ApiError("Cannot reach the server. Is it running?");
  } finally {
    clearTimeout(timer);
  }
}

export async function getHealth() {
  const response = await fetch("/health");
  if (!response.ok) throw new ApiError("Server unhealthy");
  return response.json();
}
