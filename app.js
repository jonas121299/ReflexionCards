(function () {
  "use strict";

  const STORAGE_KEY = "impulskarten_state_v1";
  const THEME_KEY = "impulskarten_theme";
  const SYNC_HASH_PREFIX = "#sync=";
  const MAX_SYNC_URL_LENGTH = 8000;
  const SWIPE_THRESHOLD = 85;
  const FLICK_MIN_DISTANCE = 42;
  const FLICK_MIN_VELOCITY = 0.45;
  const UNDO_TIMEOUT_MS = 5000;

  const THEME_COLORS = {
    light: "#f5f3ee",
    dark: "#191816"
  };

  const CATEGORY_LABELS = {
    challenge: "Alltags-Challenge",
    reflection: "Abend-Reflexion"
  };

  const DIFFICULTY_LABELS = {
    leicht: "Leicht",
    angemessen: "Angemessen",
    fordernd: "Fordernd"
  };

  function normalizeDifficulty(value) {
    if (value === "mittel") {
      return "angemessen";
    }
    if (value && Object.prototype.hasOwnProperty.call(DIFFICULTY_LABELS, value)) {
      return value;
    }
    return null;
  }

  let state = loadState();
  let activeMode = "rhythm"; // "rhythm" | "challenge" | "reflection"
  let noteFeedbackTimer = null;
  let pendingSyncState = null;
  let isAnimatingSwipe = false;
  let lastUndoSnapshot = null;
  let undoTimer = null;

  // DOM elements
  const themeColorMeta = document.getElementById("theme-color-meta");
  const filterButtons = document.querySelectorAll(".filter-btn");
  const themeToggleBtn = document.getElementById("theme-toggle-btn");
  const iconMoon = document.getElementById("icon-moon");
  const iconSun = document.getElementById("icon-sun");
  const openProgressBtn = document.getElementById("open-progress-btn");
  const closeProgressBtn = document.getElementById("close-progress-btn");
  const progressBackdrop = document.getElementById("progress-backdrop");
  const progressPanel = document.getElementById("progress-panel");

  const openManagerBtn = document.getElementById("open-manager-btn");
  const closeManagerBtn = document.getElementById("close-manager-btn");
  const managerBackdrop = document.getElementById("manager-backdrop");
  const managerPanel = document.getElementById("manager-panel");

  const cardStackBack = document.querySelector(".card-stack-back");
  const swipeBadgeLeft = document.getElementById("swipe-badge-left");
  const swipeBadgeRight = document.getElementById("swipe-badge-right");
  const cardDisplay = document.getElementById("card-display");
  const cardCategoryEl = document.getElementById("card-category");
  const cardStepHintEl = document.getElementById("card-step-hint");
  const cardTextEl = document.getElementById("card-text");

  const interactionArea = document.getElementById("interaction-area");
  const difficultySection = document.getElementById("difficulty-section");
  const difficultyButtons = document.querySelectorAll(".difficulty-btn");
  const toggleNoteBtn = document.getElementById("toggle-note-btn");
  const toggleNoteLabel = document.getElementById("toggle-note-label");
  const noteBox = document.getElementById("note-box");
  const cardNoteInput = document.getElementById("card-note");
  const noteFeedbackEl = document.getElementById("note-feedback");

  const undoBar = document.getElementById("undo-bar");
  const undoTextEl = document.getElementById("undo-text");
  const undoBtn = document.getElementById("undo-btn");
  const swipeCueLeft = document.getElementById("swipe-cue-left");
  const swipeCueRight = document.getElementById("swipe-cue-right");
  const deckCompleteArea = document.getElementById("deck-complete-area");
  const restartChallengesBtn = document.getElementById("restart-challenges-btn");

  const progressFractionEl = document.getElementById("progress-fraction");
  const progressPercentEl = document.getElementById("progress-percent");
  const progressBarFillEl = document.getElementById("progress-bar-fill");
  const progressCaptionEl = document.getElementById("progress-caption");
  const statChallengesDoneEl = document.getElementById("stat-challenges-done");
  const statHardDoneEl = document.getElementById("stat-hard-done");
  const statReflectionsDoneEl = document.getElementById("stat-reflections-done");
  const resetProgressBtn = document.getElementById("reset-progress-btn");
  const resetConfirmBox = document.getElementById("reset-confirm-box");
  const cancelResetBtn = document.getElementById("cancel-reset-btn");
  const confirmResetBtn = document.getElementById("confirm-reset-btn");
  const historyCountEl = document.getElementById("history-count");
  const historyFilterSelect = document.getElementById("history-filter");
  const historyListEl = document.getElementById("history-list");

  const addCardForm = document.getElementById("add-card-form");
  const newCardTextInput = document.getElementById("new-card-text");
  const newCardCategorySelect = document.getElementById("new-card-category");
  const shareSyncBtn = document.getElementById("share-sync-btn");
  const exportBtn = document.getElementById("export-btn");
  const importBtn = document.getElementById("import-btn");
  const importFileInput = document.getElementById("import-file-input");
  const backupFeedbackEl = document.getElementById("backup-feedback");
  const managerFilterSelect = document.getElementById("manager-filter");
  const cardsCountEl = document.getElementById("cards-count");
  const cardsListEl = document.getElementById("cards-list");

  const syncBackdrop = document.getElementById("sync-backdrop");
  const syncDialog = document.getElementById("sync-dialog");
  const syncDialogSummary = document.getElementById("sync-dialog-summary");
  const confirmSyncBtn = document.getElementById("confirm-sync-btn");
  const cancelSyncBtn = document.getElementById("cancel-sync-btn");

  function toTimestamp(iso) {
    if (typeof iso !== "string") {
      return 0;
    }
    const ms = Date.parse(iso);
    return Number.isNaN(ms) ? 0 : ms;
  }

  function shuffleArray(list) {
    const arr = list.slice();
    for (let i = arr.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }

  function formatDate(iso) {
    const ms = toTimestamp(iso);
    if (!ms) {
      return "";
    }
    try {
      return new Intl.DateTimeFormat("de-DE", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric"
      }).format(new Date(ms));
    } catch (err) {
      return iso.slice(0, 10);
    }
  }

  function createDefaultState() {
    const baseCards = Array.isArray(DEFAULT_CARDS)
      ? DEFAULT_CARDS.map(function (card) {
          return {
            id: String(card.id),
            category: card.category === "reflection" ? "reflection" : "challenge",
            text: String(card.text),
            updatedAt: "1970-01-01T00:00:00.000Z"
          };
        })
      : [];

    const challengeIds = shuffleArray(
      baseCards
        .filter(function (c) {
          return c.category === "challenge";
        })
        .map(function (c) {
          return c.id;
        })
    );

    const reflections = baseCards.filter(function (c) {
      return c.category === "reflection";
    });
    const firstReflectionId =
      reflections.length > 0
        ? reflections[Math.floor(Math.random() * reflections.length)].id
        : null;

    return {
      version: 3,
      cards: baseCards,
      challengeQueue: challengeIds,
      completedChallenges: {},
      rhythmStep: "challenge",
      currentReflectionId: firstReflectionId,
      drafts: {},
      history: [],
      deleted: {}
    };
  }

  function syncDefaultCards(currentState) {
    if (!Array.isArray(DEFAULT_CARDS)) {
      return false;
    }
    const existingMap = new Map();
    currentState.cards.forEach(function (c) {
      existingMap.set(c.id, c);
    });

    const newChallengeIds = [];
    let changed = false;

    DEFAULT_CARDS.forEach(function (defCard) {
      const id = String(defCard.id);
      const category = defCard.category === "reflection" ? "reflection" : "challenge";
      const text = String(defCard.text).trim();

      if (currentState.deleted && currentState.deleted[id]) {
        return;
      }

      const existing = existingMap.get(id);
      if (!existing) {
        currentState.cards.push({
          id: id,
          category: category,
          text: text,
          updatedAt: "1970-01-01T00:00:00.000Z"
        });
        if (category === "challenge" && !currentState.completedChallenges[id]) {
          newChallengeIds.push(id);
        }
        changed = true;
      } else if (
        existing.updatedAt === "1970-01-01T00:00:00.000Z" &&
        existing.text !== text
      ) {
        existing.text = text;
        existing.category = category;
        changed = true;
      }
    });

    if (newChallengeIds.length > 0) {
      shuffleArray(newChallengeIds).forEach(function (id) {
        const insertAt =
          currentState.challengeQueue.length > 1
            ? 1 + Math.floor(Math.random() * currentState.challengeQueue.length)
            : currentState.challengeQueue.length;
        currentState.challengeQueue.splice(insertAt, 0, id);
      });
    }

    return changed;
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return createDefaultState();
      }
      const parsed = JSON.parse(raw);
      const normalized = normalizeState(parsed);
      if (syncDefaultCards(normalized)) {
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
        } catch (saveErr) {
          // Ignore storage quota errors
        }
      }
      return normalized;
    } catch (err) {
      return createDefaultState();
    }
  }

  function normalizeState(raw) {
    if (!raw || !Array.isArray(raw.cards)) {
      throw new Error("Ungültiges Format: Kartenliste fehlt.");
    }

    const seenIds = new Set();
    const cards = [];

    for (let i = 0; i < raw.cards.length; i += 1) {
      const item = raw.cards[i];
      if (!item || typeof item.text !== "string" || !item.text.trim()) {
        continue;
      }
      const id =
        typeof item.id === "string" && item.id.trim()
          ? item.id.trim()
          : "card-" + Date.now() + "-" + i;

      if (seenIds.has(id)) {
        continue;
      }
      seenIds.add(id);

      const category = item.category === "reflection" ? "reflection" : "challenge";
      cards.push({
        id: id,
        category: category,
        text: item.text.trim(),
        updatedAt:
          typeof item.updatedAt === "string"
            ? item.updatedAt
            : "1970-01-01T00:00:00.000Z"
      });
    }

    const challengeSet = new Set(
      cards
        .filter(function (c) {
          return c.category === "challenge";
        })
        .map(function (c) {
          return c.id;
        })
    );

    const reflectionList = cards.filter(function (c) {
      return c.category === "reflection";
    });
    const reflectionSet = new Set(
      reflectionList.map(function (c) {
        return c.id;
      })
    );

    const completedChallenges = {};
    if (raw.completedChallenges && typeof raw.completedChallenges === "object") {
      Object.keys(raw.completedChallenges).forEach(function (cardId) {
        if (!challengeSet.has(cardId)) {
          return;
        }
        const item = raw.completedChallenges[cardId];
        if (!item || typeof item !== "object") {
          return;
        }
        completedChallenges[cardId] = {
          difficulty: normalizeDifficulty(item.difficulty),
          note: typeof item.note === "string" ? item.note : "",
          completedAt:
            typeof item.completedAt === "string"
              ? item.completedAt
              : new Date().toISOString()
        };
      });
    }

    // Build / validate challengeQueue
    const queue = [];
    const inQueue = new Set();
    if (Array.isArray(raw.challengeQueue)) {
      raw.challengeQueue.forEach(function (cardId) {
        if (
          challengeSet.has(cardId) &&
          !completedChallenges[cardId] &&
          !inQueue.has(cardId)
        ) {
          queue.push(cardId);
          inQueue.add(cardId);
        }
      });
    }
    // Add any uncompleted challenge not yet in queue
    const missingChallenges = [];
    challengeSet.forEach(function (cardId) {
      if (!completedChallenges[cardId] && !inQueue.has(cardId)) {
        missingChallenges.push(cardId);
      }
    });
    shuffleArray(missingChallenges).forEach(function (cardId) {
      queue.push(cardId);
    });

    // Drafts (also migrate v1/v2 notes from raw.entries gracefully)
    const drafts = {};
    if (raw.drafts && typeof raw.drafts === "object") {
      Object.keys(raw.drafts).forEach(function (cardId) {
        if (!seenIds.has(cardId)) {
          return;
        }
        const d = raw.drafts[cardId];
        if (!d || typeof d !== "object") {
          return;
        }
        const diff = normalizeDifficulty(d.difficulty);
        const note = typeof d.note === "string" ? d.note : "";
        if (diff || note.trim()) {
          drafts[cardId] = {
            difficulty: diff,
            note: note,
            updatedAt:
              typeof d.updatedAt === "string" ? d.updatedAt : new Date().toISOString()
          };
        }
      });
    } else if (raw.entries && typeof raw.entries === "object") {
      Object.keys(raw.entries).forEach(function (cardId) {
        if (!seenIds.has(cardId)) {
          return;
        }
        const entry = raw.entries[cardId];
        if (entry && typeof entry.note === "string" && entry.note.trim()) {
          drafts[cardId] = {
            difficulty: null,
            note: entry.note,
            updatedAt:
              typeof entry.updatedAt === "string"
                ? entry.updatedAt
                : new Date().toISOString()
          };
        }
      });
    }

    // History
    const history = [];
    const seenHistory = new Set();
    if (Array.isArray(raw.history)) {
      raw.history.forEach(function (item, idx) {
        if (!item || typeof item !== "object" || typeof item.text !== "string") {
          return;
        }
        const id =
          typeof item.id === "string" && item.id.trim()
            ? item.id.trim()
            : "hist-" + idx + "-" + Date.now();
        if (seenHistory.has(id)) {
          return;
        }
        seenHistory.add(id);
        history.push({
          id: id,
          cardId: typeof item.cardId === "string" ? item.cardId : "",
          category: item.category === "reflection" ? "reflection" : "challenge",
          text: item.text.trim(),
          difficulty: normalizeDifficulty(item.difficulty),
          note: typeof item.note === "string" ? item.note : "",
          completedAt:
            typeof item.completedAt === "string"
              ? item.completedAt
              : new Date().toISOString()
        });
      });
    }
    history.sort(function (a, b) {
      return toTimestamp(b.completedAt) - toTimestamp(a.completedAt);
    });

    const deleted = {};
    if (raw.deleted && typeof raw.deleted === "object") {
      Object.keys(raw.deleted).forEach(function (cardId) {
        if (typeof raw.deleted[cardId] === "string") {
          deleted[cardId] = raw.deleted[cardId];
        }
      });
    }

    let currentReflectionId =
      typeof raw.currentReflectionId === "string" &&
      reflectionSet.has(raw.currentReflectionId)
        ? raw.currentReflectionId
        : null;
    if (!currentReflectionId && reflectionList.length > 0) {
      currentReflectionId =
        reflectionList[Math.floor(Math.random() * reflectionList.length)].id;
    }

    const rhythmStep = raw.rhythmStep === "reflection" ? "reflection" : "challenge";

    return {
      version: 3,
      cards: cards,
      challengeQueue: queue,
      completedChallenges: completedChallenges,
      rhythmStep: rhythmStep,
      currentReflectionId: currentReflectionId,
      drafts: drafts,
      history: history,
      deleted: deleted
    };
  }

  function mergeStates(localState, incomingState) {
    const mergedDeleted = Object.assign({}, localState.deleted || {});
    Object.keys(incomingState.deleted || {}).forEach(function (cardId) {
      const incomingTs = toTimestamp(incomingState.deleted[cardId]);
      const localTs = toTimestamp(mergedDeleted[cardId]);
      if (incomingTs >= localTs) {
        mergedDeleted[cardId] = incomingState.deleted[cardId];
      }
    });

    const cardMap = new Map();
    const order = [];
    function upsertCard(card) {
      const existing = cardMap.get(card.id);
      if (!existing) {
        cardMap.set(card.id, card);
        order.push(card.id);
      } else if (toTimestamp(card.updatedAt) > toTimestamp(existing.updatedAt)) {
        cardMap.set(card.id, card);
      }
    }
    localState.cards.forEach(upsertCard);
    incomingState.cards.forEach(upsertCard);

    const localIds = new Set(
      localState.cards.map(function (c) {
        return c.id;
      })
    );
    const mergedCards = [];
    let addedCards = 0;
    let removedCards = 0;

    order.forEach(function (cardId) {
      const card = cardMap.get(cardId);
      const deletedAt = mergedDeleted[cardId];
      if (deletedAt && toTimestamp(deletedAt) >= toTimestamp(card.updatedAt)) {
        if (localIds.has(cardId)) {
          removedCards += 1;
        }
        return;
      }
      if (!localIds.has(cardId)) {
        addedCards += 1;
      }
      mergedCards.push(card);
    });

    const survivingIds = new Set(
      mergedCards.map(function (c) {
        return c.id;
      })
    );

    const mergedCompleted = Object.assign({}, localState.completedChallenges || {});
    let updatedEntries = 0;
    Object.keys(incomingState.completedChallenges || {}).forEach(function (cardId) {
      if (!survivingIds.has(cardId)) {
        return;
      }
      const inc = incomingState.completedChallenges[cardId];
      const loc = mergedCompleted[cardId];
      if (!loc || toTimestamp(inc.completedAt) > toTimestamp(loc.completedAt)) {
        mergedCompleted[cardId] = inc;
        updatedEntries += 1;
      }
    });

    const mergedDrafts = {};
    survivingIds.forEach(function (cardId) {
      const loc = localState.drafts[cardId];
      const inc = incomingState.drafts[cardId];
      if (loc && inc) {
        if (toTimestamp(inc.updatedAt) > toTimestamp(loc.updatedAt)) {
          mergedDrafts[cardId] = inc;
          updatedEntries += 1;
        } else {
          mergedDrafts[cardId] = loc;
        }
      } else if (inc) {
        mergedDrafts[cardId] = inc;
        updatedEntries += 1;
      } else if (loc) {
        mergedDrafts[cardId] = loc;
      }
    });

    const historyMap = new Map();
    (localState.history || []).forEach(function (h) {
      historyMap.set(h.id, h);
    });
    (incomingState.history || []).forEach(function (h) {
      if (!historyMap.has(h.id)) {
        historyMap.set(h.id, h);
        updatedEntries += 1;
      }
    });
    const mergedHistory = Array.from(historyMap.values()).sort(function (a, b) {
      return toTimestamp(b.completedAt) - toTimestamp(a.completedAt);
    });

    const mergedRaw = {
      version: 3,
      cards: mergedCards,
      challengeQueue: localState.challengeQueue,
      completedChallenges: mergedCompleted,
      rhythmStep: localState.rhythmStep,
      currentReflectionId: localState.currentReflectionId,
      drafts: mergedDrafts,
      history: mergedHistory,
      deleted: mergedDeleted
    };

    return {
      state: normalizeState(mergedRaw),
      stats: {
        addedCards: addedCards,
        removedCards: removedCards,
        updatedEntries: updatedEntries
      }
    };
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      // Ignore storage quota errors silently
    }
  }

  function getCardById(id) {
    if (!id) {
      return null;
    }
    return (
      state.cards.find(function (c) {
        return c.id === id;
      }) || null
    );
  }

  function getCardsByCategory(category) {
    if (category === "all") {
      return state.cards;
    }
    return state.cards.filter(function (c) {
      return c.category === category;
    });
  }

  function pickNextReflection(excludeCurrent) {
    const pool = getCardsByCategory("reflection");
    if (pool.length === 0) {
      state.currentReflectionId = null;
      return;
    }
    let candidates = pool;
    if (excludeCurrent && state.currentReflectionId && pool.length > 1) {
      candidates = pool.filter(function (c) {
        return c.id !== state.currentReflectionId;
      });
    }
    const chosen = candidates[Math.floor(Math.random() * candidates.length)];
    state.currentReflectionId = chosen.id;
  }

  function getActiveCategoryToShow() {
    if (activeMode === "challenge") {
      return "challenge";
    }
    if (activeMode === "reflection") {
      return "reflection";
    }
    // Rhythm mode: Challenge first, then Reflection, alternating.
    // If all challenges are completed, still allow showing completion or reflection.
    return state.rhythmStep;
  }

  function getActiveCard() {
    const category = getActiveCategoryToShow();
    if (category === "challenge") {
      if (state.challengeQueue.length === 0) {
        return null;
      }
      return getCardById(state.challengeQueue[0]);
    }
    if (!state.currentReflectionId || !getCardById(state.currentReflectionId)) {
      pickNextReflection(false);
    }
    return getCardById(state.currentReflectionId);
  }

  function setNoteExpanded(expanded) {
    noteBox.hidden = !expanded;
    toggleNoteBtn.setAttribute("aria-expanded", expanded ? "true" : "false");
    const hasText = cardNoteInput.value.trim().length > 0;
    if (expanded) {
      toggleNoteLabel.textContent = "Notiz ausblenden";
    } else {
      toggleNoteLabel.textContent = hasText ? "Notiz anzeigen" : "Notiz hinzufügen";
    }
  }

  function triggerCardEnterAnimation(mode) {
    cardDisplay.classList.remove("is-entering", "is-undo-entering");
    void cardDisplay.offsetWidth;
    cardDisplay.classList.add(mode === "undo" ? "is-undo-entering" : "is-entering");
  }

  // Crucial: remove enter classes when animation finishes so forwards fill never blocks swipe transforms
  cardDisplay.addEventListener("animationend", function (event) {
    if (event.animationName === "cardTextFade" || event.animationName === "cardEnter") {
      cardDisplay.classList.remove("is-entering", "is-undo-entering");
    }
  });

  function triggerHaptic(ms) {
    if (navigator && typeof navigator.vibrate === "function") {
      try {
        navigator.vibrate(ms);
      } catch (err) {
        // Ignore unsupported environments
      }
    }
  }

  function showUndoBar(message, snapshot) {
    lastUndoSnapshot = snapshot;
    undoTextEl.textContent = message;
    undoBar.hidden = false;
    window.clearTimeout(undoTimer);
    undoTimer = window.setTimeout(function () {
      hideUndoBar();
    }, UNDO_TIMEOUT_MS);
  }

  function hideUndoBar() {
    window.clearTimeout(undoTimer);
    undoTimer = null;
    lastUndoSnapshot = null;
    undoBar.hidden = true;
  }

  function performUndo() {
    if (!lastUndoSnapshot) {
      return;
    }
    state = JSON.parse(JSON.stringify(lastUndoSnapshot.state));
    activeMode = lastUndoSnapshot.activeMode;
    saveState();
    hideUndoBar();
    setActiveMode(activeMode, false);
    renderMainCard(false, "undo");
    renderManagerList();
  }

  function renderMainCard(animate, enterMode) {
    const categoryToShow = getActiveCategoryToShow();
    const card = getActiveCard();
    const totalChallenges = getCardsByCategory("challenge").length;

    const update = function () {
      // Reset any swipe transforms
      cardDisplay.style.transform = "";
      cardDisplay.style.opacity = "";
      cardDisplay.classList.remove(
        "is-flying",
        "is-dragging",
        "is-tilting-left",
        "is-tilting-right"
      );
      if (cardStackBack) {
        cardStackBack.style.transform = "";
        cardStackBack.style.opacity = "";
        cardStackBack.classList.remove("is-dragging", "is-promoting");
      }
      swipeBadgeLeft.style.opacity = "0";
      swipeBadgeLeft.style.transform = "scale(0.92)";
      swipeBadgeRight.style.opacity = "0";
      swipeBadgeRight.style.transform = "scale(0.92)";

      // Empty or completed challenge deck state
      if (!card) {
        cardDisplay.classList.remove("is-swipeable");
        if (cardStackBack) {
          cardStackBack.hidden = true;
        }
        interactionArea.hidden = true;
        cardTextEl.classList.add("card-empty");
        cardStepHintEl.textContent = "";

        if (categoryToShow === "challenge" && totalChallenges > 0) {
          cardCategoryEl.textContent = "Alle Challenges gemeistert";
          cardTextEl.textContent =
            "Du hast alle " +
            totalChallenges +
            " Alltags-Challenges dieser Runde umgesetzt. Schau in deinen Fortschritt oder starte eine neue Runde.";
          deckCompleteArea.hidden = false;
        } else {
          cardCategoryEl.textContent = CATEGORY_LABELS[categoryToShow] || "Keine Karten";
          cardTextEl.textContent =
            "In dieser Kategorie sind derzeit keine Karten vorhanden. Du kannst unter „Verwalten“ neue anlegen.";
          deckCompleteArea.hidden = true;
        }
        return;
      }

      deckCompleteArea.hidden = true;
      interactionArea.hidden = false;
      if (cardStackBack) {
        cardStackBack.hidden = false;
      }
      cardDisplay.classList.add("is-swipeable");
      cardTextEl.classList.remove("card-empty");

      cardCategoryEl.textContent = CATEGORY_LABELS[card.category] || "";
      cardTextEl.textContent = card.text;

      const draft = state.drafts[card.id] || { difficulty: null, note: "" };

      if (card.category === "challenge") {
        const remaining = state.challengeQueue.length;
        cardStepHintEl.textContent =
          activeMode === "rhythm"
            ? "1 / 2 · Tag (" + remaining + " offen)"
            : remaining === 1
              ? "Noch 1 offen"
              : "Noch " + remaining + " offen";
        difficultySection.hidden = false;
        swipeBadgeLeft.textContent = "Später nochmal";
        swipeBadgeRight.textContent = "Gemacht";
        swipeCueLeft.textContent = "Später";
        swipeCueRight.textContent = "Gemacht";
        cardNoteInput.placeholder =
          "Optional: Wann heute umsetzen oder wie ist es gelaufen?";

        difficultyButtons.forEach(function (btn) {
          const isSelected = btn.dataset.difficulty === draft.difficulty;
          btn.classList.toggle("is-selected", isSelected);
          btn.setAttribute("aria-pressed", isSelected ? "true" : "false");
        });
      } else {
        cardStepHintEl.textContent =
          activeMode === "rhythm" ? "2 / 2 · Abend" : "Wiederholbar";
        difficultySection.hidden = true;
        swipeBadgeLeft.textContent = "Andere Frage";
        swipeBadgeRight.textContent = "Reflektiert";
        swipeCueLeft.textContent = "Andere Frage";
        swipeCueRight.textContent = "Reflektiert";
        cardNoteInput.placeholder = "Optional: Kurzer Gedanke zu dieser Frage";
      }

      cardNoteInput.value = draft.note || "";
      noteFeedbackEl.textContent = "";
      setNoteExpanded(false);
    };

    if (!animate) {
      update();
      triggerCardEnterAnimation(enterMode);
      return;
    }

    cardDisplay.classList.add("is-transitioning");
    window.setTimeout(function () {
      update();
      cardDisplay.classList.remove("is-transitioning");
      triggerCardEnterAnimation(enterMode);
    }, 150);
  }

  function updateDraft(cardId, patch) {
    if (!cardId) {
      return;
    }
    const existing = state.drafts[cardId] || { difficulty: null, note: "" };
    const nextDiff =
      patch.difficulty !== undefined ? patch.difficulty : existing.difficulty;
    const nextNote = patch.note !== undefined ? patch.note : existing.note;

    if (!nextDiff && !nextNote.trim()) {
      delete state.drafts[cardId];
    } else {
      state.drafts[cardId] = {
        difficulty: nextDiff,
        note: nextNote,
        updatedAt: new Date().toISOString()
      };
    }
    saveState();
  }

  function completeCurrentCard() {
    const card = getActiveCard();
    if (!card) {
      return;
    }
    const draft = state.drafts[card.id] || { difficulty: null, note: "" };
    const now = new Date().toISOString();

    state.history.unshift({
      id: "h-" + Date.now() + "-" + Math.random().toString(36).slice(2, 7),
      cardId: card.id,
      category: card.category,
      text: card.text,
      difficulty: card.category === "challenge" ? draft.difficulty || null : null,
      note: (draft.note || "").trim(),
      completedAt: now
    });

    if (card.category === "challenge") {
      state.completedChallenges[card.id] = {
        difficulty: draft.difficulty || null,
        note: (draft.note || "").trim(),
        completedAt: now
      };
      state.challengeQueue = state.challengeQueue.filter(function (id) {
        return id !== card.id;
      });
      delete state.drafts[card.id];

      // In Tages-Rhythmus: after Challenge -> Evening Reflection
      if (activeMode === "rhythm" && getCardsByCategory("reflection").length > 0) {
        state.rhythmStep = "reflection";
      }
    } else {
      // Reflection stays in the deck forever; rotate to another question for next time
      delete state.drafts[card.id];
      pickNextReflection(true);

      // In Tages-Rhythmus: after Reflection -> Next Challenge
      if (activeMode === "rhythm") {
        state.rhythmStep = "challenge";
      }
    }

    saveState();
    renderMainCard(false);
  }

  function skipCurrentCard() {
    const card = getActiveCard();
    if (!card) {
      return;
    }

    if (card.category === "challenge") {
      // Remove from front and re-insert at a random position in the remaining stack
      const rest = state.challengeQueue.slice(1);
      if (rest.length === 0) {
        state.challengeQueue = [card.id];
      } else {
        // Insert at index 1..rest.length so the user sees a different challenge right away
        const insertIndex = 1 + Math.floor(Math.random() * rest.length);
        rest.splice(insertIndex, 0, card.id);
        state.challengeQueue = rest;
      }
    } else {
      // Reflection simply switches to another question without removing it
      pickNextReflection(true);
    }

    saveState();
    renderMainCard(false);
  }

  function animateCardAction(direction) {
    const activeCard = getActiveCard();
    if (isAnimatingSwipe || !activeCard) {
      return;
    }
    isAnimatingSwipe = true;
    const undoSnapshot = {
      state: JSON.parse(JSON.stringify(state)),
      activeMode: activeMode
    };
    const undoMessage =
      direction === "right"
        ? activeCard.category === "challenge"
          ? "Als gemacht gespeichert"
          : "Reflexion gespeichert"
        : activeCard.category === "challenge"
          ? "Zurück in den Stapel gelegt"
          : "Nächste Frage gewählt";

    triggerHaptic(12);
    cardDisplay.classList.remove("is-entering", "is-undo-entering", "is-dragging");
    if (cardStackBack) {
      cardStackBack.classList.remove("is-dragging");
    }

    // Continue smoothly from current dragged transform out past the viewport edge
    window.requestAnimationFrame(function () {
      const flyDistance = Math.max(window.innerWidth * 0.72, 420);
      const sign = direction === "right" ? 1 : -1;

      cardDisplay.classList.add("is-flying");
      cardDisplay.style.transform =
        "translateX(" +
        Math.round(sign * flyDistance) +
        "px) translateY(32px) rotate(" +
        sign * 26 +
        "deg) scale(1.02, 0.97)";
      cardDisplay.style.opacity = "0";

      if (direction === "right") {
        swipeBadgeRight.style.opacity = "1";
        swipeBadgeRight.style.transform = "scale(1)";
        swipeBadgeLeft.style.opacity = "0";
      } else {
        swipeBadgeLeft.style.opacity = "1";
        swipeBadgeLeft.style.transform = "scale(1)";
        swipeBadgeRight.style.opacity = "0";
      }

      if (cardStackBack) {
        cardStackBack.style.transform = "";
        cardStackBack.style.opacity = "";
        cardStackBack.classList.add("is-promoting");
      }

      window.setTimeout(function () {
        if (direction === "right") {
          completeCurrentCard();
        } else {
          skipCurrentCard();
        }
        showUndoBar(undoMessage, undoSnapshot);
        isAnimatingSwipe = false;
      }, 280);
    });
  }

  function resetAllProgress() {
    state.completedChallenges = {};
    state.history = [];
    state.drafts = {};
    state.challengeQueue = shuffleArray(
      getCardsByCategory("challenge").map(function (c) {
        return c.id;
      })
    );
    state.rhythmStep = "challenge";
    pickNextReflection(false);
    saveState();
    resetConfirmBox.hidden = true;
    resetProgressBtn.hidden = false;
    renderProgressPanel();
    progressCaptionEl.textContent =
      "Fortschritt und alle gemachten Karten wurden vollständig zurückgesetzt.";
    renderMainCard(false);
    renderManagerList();
  }

  function restartChallengeRound() {
    state.completedChallenges = {};
    state.challengeQueue = shuffleArray(
      getCardsByCategory("challenge").map(function (c) {
        return c.id;
      })
    );
    state.rhythmStep = "challenge";
    saveState();
    renderMainCard(true);
  }

  // Pointer / Touch Swipe Handler (with Flick velocity + full back-card promotion)
  function initSwipeGestures() {
    let startX = 0;
    let startY = 0;
    let startTime = 0;
    let lastX = 0;
    let lastTime = 0;
    let velocityX = 0;
    let currentX = 0;
    let dragging = false;
    let crossedThreshold = false;
    let axisLocked = null; // "x" | "y" | null
    let pointerId = null;

    cardDisplay.addEventListener("pointerdown", function (event) {
      if (isAnimatingSwipe || !getActiveCard()) {
        return;
      }
      if (event.button && event.button !== 0) {
        return;
      }
      if (event.target.closest("button, textarea, input, select")) {
        return;
      }

      startX = event.clientX;
      startY = event.clientY;
      startTime = performance.now();
      lastX = startX;
      lastTime = startTime;
      velocityX = 0;
      currentX = 0;
      dragging = true;
      crossedThreshold = false;
      axisLocked = null;
      pointerId = event.pointerId;
      cardDisplay.classList.remove("is-entering", "is-undo-entering");
      cardDisplay.setPointerCapture(pointerId);
    });

    cardDisplay.addEventListener("pointermove", function (event) {
      if (!dragging || event.pointerId !== pointerId) {
        return;
      }
      const now = performance.now();
      const dx = event.clientX - startX;
      const dy = event.clientY - startY;

      if (!axisLocked) {
        if (Math.abs(dx) < 8 && Math.abs(dy) < 8) {
          return;
        }
        axisLocked = Math.abs(dx) >= Math.abs(dy) ? "x" : "y";
        if (axisLocked === "y") {
          dragging = false;
          return;
        }
        cardDisplay.classList.add("is-dragging");
        if (cardStackBack) {
          cardStackBack.classList.add("is-dragging");
        }
      }

      const dt = Math.max(1, now - lastTime);
      velocityX = (event.clientX - lastX) / dt;
      lastX = event.clientX;
      lastTime = now;

      currentX = dx;
      const ratio = Math.min(1, Math.abs(dx) / SWIPE_THRESHOLD);

      if (ratio >= 1 && !crossedThreshold) {
        crossedThreshold = true;
        triggerHaptic(8);
      } else if (ratio < 0.85 && crossedThreshold) {
        crossedThreshold = false;
      }

      // Tinder-style pendulum tilt pivoting from bottom center
      const rotation = Math.max(-22, Math.min(22, dx * 0.12));
      const arcY = Math.min(18, Math.abs(dx) * 0.06);
      const stretchX = 1 + ratio * 0.018;
      const squashY = 1 - ratio * 0.015;
      cardDisplay.style.transform =
        "translateX(" +
        dx +
        "px) translateY(" +
        arcY.toFixed(1) +
        "px) rotate(" +
        rotation.toFixed(2) +
        "deg) scale(" +
        stretchX.toFixed(3) +
        ", " +
        squashY.toFixed(3) +
        ")";

      if (cardStackBack) {
        const liftY = 12 * (1 - ratio);
        const backScale = 0.95 + ratio * 0.05;
        const backOpacity = 0.88 + ratio * 0.12;
        cardStackBack.style.transform =
          "translateY(" +
          liftY.toFixed(1) +
          "px) scale(" +
          backScale.toFixed(3) +
          ")";
        cardStackBack.style.opacity = backOpacity.toFixed(3);
      }

      if (dx > 16) {
        cardDisplay.classList.add("is-tilting-right");
        cardDisplay.classList.remove("is-tilting-left");
        swipeBadgeRight.style.opacity = String(ratio);
        swipeBadgeRight.style.transform =
          "scale(" + (0.92 + ratio * 0.08).toFixed(3) + ")";
        swipeBadgeLeft.style.opacity = "0";
      } else if (dx < -16) {
        cardDisplay.classList.add("is-tilting-left");
        cardDisplay.classList.remove("is-tilting-right");
        swipeBadgeLeft.style.opacity = String(ratio);
        swipeBadgeLeft.style.transform =
          "scale(" + (0.92 + ratio * 0.08).toFixed(3) + ")";
        swipeBadgeRight.style.opacity = "0";
      } else {
        cardDisplay.classList.remove("is-tilting-left", "is-tilting-right");
        swipeBadgeLeft.style.opacity = "0";
        swipeBadgeRight.style.opacity = "0";
      }
    });

    function finishDrag(event) {
      if (!dragging || event.pointerId !== pointerId) {
        return;
      }
      dragging = false;
      try {
        cardDisplay.releasePointerCapture(pointerId);
      } catch (err) {
        // Ignore if already released
      }

      if (axisLocked !== "x") {
        return;
      }

      const elapsed = Math.max(1, performance.now() - startTime);
      const avgVelocity = currentX / elapsed;
      const effectiveVelocity =
        Math.abs(velocityX) > Math.abs(avgVelocity) ? velocityX : avgVelocity;

      const isFlickRight =
        currentX >= FLICK_MIN_DISTANCE && effectiveVelocity >= FLICK_MIN_VELOCITY;
      const isFlickLeft =
        currentX <= -FLICK_MIN_DISTANCE && effectiveVelocity <= -FLICK_MIN_VELOCITY;

      if (currentX >= SWIPE_THRESHOLD || isFlickRight) {
        animateCardAction("right");
      } else if (currentX <= -SWIPE_THRESHOLD || isFlickLeft) {
        animateCardAction("left");
      } else {
        cardDisplay.classList.remove(
          "is-dragging",
          "is-tilting-left",
          "is-tilting-right"
        );
        cardDisplay.style.transform = "";
        if (cardStackBack) {
          cardStackBack.classList.remove("is-dragging");
          cardStackBack.style.transform = "";
          cardStackBack.style.opacity = "";
        }
        swipeBadgeLeft.style.opacity = "0";
        swipeBadgeRight.style.opacity = "0";
      }
    }

    cardDisplay.addEventListener("pointerup", finishDrag);
    cardDisplay.addEventListener("pointercancel", finishDrag);
  }

  // Progress / Motivation Booster Panel
  function openProgress() {
    resetConfirmBox.hidden = true;
    resetProgressBtn.hidden = false;
    renderProgressPanel();
    progressBackdrop.hidden = false;
    progressPanel.hidden = false;
    closeProgressBtn.focus();
  }

  function closeProgress() {
    progressBackdrop.hidden = true;
    progressPanel.hidden = true;
    openProgressBtn.focus();
  }

  function renderProgressPanel() {
    const totalChallenges = getCardsByCategory("challenge").length;
    const completedIds = Object.keys(state.completedChallenges);
    const doneChallenges = completedIds.length;
    const percent =
      totalChallenges > 0 ? Math.round((doneChallenges / totalChallenges) * 100) : 0;

    progressFractionEl.textContent = doneChallenges + " / " + totalChallenges;
    progressPercentEl.textContent = percent + " %";
    progressBarFillEl.style.width = percent + "%";

    const challengeHistory = state.history.filter(function (h) {
      return h.category === "challenge";
    });
    const hardCount = challengeHistory.filter(function (h) {
      return h.difficulty === "fordernd";
    }).length;
    const reflectionCount = state.history.filter(function (h) {
      return h.category === "reflection";
    }).length;

    statChallengesDoneEl.textContent = String(challengeHistory.length);
    statHardDoneEl.textContent = String(hardCount);
    statReflectionsDoneEl.textContent = String(reflectionCount);

    if (challengeHistory.length === 0 && reflectionCount === 0) {
      progressCaptionEl.textContent =
        "Jede abgeschlossene Challenge und Reflexion erscheint hier als konkreter Nachweis deines Fortschritts.";
    } else if (hardCount > 0) {
      progressCaptionEl.textContent =
        "Du hast bereits " +
        hardCount +
        (hardCount === 1 ? " fordernde Challenge" : " fordernde Challenges") +
        " durchgezogen – genau diese Momente stärken deine Selbstwirksamkeit.";
    } else if (doneChallenges === totalChallenges && totalChallenges > 0) {
      progressCaptionEl.textContent =
        "Alle Challenges der aktuellen Runde sind geschafft. Du kannst jederzeit eine neue Runde starten.";
    } else {
      progressCaptionEl.textContent =
        "Konstante kleine Schritte wirken stärker als seltene große Vorhaben.";
    }

    const filter = historyFilterSelect.value;
    const filteredHistory =
      filter === "all"
        ? state.history
        : state.history.filter(function (h) {
            return h.category === filter;
          });

    historyCountEl.textContent = String(filteredHistory.length);
    historyListEl.innerHTML = "";

    if (filteredHistory.length === 0) {
      const empty = document.createElement("li");
      empty.className = "list-empty";
      empty.textContent = "Noch keine absolvierten Karten in dieser Ansicht.";
      historyListEl.appendChild(empty);
      return;
    }

    filteredHistory.forEach(function (item) {
      const li = document.createElement("li");
      li.className = "card-item";

      const meta = document.createElement("div");
      meta.className = "card-item-meta";

      const leftSpan = document.createElement("span");
      leftSpan.textContent =
        (CATEGORY_LABELS[item.category] || "") +
        (item.completedAt ? " · " + formatDate(item.completedAt) : "");
      meta.appendChild(leftSpan);

      const badges = document.createElement("div");
      badges.className = "card-item-badges";

      if (item.difficulty && DIFFICULTY_LABELS[item.difficulty]) {
        const diffBadge = document.createElement("span");
        diffBadge.className = "card-item-status";
        diffBadge.textContent = DIFFICULTY_LABELS[item.difficulty];
        badges.appendChild(diffBadge);
      }

      const doneBadge = document.createElement("span");
      doneBadge.className = "card-item-status is-done";
      doneBadge.textContent =
        item.category === "challenge" ? "Gemacht" : "Reflektiert";
      badges.appendChild(doneBadge);

      meta.appendChild(badges);

      const textP = document.createElement("p");
      textP.className = "card-item-text";
      textP.textContent = item.text;

      li.appendChild(meta);
      li.appendChild(textP);

      if (item.note && item.note.trim()) {
        const noteP = document.createElement("p");
        noteP.className = "card-item-note";
        noteP.textContent = item.note.trim();
        li.appendChild(noteP);
      }

      historyListEl.appendChild(li);
    });
  }

  // Theme management (auto-follows system preference, with manual override)
  const colorSchemeMedia =
    window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;

  function getSystemTheme() {
    return colorSchemeMedia && colorSchemeMedia.matches ? "dark" : "light";
  }

  function initTheme() {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === "dark" || saved === "light") {
      applyTheme(saved);
    } else {
      applyTheme(getSystemTheme());
    }

    if (colorSchemeMedia) {
      const onSystemThemeChange = function (event) {
        // When the OS switches automatically, follow the system and clear stale manual override
        localStorage.removeItem(THEME_KEY);
        applyTheme(event.matches ? "dark" : "light");
      };
      if (typeof colorSchemeMedia.addEventListener === "function") {
        colorSchemeMedia.addEventListener("change", onSystemThemeChange);
      } else if (typeof colorSchemeMedia.addListener === "function") {
        colorSchemeMedia.addListener(onSystemThemeChange);
      }
    }
  }

  function applyTheme(theme) {
    const isDark = theme === "dark";
    document.documentElement.setAttribute("data-theme", theme);
    iconMoon.hidden = isDark;
    iconSun.hidden = !isDark;
    themeToggleBtn.setAttribute(
      "aria-label",
      isDark ? "Hellen Modus aktivieren" : "Dunklen Modus aktivieren"
    );
    themeToggleBtn.setAttribute(
      "title",
      isDark ? "Heller Modus" : "Dunkler Modus"
    );
    if (themeColorMeta) {
      themeColorMeta.setAttribute("content", THEME_COLORS[theme] || THEME_COLORS.light);
    }
  }

  function toggleTheme() {
    const current = document.documentElement.getAttribute("data-theme");
    const next = current === "dark" ? "light" : "dark";
    if (next === getSystemTheme()) {
      localStorage.removeItem(THEME_KEY);
    } else {
      localStorage.setItem(THEME_KEY, next);
    }
    applyTheme(next);
  }

  // Management panel
  function openManager() {
    backupFeedbackEl.textContent = "";
    renderManagerList();
    managerBackdrop.hidden = false;
    managerPanel.hidden = false;
    closeManagerBtn.focus();
  }

  function closeManager() {
    managerBackdrop.hidden = true;
    managerPanel.hidden = true;
    openManagerBtn.focus();
  }

  function renderManagerList() {
    const listFilter = managerFilterSelect.value;
    const cards = getCardsByCategory(listFilter);
    cardsCountEl.textContent = String(cards.length);
    cardsListEl.innerHTML = "";

    if (cards.length === 0) {
      const emptyItem = document.createElement("li");
      emptyItem.className = "list-empty";
      emptyItem.textContent = "Keine Karten in dieser Ansicht.";
      cardsListEl.appendChild(emptyItem);
      return;
    }

    cards.forEach(function (card) {
      const completed = state.completedChallenges[card.id];
      const draft = state.drafts[card.id];
      const li = document.createElement("li");
      li.className = "card-item";

      const meta = document.createElement("div");
      meta.className = "card-item-meta";

      const catSpan = document.createElement("span");
      catSpan.textContent = CATEGORY_LABELS[card.category] || "";
      meta.appendChild(catSpan);

      const statusSpan = document.createElement("span");
      statusSpan.className = "card-item-status";
      if (card.category === "challenge") {
        if (completed) {
          statusSpan.classList.add("is-done");
          statusSpan.textContent = completed.difficulty
            ? "Gemacht · " + DIFFICULTY_LABELS[completed.difficulty]
            : "Gemacht";
        } else {
          statusSpan.textContent = "Im Stapel";
        }
      } else {
        const count = state.history.filter(function (h) {
          return h.cardId === card.id;
        }).length;
        statusSpan.textContent =
          count > 0 ? count + "x reflektiert" : "Wiederholbar";
      }
      meta.appendChild(statusSpan);

      const textP = document.createElement("p");
      textP.className = "card-item-text";
      textP.textContent = card.text;

      li.appendChild(meta);
      li.appendChild(textP);

      const displayNote =
        (completed && completed.note) || (draft && draft.note) || "";
      if (displayNote.trim()) {
        const noteP = document.createElement("p");
        noteP.className = "card-item-note";
        noteP.textContent = displayNote.trim();
        li.appendChild(noteP);
      }

      const actions = document.createElement("div");
      actions.className = "card-item-actions";

      const showBtn = document.createElement("button");
      showBtn.type = "button";
      showBtn.className = "item-action-btn";
      showBtn.textContent = "Anzeigen";
      showBtn.addEventListener("click", function () {
        if (card.category === "challenge") {
          // Bring card to front of challenge queue (re-open if completed)
          delete state.completedChallenges[card.id];
          state.challengeQueue = [card.id].concat(
            state.challengeQueue.filter(function (id) {
              return id !== card.id;
            })
          );
          if (activeMode === "reflection") {
            setActiveMode("challenge", false);
          } else if (activeMode === "rhythm") {
            state.rhythmStep = "challenge";
          }
        } else {
          state.currentReflectionId = card.id;
          if (activeMode === "challenge") {
            setActiveMode("reflection", false);
          } else if (activeMode === "rhythm") {
            state.rhythmStep = "reflection";
          }
        }
        saveState();
        renderMainCard(false);
        closeManager();
      });

      const deleteBtn = document.createElement("button");
      deleteBtn.type = "button";
      deleteBtn.className = "item-action-btn";
      deleteBtn.textContent = "Löschen";
      deleteBtn.addEventListener("click", function () {
        deleteCard(card.id);
      });

      actions.appendChild(showBtn);
      actions.appendChild(deleteBtn);
      li.appendChild(actions);

      cardsListEl.appendChild(li);
    });
  }

  function deleteCard(cardId) {
    state.cards = state.cards.filter(function (card) {
      return card.id !== cardId;
    });
    state.challengeQueue = state.challengeQueue.filter(function (id) {
      return id !== cardId;
    });
    delete state.completedChallenges[cardId];
    delete state.drafts[cardId];
    if (state.currentReflectionId === cardId) {
      pickNextReflection(false);
    }
    state.deleted[cardId] = new Date().toISOString();
    saveState();
    renderMainCard(false);
    renderManagerList();
  }

  function setActiveMode(mode, shouldRender) {
    activeMode = mode;
    filterButtons.forEach(function (btn) {
      const isActive = btn.dataset.filter === mode;
      btn.classList.toggle("is-active", isActive);
      btn.setAttribute("aria-pressed", isActive ? "true" : "false");
    });
    if (shouldRender) {
      renderMainCard(true);
    }
  }

  // Base64URL + Compression helpers for 1-click Sync-Link
  function bytesToBase64Url(bytes) {
    let binary = "";
    const chunkSize = 0x8000;
    for (let i = 0; i < bytes.length; i += chunkSize) {
      binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunkSize));
    }
    return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }

  function base64UrlToBytes(str) {
    let base64 = str.replace(/-/g, "+").replace(/_/g, "/");
    while (base64.length % 4 !== 0) {
      base64 += "=";
    }
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  }

  async function readStreamToUint8Array(stream) {
    const response = new Response(stream);
    const buffer = await response.arrayBuffer();
    return new Uint8Array(buffer);
  }

  function buildExportPayload() {
    return {
      version: 3,
      exportedAt: new Date().toISOString(),
      cards: state.cards,
      challengeQueue: state.challengeQueue,
      completedChallenges: state.completedChallenges,
      rhythmStep: state.rhythmStep,
      currentReflectionId: state.currentReflectionId,
      drafts: state.drafts,
      history: state.history,
      deleted: state.deleted
    };
  }

  async function encodeSyncPayload(stateObj) {
    const json = JSON.stringify({
      version: 3,
      cards: stateObj.cards,
      challengeQueue: stateObj.challengeQueue,
      completedChallenges: stateObj.completedChallenges,
      rhythmStep: stateObj.rhythmStep,
      currentReflectionId: stateObj.currentReflectionId,
      drafts: stateObj.drafts,
      history: stateObj.history,
      deleted: stateObj.deleted
    });
    const rawBytes = new TextEncoder().encode(json);

    if (typeof CompressionStream === "function") {
      const cs = new CompressionStream("deflate-raw");
      const writer = cs.writable.getWriter();
      writer.write(rawBytes);
      writer.close();
      const compressed = await readStreamToUint8Array(cs.readable);
      return "z." + bytesToBase64Url(compressed);
    }

    return "u." + bytesToBase64Url(rawBytes);
  }

  async function decodeSyncPayload(encoded) {
    const mode = encoded.slice(0, 2);
    const body = encoded.slice(2);
    const bytes = base64UrlToBytes(body);
    let plainBytes = bytes;

    if (mode === "z.") {
      if (typeof DecompressionStream !== "function") {
        throw new Error("Komprimierter Link wird von diesem Browser nicht unterstützt.");
      }
      const ds = new DecompressionStream("deflate-raw");
      const writer = ds.writable.getWriter();
      writer.write(bytes);
      writer.close();
      plainBytes = await readStreamToUint8Array(ds.readable);
    } else if (mode !== "u.") {
      throw new Error("Unbekanntes Link-Format.");
    }

    const json = new TextDecoder().decode(plainBytes);
    return normalizeState(JSON.parse(json));
  }

  function exportStateAsJson() {
    const payload = buildExportPayload();
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json"
    });
    const url = URL.createObjectURL(blob);
    const datePart = new Date().toISOString().slice(0, 10);
    const link = document.createElement("a");
    link.href = url;
    link.download = "impulskarten-stand-" + datePart + ".json";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    backupFeedbackEl.textContent = "Stand wurde als JSON exportiert.";
  }

  async function shareCurrentState() {
    backupFeedbackEl.textContent = "";
    const isHttp =
      window.location.protocol === "https:" || window.location.protocol === "http:";

    try {
      if (isHttp) {
        const encoded = await encodeSyncPayload(state);
        const baseUrl = window.location.href.split("#")[0];
        const shareUrl = baseUrl + SYNC_HASH_PREFIX + encoded;

        if (shareUrl.length <= MAX_SYNC_URL_LENGTH) {
          if (navigator.share) {
            try {
              await navigator.share({
                title: "Impulskarten",
                text: "Aktueller Stand für Impulskarten",
                url: shareUrl
              });
              backupFeedbackEl.textContent = "Sync-Link geteilt.";
              return;
            } catch (shareErr) {
              if (shareErr && shareErr.name === "AbortError") {
                return;
              }
            }
          }

          if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(shareUrl);
            backupFeedbackEl.textContent =
              "Sync-Link in die Zwischenablage kopiert. Auf dem anderen Gerät einfach öffnen.";
            return;
          }
        }
      }

      const jsonText = JSON.stringify(buildExportPayload(), null, 2);
      const datePart = new Date().toISOString().slice(0, 10);
      const fileName = "impulskarten-stand-" + datePart + ".json";

      if (typeof File === "function" && navigator.canShare && navigator.share) {
        const file = new File([jsonText], fileName, { type: "application/json" });
        if (navigator.canShare({ files: [file] })) {
          try {
            await navigator.share({
              title: "Impulskarten-Stand",
              files: [file]
            });
            backupFeedbackEl.textContent = "Stand als JSON-Datei geteilt.";
            return;
          } catch (fileShareErr) {
            if (fileShareErr && fileShareErr.name === "AbortError") {
              return;
            }
          }
        }
      }

      exportStateAsJson();
    } catch (err) {
      backupFeedbackEl.textContent =
        "Teilen nicht möglich – bitte stattdessen „JSON exportieren“ nutzen.";
    }
  }

  function formatMergeFeedback(stats) {
    const parts = [];
    if (stats.addedCards > 0) {
      parts.push(
        stats.addedCards + (stats.addedCards === 1 ? " neue Karte" : " neue Karten")
      );
    }
    if (stats.removedCards > 0) {
      parts.push(
        stats.removedCards +
          (stats.removedCards === 1 ? " gelöschte Karte" : " gelöschte Karten")
      );
    }
    if (stats.updatedEntries > 0) {
      parts.push(
        stats.updatedEntries +
          (stats.updatedEntries === 1 ? " neuer Eintrag" : " neue Einträge")
      );
    }
    if (parts.length === 0) {
      return "Stand war bereits aktuell.";
    }
    return "Zusammengeführt: " + parts.join(", ") + ".";
  }

  function openSyncDialog(incomingState) {
    pendingSyncState = incomingState;
    const cardCount = incomingState.cards.length;
    const historyCount = incomingState.history.length;
    syncDialogSummary.textContent =
      "Der geteilte Link enthält " +
      cardCount +
      (cardCount === 1 ? " Karte" : " Karten") +
      " und " +
      historyCount +
      (historyCount === 1 ? " absolvierten Eintrag" : " absolvierte Einträge") +
      ". Bestehende Daten bleiben erhalten; neuere Änderungen werden ergänzt.";

    syncBackdrop.hidden = false;
    syncDialog.hidden = false;
    confirmSyncBtn.focus();
  }

  function closeSyncDialog() {
    pendingSyncState = null;
    syncBackdrop.hidden = true;
    syncDialog.hidden = true;
  }

  function confirmSyncMerge() {
    if (!pendingSyncState) {
      closeSyncDialog();
      return;
    }
    const result = mergeStates(state, pendingSyncState);
    state = result.state;
    saveState();
    closeSyncDialog();
    renderMainCard(false);
    renderManagerList();
    backupFeedbackEl.textContent = formatMergeFeedback(result.stats);
  }

  async function checkIncomingSyncHash() {
    const hash = window.location.hash || "";
    if (!hash.startsWith(SYNC_HASH_PREFIX)) {
      return;
    }

    const encoded = hash.slice(SYNC_HASH_PREFIX.length).trim();
    if (window.history && window.history.replaceState) {
      window.history.replaceState(
        null,
        "",
        window.location.pathname + window.location.search
      );
    } else {
      window.location.hash = "";
    }

    if (!encoded) {
      return;
    }

    try {
      const incoming = await decodeSyncPayload(encoded);
      openSyncDialog(incoming);
    } catch (err) {
      openManager();
      backupFeedbackEl.textContent =
        "Der Sync-Link konnte nicht gelesen werden (ungültiges oder unvollständiges Format).";
    }
  }

  function handleImportFile(event) {
    const file = event.target.files && event.target.files[0];
    if (!file) {
      return;
    }

    const reader = new FileReader();
    reader.onload = function () {
      try {
        const parsed = JSON.parse(String(reader.result));
        const normalized = normalizeState(parsed);
        const result = mergeStates(state, normalized);
        state = result.state;
        saveState();
        renderMainCard(false);
        renderManagerList();
        backupFeedbackEl.textContent = formatMergeFeedback(result.stats);
      } catch (err) {
        backupFeedbackEl.textContent =
          "Import fehlgeschlagen: Bitte eine gültige JSON-Datei wählen.";
      } finally {
        importFileInput.value = "";
      }
    };
    reader.onerror = function () {
      backupFeedbackEl.textContent = "Datei konnte nicht gelesen werden.";
      importFileInput.value = "";
    };
    reader.readAsText(file);
  }

  function registerServiceWorker() {
    const isSecureOrLocal =
      window.location.protocol === "https:" ||
      window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1";

    if ("serviceWorker" in navigator && isSecureOrLocal) {
      window.addEventListener("load", function () {
        navigator.serviceWorker.register("./sw.js").catch(function () {
          // Ignore SW registration errors silently
        });
      });
    }
  }

  // Event listeners
  filterButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      setActiveMode(btn.dataset.filter, true);
    });
  });

  themeToggleBtn.addEventListener("click", toggleTheme);

  difficultyButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      const card = getActiveCard();
      if (!card || card.category !== "challenge") {
        return;
      }
      const clicked = btn.dataset.difficulty;
      const existing = state.drafts[card.id];
      const nextDiff =
        existing && existing.difficulty === clicked ? null : clicked;
      updateDraft(card.id, { difficulty: nextDiff });

      difficultyButtons.forEach(function (b) {
        const isSelected = b.dataset.difficulty === nextDiff;
        b.classList.toggle("is-selected", isSelected);
        b.setAttribute("aria-pressed", isSelected ? "true" : "false");
      });
    });
  });

  toggleNoteBtn.addEventListener("click", function () {
    const isCurrentlyHidden = noteBox.hidden;
    setNoteExpanded(isCurrentlyHidden);
    if (isCurrentlyHidden) {
      cardNoteInput.focus();
    }
  });

  cardNoteInput.addEventListener("input", function () {
    const card = getActiveCard();
    if (!card) {
      return;
    }
    updateDraft(card.id, { note: cardNoteInput.value });
    noteFeedbackEl.textContent = "Gespeichert";
    window.clearTimeout(noteFeedbackTimer);
    noteFeedbackTimer = window.setTimeout(function () {
      noteFeedbackEl.textContent = "";
    }, 1300);
  });

  restartChallengesBtn.addEventListener("click", restartChallengeRound);
  undoBtn.addEventListener("click", performUndo);

  openProgressBtn.addEventListener("click", openProgress);
  closeProgressBtn.addEventListener("click", closeProgress);
  progressBackdrop.addEventListener("click", closeProgress);
  historyFilterSelect.addEventListener("change", renderProgressPanel);
  resetProgressBtn.addEventListener("click", function () {
    resetProgressBtn.hidden = true;
    resetConfirmBox.hidden = false;
  });
  cancelResetBtn.addEventListener("click", function () {
    resetConfirmBox.hidden = true;
    resetProgressBtn.hidden = false;
  });
  confirmResetBtn.addEventListener("click", resetAllProgress);

  openManagerBtn.addEventListener("click", openManager);
  closeManagerBtn.addEventListener("click", closeManager);
  managerBackdrop.addEventListener("click", closeManager);

  confirmSyncBtn.addEventListener("click", confirmSyncMerge);
  cancelSyncBtn.addEventListener("click", closeSyncDialog);
  syncBackdrop.addEventListener("click", closeSyncDialog);

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") {
      if (!syncDialog.hidden) {
        closeSyncDialog();
      } else if (!progressPanel.hidden) {
        closeProgress();
      } else if (!managerPanel.hidden) {
        closeManager();
      }
      return;
    }

    // Keyboard arrow support as companion to swiping when no modal or input is focused
    const isModalOpen =
      !syncDialog.hidden || !progressPanel.hidden || !managerPanel.hidden;
    const isTyping =
      document.activeElement &&
      /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName);
    if (isModalOpen || isTyping) {
      return;
    }
    if (event.key === "ArrowRight") {
      animateCardAction("right");
    } else if (event.key === "ArrowLeft") {
      animateCardAction("left");
    }
  });

  addCardForm.addEventListener("submit", function (event) {
    event.preventDefault();
    const text = newCardTextInput.value.trim();
    if (!text) {
      return;
    }

    const category =
      newCardCategorySelect.value === "reflection" ? "reflection" : "challenge";
    const newCard = {
      id: "custom-" + Date.now() + "-" + Math.random().toString(36).slice(2, 7),
      category: category,
      text: text,
      updatedAt: new Date().toISOString()
    };

    state.cards.unshift(newCard);
    delete state.deleted[newCard.id];
    if (category === "challenge") {
      state.challengeQueue.unshift(newCard.id);
    } else if (!state.currentReflectionId) {
      state.currentReflectionId = newCard.id;
    }
    saveState();

    newCardTextInput.value = "";
    renderManagerList();
    renderMainCard(false);
  });

  managerFilterSelect.addEventListener("change", renderManagerList);
  shareSyncBtn.addEventListener("click", shareCurrentState);
  exportBtn.addEventListener("click", exportStateAsJson);
  importBtn.addEventListener("click", function () {
    importFileInput.click();
  });
  importFileInput.addEventListener("change", handleImportFile);
  window.addEventListener("hashchange", checkIncomingSyncHash);

  // Initialize
  initTheme();
  initSwipeGestures();
  renderMainCard(false);
  registerServiceWorker();
  checkIncomingSyncHash();
})();
