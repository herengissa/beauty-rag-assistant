/** Smart interactivity — chat bubbles, auto-suggestions, voice input */

const HINT_KEYS = ["hintNiacinamide", "hintOily", "hintFrizz"];

const BeautyChatUI = (() => {
  const chatThread = document.getElementById("chat-thread");
  const questionInput = document.getElementById("question");
  const suggestionsEl = document.getElementById("suggestions");
  const voiceBtn = document.getElementById("voice-btn");

  function escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML;
  }

  function getSuggestionPool() {
    const pool = HINT_KEYS.map((key) => t(key));
    const cat = document.getElementById("category")?.value;
    if (cat === "Haircare") pool.push(t("hintFrizz"), "Hur väljer jag schampo?");
    if (cat === "Skincare") pool.push(t("hintNiacinamide"), t("hintOily"));
    if (cat === "Makeup") pool.push("Enkel daglig makeup-rutin?");
    return [...new Set(pool)];
  }

  function appendBubble(role, text) {
    if (!chatThread || !text) return;
    chatThread.classList.remove("hidden");

    const bubble = document.createElement("div");
    bubble.className = `chat-bubble chat-bubble--${role}`;
    const labelKey = role === "user" ? "chatYou" : "chatAssistant";
    const body = role === "assistant" && window.BeautyMarkdown
      ? window.BeautyMarkdown.render(text)
      : escapeHtml(text);
    bubble.innerHTML = `
      <span class="chat-bubble__label">${escapeHtml(t(labelKey))}</span>
      <div class="chat-bubble__content">${body}</div>
    `;
    chatThread.appendChild(bubble);
    bubble.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  function clearThread() {
    if (chatThread) chatThread.innerHTML = "";
  }

  function renderSuggestions(query) {
    if (!suggestionsEl) return;
    const q = query.trim().toLowerCase();
    if (q.length < 1) {
      suggestionsEl.classList.remove("is-visible");
      suggestionsEl.innerHTML = "";
      suggestionsEl.classList.add("hidden");
      return;
    }

    const matches = getSuggestionPool()
      .filter((s) => s.toLowerCase().includes(q))
      .slice(0, 4);

    if (!matches.length) {
      suggestionsEl.classList.remove("is-visible");
      suggestionsEl.classList.add("hidden");
      suggestionsEl.innerHTML = "";
      return;
    }

    suggestionsEl.innerHTML = "";
    matches.forEach((text, i) => {
      const li = document.createElement("li");
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `suggestion-item${i === 0 ? " is-highlighted" : ""}`;
      btn.textContent = text;
      btn.addEventListener("click", () => {
        questionInput.value = text;
        suggestionsEl.classList.remove("is-visible");
        suggestionsEl.classList.add("hidden");
        questionInput.focus();
      });
      li.appendChild(btn);
      suggestionsEl.appendChild(li);
    });

    suggestionsEl.classList.remove("hidden");
    requestAnimationFrame(() => suggestionsEl.classList.add("is-visible"));
  }

  function initSuggestions() {
    if (!questionInput || !suggestionsEl) return;

    questionInput.addEventListener("input", () => renderSuggestions(questionInput.value));
    questionInput.addEventListener("focus", () => {
      if (questionInput.value.trim()) renderSuggestions(questionInput.value);
    });

    document.addEventListener("click", (e) => {
      if (!e.target.closest(".ask-input-wrap")) {
        suggestionsEl?.classList.remove("is-visible");
        suggestionsEl?.classList.add("hidden");
      }
    });

    window.addEventListener("languagechange", () => {
      if (questionInput.value.trim()) renderSuggestions(questionInput.value);
    });
  }

  function initVoice() {
    if (!voiceBtn || !questionInput) return;

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      voiceBtn.disabled = true;
      voiceBtn.title = t("voiceUnsupported");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = document.documentElement.lang === "en" ? "en-US" : "sv-SE";

    let listening = false;

    voiceBtn.addEventListener("click", () => {
      if (listening) {
        recognition.stop();
        return;
      }
      try {
        recognition.start();
      } catch {
        /* already started */
      }
    });

    recognition.addEventListener("start", () => {
      listening = true;
      voiceBtn.classList.add("is-listening");
      voiceBtn.setAttribute("aria-label", t("voiceListening"));
    });

    recognition.addEventListener("end", () => {
      listening = false;
      voiceBtn.classList.remove("is-listening");
      voiceBtn.setAttribute("aria-label", t("voiceLabel"));
    });

    recognition.addEventListener("result", (event) => {
      let transcript = "";
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        transcript += event.results[i][0].transcript;
      }
      questionInput.value = transcript.trim();
      renderSuggestions(questionInput.value);
    });

    recognition.addEventListener("error", () => {
      listening = false;
      voiceBtn.classList.remove("is-listening");
    });
  }

  function staggerResultCards() {
    const heading = document.querySelector(".beauty-cards-heading");
    if (heading) heading.style.removeProperty("--bubble-delay");

    document.querySelectorAll("#sources .beauty-card").forEach((card, index) => {
      card.style.setProperty("--bubble-delay", `${0.12 + index * 0.08}s`);
      card.classList.add("chat-bubble--stagger");
    });
  }

  function init() {
    initSuggestions();
    initVoice();
  }

  return {
    appendUser: (text) => appendBubble("user", text),
    appendAssistant: (text) => appendBubble("assistant", text),
    clearThread,
    staggerResultCards,
    init,
  };
})();

window.BeautyChatUI = BeautyChatUI;
BeautyChatUI.init();
