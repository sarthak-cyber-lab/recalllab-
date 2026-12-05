const STORAGE_KEY = "recalllab_last_pack";
const MIN_NOTES_LENGTH = 20;
const MAX_NOTES_LENGTH = 8000;

const sampleNotes = `HTTP vs HTTPS:
HTTP (Hypertext Transfer Protocol) sends data in plain text, making it vulnerable to eavesdropping and tampering on public networks. HTTPS adds TLS/SSL encryption to protect data in transit and verifies server identity via digital certificates.

DNS (Domain Name System):
Translates human-readable domain names (like example.com) into IP addresses (like 93.184.216.34) so browsers can locate servers. Recursive resolvers query root, TLD, and authoritative name servers to get the answer, often caching results using TTL (Time to Live).`;

function isValidPack(data) {
  return Boolean(
    data &&
      typeof data === "object" &&
      Array.isArray(data.summary) &&
      Array.isArray(data.flashcards) &&
      Array.isArray(data.mcqs)
  );
}

function createTextElement(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  el.textContent = text;
  return el;
}

window.addEventListener("DOMContentLoaded", () => {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      if (isValidPack(parsed)) {
        renderStudyPack(parsed);
      } else {
        localStorage.removeItem(STORAGE_KEY);
      }
    } catch {
      localStorage.removeItem(STORAGE_KEY);
    }
  }
});

document.getElementById("loadSampleBtn").addEventListener("click", () => {
  document.getElementById("notesInput").value = sampleNotes;
});

document.getElementById("clearHistoryBtn").addEventListener("click", () => {
  localStorage.removeItem(STORAGE_KEY);
  document.getElementById("outputSection").classList.add("hidden");
  document.getElementById("statusMsg").textContent = "Saved study pack cleared.";
});

document.getElementById("generateBtn").addEventListener("click", async () => {
  const notes = document.getElementById("notesInput").value.trim();
  const statusMsg = document.getElementById("statusMsg");
  const btn = document.getElementById("generateBtn");

  if (notes.length < MIN_NOTES_LENGTH) {
    statusMsg.textContent = `Please enter at least ${MIN_NOTES_LENGTH} characters of study notes.`;
    return;
  }
  if (notes.length > MAX_NOTES_LENGTH) {
    statusMsg.textContent = `Notes exceed ${MAX_NOTES_LENGTH} characters. Please shorten them.`;
    return;
  }

  btn.disabled = true;
  statusMsg.textContent = "Generating summary, flashcards, and quiz...";
  document.getElementById("outputSection").classList.add("hidden");

  try {
    const response = await fetch("/api/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ notes })
    });

    const data = await response.json();
    if (!response.ok || !isValidPack(data)) {
      throw new Error(data.error || "Invalid response from server");
    }

    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    renderStudyPack(data);
    statusMsg.textContent = "";
  } catch (err) {
    statusMsg.textContent = "Error: " + err.message;
  } finally {
    btn.disabled = false;
  }
});

function renderStudyPack(data) {
  const summaryList = document.getElementById("summaryList");
  summaryList.replaceChildren();
  data.summary.forEach(point => {
    if (typeof point === "string" && point.trim()) {
      summaryList.appendChild(createTextElement("li", "", point.trim()));
    }
  });

  const flashcardsGrid = document.getElementById("flashcardsGrid");
  flashcardsGrid.replaceChildren();
  data.flashcards.forEach(card => {
    if (!card || typeof card.front !== "string" || typeof card.back !== "string") return;

    const el = document.createElement("div");
    el.className = "flashcard";
    el.tabIndex = 0;
    el.dataset.flipped = "false";

    const tagEl = createTextElement("div", "tag", "Front");
    const bodyEl = createTextElement("div", "", card.front);
    el.append(tagEl, bodyEl);

    const toggleFlip = () => {
      const isFlipped = el.dataset.flipped === "true";
      el.dataset.flipped = String(!isFlipped);
      if (isFlipped) {
        tagEl.textContent = "Front";
        bodyEl.textContent = card.front;
      } else {
        tagEl.textContent = "Back";
        bodyEl.textContent = card.back;
      }
    };

    el.addEventListener("click", toggleFlip);
    el.addEventListener("keydown", e => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        toggleFlip();
      }
    });

    flashcardsGrid.appendChild(el);
  });

  const mcqContainer = document.getElementById("mcqContainer");
  mcqContainer.replaceChildren();
  data.mcqs.forEach((mcq, qIdx) => {
    if (!mcq || typeof mcq.question !== "string" || !Array.isArray(mcq.options)) return;

    const item = document.createElement("div");
    item.className = "mcq-item";

    const qEl = createTextElement("div", "mcq-q", `${qIdx + 1}. ${mcq.question}`);
    item.appendChild(qEl);

    const expText = typeof mcq.explanation === "string" ? `Explanation: ${mcq.explanation}` : "";
    const expEl = createTextElement("div", "explanation hidden", expText);
    const optionButtons = [];

    mcq.options.forEach((optText, optIdx) => {
      if (typeof optText !== "string") return;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "option-btn";
      btn.textContent = optText;

      btn.addEventListener("click", () => {
        optionButtons.forEach((b, i) => {
          b.disabled = true;
          if (i === mcq.answerIndex) b.classList.add("correct");
          else if (i === optIdx) b.classList.add("wrong");
        });
        if (expText) expEl.classList.remove("hidden");
      });

      optionButtons.push(btn);
      item.appendChild(btn);
    });

    item.appendChild(expEl);
    mcqContainer.appendChild(item);
  });

  document.getElementById("outputSection").classList.remove("hidden");
}