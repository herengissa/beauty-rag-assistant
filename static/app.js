const GOAL_OPTIONS = [
  "Acne control",
  "Hydration",
  "Glow",
  "Anti-aging",
  "Dark spots",
  "Frizz control",
  "Simple routine",
];

const selectedGoals = new Set(["Hydration", "Simple routine"]);

const goalChips = document.getElementById("goal-chips");
const topKInput = document.getElementById("top-k");
const topKValue = document.getElementById("top-k-value");
const temperatureInput = document.getElementById("temperature");
const temperatureValue = document.getElementById("temperature-value");
const form = document.getElementById("chat-form");
const submitBtn = document.getElementById("submit-btn");
const categorySelect = document.getElementById("category");
const modeSelect = document.getElementById("mode");
const errorEl = document.getElementById("error");
const placeholderEl = document.getElementById("placeholder");
const resultsArea = document.getElementById("results-area");
const sourcesSection = document.getElementById("sources-section");
const sourcesList = document.getElementById("sources");
/** Topic → header image + CSS variant (matched to knowledge-base themes) */
const CARD_TOPICS = {
  hair: {
    variant: "hair",
    image: "/images/hero-motion.png",
  },
  makeup: {
    variant: "makeup",
    image: "/images/hero-glam.png",
  },
  skincare: {
    variant: "skincare",
    image: "/images/hero-cream.png",
  },
  ingredients: {
    variant: "ingredients",
    image: "/images/hero-products.png",
  },
  style: {
    variant: "style",
    image: "/images/hero-hand.png",
  },
  wellness: {
    variant: "wellness",
    image: "/images/hero-bath.png",
  },
  spa: {
    variant: "spa",
    image: "/images/hero-spa.png",
  },
};

const CATEGORY_TO_TOPIC = {
  Skincare: "skincare",
  Haircare: "hair",
  Makeup: "makeup",
  Style: "style",
};

const SOURCE_FILE_TOPIC = {
  haircare: "hair",
  makeup: "makeup",
  skincare: "skincare",
  product: "skincare",
  ingredient: "ingredients",
  active_introduction: "ingredients",
  active: "ingredients",
  style_capsule: "style",
  style: "style",
  example_knowledge: "spa",
};

const TOPIC_KEYWORDS = [
  ["hair", /\b(hår|hair|friss|frizz|shampoo|balsam|conditioner|scalp|hårbotten|curly|lockigt)\b/i],
  ["makeup", /\b(makeup|smink|foundation|mascara|lipstick|läpp|ögonmake|concealer|blush|highlighter)\b/i],
  [
    "skincare",
    /\b(hud|skin|fukt|hydrat|serum|kräm|cream|spf|solskydd|akne|acne|rutin|niacinamide|retinol|moistur|cleanser|rengöring|cleansing|double cleansing|micellar)\b/i,
  ],
  [
    "ingredients",
    /\b(ingrediens|ingredient|aha|bha|vitamin c|syra|aktiv|formulation|salicylic|glycolic|peptide)\b/i,
  ],
  ["style", /\b(stil|style|outfit|capsule|garderob|look|mode)\b/i],
  ["wellness", /\b(bad|bath|wellness|avslapp|self-care|self care)\b/i],
];

function resolveCardTopic(...texts) {
  const combined = texts.filter(Boolean).join(" ").toLowerCase();

  for (const text of texts) {
    if (!text) continue;
    const base = String(text).split("/").pop()?.replace(/\.md$/i, "").toLowerCase() || "";
    for (const [fragment, topic] of Object.entries(SOURCE_FILE_TOPIC)) {
      if (base.includes(fragment)) return topic;
    }
  }

  for (const [topic, pattern] of TOPIC_KEYWORDS) {
    if (pattern.test(combined)) return topic;
  }

  return "spa";
}

function getCardTheme(topic) {
  return CARD_TOPICS[topic] || CARD_TOPICS.spa;
}

function applyCardTheme(cardEl, topic) {
  const { variant, image } = getCardTheme(topic);
  cardEl.dataset.variant = variant;

  const header = cardEl.querySelector(".beauty-card__header");
  if (header) {
    header.className = `beauty-card__header beauty-card__header--${variant}`;
  }

  const thumb = cardEl.querySelector(".beauty-card__thumb img");
  if (thumb) {
    thumb.src = image;
    thumb.alt = "";
  }
}

