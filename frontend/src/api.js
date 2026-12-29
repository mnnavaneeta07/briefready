const API_URL = (import.meta.env.VITE_API_URL || "http://localhost:8000").replace(/\/$/, "");

function extractErrorMessage(err, fallback) {
  if (!err || !err.detail) return fallback;
  if (typeof err.detail === "string") return err.detail;
  if (Array.isArray(err.detail) && err.detail.length > 0) {
    return err.detail
      .map((item) => item?.msg || JSON.stringify(item))
      .join(" | ");
  }
  return fallback;
}

export async function wakeServer() {
  try {
    const res = await fetch(`${API_URL}/health`, { method: "GET" });
    return res.ok;
  } catch {
    return false;
  }
}

export async function analyzeBrief(rawText) {
  const res = await fetch(`${API_URL}/analyze`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ raw_text: rawText }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(
      extractErrorMessage(err, "Server returned an error. Please try again.")
    );
  }
  return res.json();
}

export async function reanalyzeBrief({ briefId, originalText, clientReplies, version }) {
  const res = await fetch(`${API_URL}/reanalyze`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      brief_id: briefId,
      raw_text: originalText,
      answers:
        typeof clientReplies === "string"
          ? { client_reply: clientReplies }
          : clientReplies,
      version,
    }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(
      extractErrorMessage(err, "Failed to re-analyze with client replies.")
    );
  }
  return res.json();
}

export async function fetchBriefs() {
  try {
    const res = await fetch(`${API_URL}/briefs`);
    if (!res.ok) return [];
    return await res.json();
  } catch {
    return [];
  }
}

export async function fetchBriefById(id) {
  const res = await fetch(`${API_URL}/briefs/${id}`);
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(
      extractErrorMessage(err, `Failed to load brief (${res.status}).`)
    );
  }
  return res.json();
}

export async function deleteBrief(id) {
  try {
    const res = await fetch(`${API_URL}/briefs/${id}`, { method: "DELETE" });
    return res.ok;
  } catch {
    return false;
  }
}