function goalLabel(goal) {
  const key = GOAL_I18N_KEY?.[goal];
  return key ? t(key) : goal;
}

function setupSeeMore(descEl) {
  const existing = descEl.parentElement?.querySelector(".beauty-card__see-more");
  if (existing) existing.remove();

  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "beauty-card__see-more";
  btn.textContent = t("seeMore");
  descEl.insertAdjacentElement("afterend", btn);

  const refresh = () => {
    if (!descEl.classList.contains("beauty-card__desc--expanded")) {
      const needsMore = descEl.scrollHeight > descEl.clientHeight + 2;
      btn.classList.toggle("is-visible", needsMore);
      if (!needsMore) btn.textContent = t("seeMore");
    }
  };

  btn.addEventListener("click", () => {
    const expanded = descEl.classList.toggle("beauty-card__desc--expanded");
    btn.textContent = expanded ? t("seeLess") : t("seeMore");
    btn.classList.add("is-visible");
    if (!expanded) refresh();
  });

  requestAnimationFrame(refresh);
}

const questionInput = document.getElementById("question");
const loadingOverlay = document.getElementById("loading-overlay");

function renderGoalChips() {
  goalChips.innerHTML = "";
  for (const goal of GOAL_OPTIONS) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = goalLabel(goal);
    btn.dataset.goal = goal;
    btn.className = selectedGoals.has(goal) ? "active" : "";
    btn.addEventListener("click", () => {
      if (selectedGoals.has(goal)) {
        selectedGoals.delete(goal);
      } else {
        selectedGoals.add(goal);
      }
      renderGoalChips();
    });
    goalChips.appendChild(btn);
  }
}

function refreshHints() {
  document.querySelectorAll(".hints li[data-hint]").forEach((li) => {
    const key = li.dataset.hint;
    if (key) li.textContent = t(key);
  });
}

function refreshSeeMoreButtons() {
  document.querySelectorAll(".beauty-card__see-more").forEach((btn) => {
    const desc = btn.previousElementSibling;
    const expanded =
      desc?.classList?.contains("beauty-card__desc--expanded") ?? false;
    btn.textContent = expanded ? t("seeLess") : t("seeMore");
  });
}

function refreshSourceCardMeta() {
  document.querySelectorAll("#sources .beauty-card").forEach((card) => {
    const label = card.querySelector(".beauty-card__meta-label");
    const score = card.querySelector(".beauty-card__score");
    if (label) label.textContent = t("kbLabel");
    if (score) {
      const count = score.querySelector("span")?.textContent ?? "0";
      score.innerHTML = `${escapeHtml(t("wordCount"))} <span>${count}</span>`;
    }
  });
}

topKInput.addEventListener("input", () => {
  topKValue.textContent = topKInput.value;
});

temperatureInput.addEventListener("input", () => {
  temperatureValue.textContent = Number(temperatureInput.value).toFixed(1);
});

function switchSettingsTab(tabId) {
  document.querySelectorAll(".tabs__btn").forEach((btn) => {
    const active = btn.dataset.tab === tabId;
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-selected", active ? "true" : "false");
  });
  document.querySelectorAll("#panel-profile, #panel-advanced").forEach((panel) => {
    const show = panel.id === `panel-${tabId}`;
    panel.classList.toggle("is-active", show);
    panel.hidden = !show;
  });
}

document.querySelectorAll(".tabs__btn").forEach((btn) => {
  btn.addEventListener("click", () => switchSettingsTab(btn.dataset.tab));
});

function focusQuestionForm() {
  questionInput.focus();
  document.getElementById("chat-form")?.scrollIntoView({ behavior: "smooth", block: "center" });
}

function bindHintClicks() {
  document.querySelectorAll(".hints li").forEach((li) => {
    if (li.dataset.boundHint) return;
    li.dataset.boundHint = "1";
    li.addEventListener("click", () => {
      const key = li.dataset.hint;
      questionInput.value = key ? t(key) : li.textContent.trim();
      focusQuestionForm();
    });
  });
}

document.getElementById("profile-cta-btn")?.addEventListener("click", focusQuestionForm);

function showError(message) {
  errorEl.textContent = message;
  errorEl.classList.remove("hidden");
  placeholderEl.classList.add("hidden");
  resultsArea.classList.add("hidden");
}

function formatSourceTitle(path) {
  const base = String(path).split("/").pop() || path;
  return base.replace(/\.md$/i, "").replace(/[_-]+/g, " ");
}

function renderFriendlyMarkdown(text) {
  const lines = String(text || "").trim().split(/\r?\n/);
  const html = [];
  let listType = null;

  const closeList = () => {
    if (!listType) return;
    html.push(`</${listType}>`);
    listType = null;
  };

  const openList = (type) => {
    if (listType === type) return;
    closeList();
    listType = type;
    html.push(`<${type}>`);
  };

  const inline = (value) =>
    escapeHtml(value.trim())
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
      .replace(/\*([^*]+)\*/g, "<em>$1</em>");

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      closeList();
      continue;
    }

    const heading = line.match(/^(#{1,6})\s+(.+)$/);
    if (heading) {
      closeList();
      const level = Math.min(6, heading[1].length);
      html.push(`<h4 class="md-heading md-heading--${level}">${inline(heading[2])}</h4>`);
      continue;
    }

    const bullet = line.match(/^[-*]\s+(.+)$/);
    if (bullet) {
      openList("ul");
      html.push(`<li>${inline(bullet[1])}</li>`);
      continue;
    }

    const numbered = line.match(/^\d+\.\s+(.+)$/);
    if (numbered) {
      openList("ol");
      html.push(`<li>${inline(numbered[1])}</li>`);
      continue;
    }

    closeList();
    html.push(`<p>${inline(line)}</p>`);
  }

  closeList();
  return html.join("");
}

function normalizeTitle(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/\bknowledge base\b/g, "")
    .replace(/\.md$/g, "")
    .replace(/[_\-–—>/]+/g, " ")
    .replace(/[^a-zåäö0-9\s]/gi, "")
    .replace(/\s+/g, " ")
    .trim();
}

function prepareSourceExcerpt(text, sourceTitle) {
  const lines = String(text || "").trim().split(/\r?\n/);
  const titleKey = normalizeTitle(sourceTitle);

  while (lines.length) {
    const first = lines[0].trim();
    if (!first) {
      lines.shift();
      continue;
    }

    const topHeading = first.match(/^#\s+(.+)$/);
    if (!topHeading) break;

    const headingKey = normalizeTitle(topHeading[1]);
    if (headingKey.includes("knowledge base") || headingKey === titleKey || headingKey.includes(titleKey)) {
      lines.shift();
      continue;
    }

    break;
  }

  return lines.join("\n").trim();
}

function markdownToPlainText(text) {
  return String(text || "")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^\s*[-*]\s+/gm, "")
    .replace(/^\s*\d+\.\s+/gm, "")
    .replace(/[*_`]/g, "")
    .trim();
}

window.BeautyMarkdown = {
  render: renderFriendlyMarkdown,
  toPlainText: markdownToPlainText,
};

function buildSourceCard(src, index) {
  const topic = resolveCardTopic(src.source, src.snippet);
  const { variant, image } = getCardTheme(topic);
  const title = formatSourceTitle(src.source);
  const excerpt = prepareSourceExcerpt(src.snippet, title);
  const cleanExcerpt = markdownToPlainText(excerpt);
  const wordCount = cleanExcerpt ? cleanExcerpt.split(/\s+/).length : 0;

  const card = document.createElement("article");
  card.className = "beauty-card beauty-card--active";
  card.dataset.variant = variant;
  card.style.transitionDelay = `${Math.min(index * 0.08, 0.4)}s`;
  card.innerHTML = `
    <header class="beauty-card__header beauty-card__header--${variant}">
      <h2>${escapeHtml(title)}</h2>
      <div class="beauty-card__thumb">
        <img src="${image}" alt="" width="56" height="56" loading="lazy" />
      </div>
    </header>
    <div class="beauty-card__body">
      <div class="source-snippet beauty-card__desc beauty-card__desc--clamp"></div>
    </div>
    <footer class="beauty-card__meta">
      <span class="beauty-card__meta-label">${escapeHtml(t("kbLabel"))}</span>
      <div class="beauty-card__score">${escapeHtml(t("wordCount"))} <span>${wordCount}</span></div>
    </footer>
  `;
  const desc = card.querySelector(".source-snippet");
  desc.innerHTML = renderFriendlyMarkdown(excerpt);
  setupSeeMore(desc);
  return card;
}

function showResult(data) {
  errorEl.classList.add("hidden");
  placeholderEl.classList.add("hidden");

  window.BeautyChatUI?.appendAssistant(data.answer);

  resultsArea.classList.remove("hidden");
  resultsArea.classList.add("is-section-active");

  sourcesList.innerHTML = "";
  for (const [index, src] of (data.sources || []).entries()) {
    sourcesList.appendChild(buildSourceCard(src, index));
  }
  sourcesSection.classList.toggle("hidden", !data.sources?.length);
  window.BeautyChatUI?.staggerResultCards();

  resultsArea.scrollIntoView({ behavior: "smooth", block: "start" });
}

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

function setLoading(loading) {
  submitBtn.disabled = loading;
  submitBtn.setAttribute("aria-busy", loading ? "true" : "false");
  submitBtn.textContent = loading ? t("submitLoading") : t("submit");
  loadingOverlay.classList.toggle("hidden", !loading);
  loadingOverlay.setAttribute("aria-hidden", loading ? "false" : "true");
  document.body.style.overflow = loading ? "hidden" : "";
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const question = questionInput.value.trim();
  if (!question) {
    showError(t("errEmpty"));
    questionInput.focus();
    return;
  }

  window.BeautyChatUI?.appendUser(question);

  setLoading(true);
  errorEl.classList.add("hidden");

  const payload = {
    question,
    top_k: Number(topKInput.value),
    temperature: Number(temperatureInput.value),
    mode: modeSelect.value,
    category: categorySelect?.value || null,
    profile: {
      skin_type: document.getElementById("skin-type").value,
      sensitivity: document.getElementById("sensitivity").value,
      hair_type: document.getElementById("hair-type").value,
      goals: selectedGoals.size ? [...selectedGoals].join(", ") : "Not specified",
      budget: document.getElementById("budget").value,
      routine_length: document.getElementById("routine-length").value,
      experience_level: document.getElementById("experience-level").value,
    },
  };

  try {
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      const detail = data?.detail ? String(data.detail) : `HTTP ${res.status}`;
      throw new Error(detail);
    }
    showResult(data);
  } catch (err) {
    showError(err instanceof Error ? err.message : t("errGeneric"));
  } finally {
    setLoading(false);
  }
});

window.addEventListener("languagechange", () => {
  renderGoalChips();
  refreshHints();
  refreshSeeMoreButtons();
  refreshSourceCardMeta();
  if (!submitBtn.disabled) submitBtn.textContent = t("submit");
});

function setSidebarActive(link) {
  document.querySelectorAll(".sidebar__link").forEach((el) => {
    el.classList.toggle("is-active", el === link);
  });
}

function closeSidebar() {
  document.getElementById("sidebar")?.classList.remove("is-open");
  document.getElementById("sidebar-backdrop")?.classList.remove("is-visible");
}

function openSidebar() {
  document.getElementById("sidebar")?.classList.add("is-open");
  document.getElementById("sidebar-backdrop")?.classList.add("is-visible");
}

function openProfilePanel(tabId = "profile") {
  const details = document.getElementById("profile-settings");
  if (details) {
    details.open = true;
    switchSettingsTab(tabId);
    details.scrollIntoView({ behavior: "smooth", block: "center" });
  }
}

document.getElementById("sidebar-toggle")?.addEventListener("click", () => {
  const sidebar = document.getElementById("sidebar");
  if (sidebar?.classList.contains("is-open")) closeSidebar();
  else openSidebar();
});

document.getElementById("sidebar-backdrop")?.addEventListener("click", closeSidebar);

document.querySelectorAll(".sidebar__link").forEach((link) => {
  link.addEventListener("click", (e) => {
    setSidebarActive(link);
    closeSidebar();

    if (link.dataset.openProfile !== undefined) {
      e.preventDefault();
      const tab = link.dataset.settingsTab || "profile";
      openProfilePanel(tab);
      return;
    }

    const href = link.getAttribute("href");
    if (href?.startsWith("#") && href.length > 1) {
      const target = document.querySelector(href);
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }
  });
});

renderGoalChips();
refreshHints();
bindHintClicks();
