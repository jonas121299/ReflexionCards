(function () {
  "use strict";

  // =========================================================================
  // 1. Constants & Configuration
  // =========================================================================
  const CONFIG = {
    STORAGE_KEY: "impulskarten_state_v1",
    THEME_KEY: "impulskarten_theme",
    SYNC_HASH_PREFIX: "#sync=",
    MAX_SYNC_URL_LENGTH: 8000,
    MAX_IMPORT_BYTES: 2 * 1024 * 1024, // 2 MB guard
    MAX_HISTORY_ITEMS: 300,
    SWIPE_THRESHOLD: 85,
    FLICK_MIN_DISTANCE: 42,
    FLICK_MIN_VELOCITY: 0.45,
    UNDO_TIMEOUT_MS: 5000,
    DEFAULT_TIMESTAMP: "1970-01-01T00:00:00.000Z"
  };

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

  // =========================================================================
  // 2. Pure Utilities
  // =========================================================================
  const hasOwn = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);

  function toTimestamp(iso) {
    if (typeof iso !== "string") return 0;
    const ms = Date.parse(iso);
    return Number.isNaN(ms) ? 0 : ms;
  }

  function normalizeDifficulty(value) {
    if (value === "mittel") return "angemessen";
    return value && hasOwn(DIFFICULTY_LABELS, value) ? value : null;
  }

  function cloneDeep(obj) {
    if (typeof structuredClone === "function") {
      return structuredClone(obj);
    }
    return JSON.parse(JSON.stringify(obj));
  }

  function shuffleArray(list) {
    const arr = list.slice();
    for (let i = arr.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  function formatDate(iso) {
    const ms = toTimestamp(iso);
    if (!ms) return "";
    try {
      return new Intl.DateTimeFormat("de-DE", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric"
      }).format(new Date(ms));
    } catch {
      return iso.slice(0, 10);
    }
  }

  function createEl(tag, className, textContent) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (textContent !== undefined) el.textContent = textContent;
    return el;
  }

  function triggerHaptic(ms) {
    if (navigator && typeof navigator.vibrate === "function") {
      try {
        navigator.vibrate(ms);
      } catch {
        // Ignore unsupported environments
      }
    }
  }

  // =========================================================================
  // 3. State Normalization, Merging & Persistence
  // =========================================================================
  function normalizeCards(rawCards) {
    const seenIds = new Set();
    const cards = [];

    rawCards.forEach((item, index) => {
      if (!item || typeof item.text !== "string" || !item.text.trim()) return;
      const id =
        typeof item.id === "string" && item.id.trim()
          ? item.id.trim()
          : `card-${Date.now()}-${index}`;

      if (seenIds.has(id)) return;
      seenIds.add(id);

      cards.push({
        id,
        category: item.category === "reflection" ? "reflection" : "challenge",
        text: item.text.trim(),
        updatedAt:
          typeof item.updatedAt === "string"
            ? item.updatedAt
            : CONFIG.DEFAULT_TIMESTAMP
      });
    });

    return { cards, seenIds };
  }

  function normalizeCompleted(rawCompleted, challengeSet) {
    const completed = {};
    if (!rawCompleted || typeof rawCompleted !== "object") return completed;

    Object.keys(rawCompleted).forEach((cardId) => {
      if (!challengeSet.has(cardId)) return;
      const item = rawCompleted[cardId];
      if (!item || typeof item !== "object") return;
      completed[cardId] = {
        difficulty: normalizeDifficulty(item.difficulty),
        note: typeof item.note === "string" ? item.note : "",
        completedAt:
          typeof item.completedAt === "string"
            ? item.completedAt
            : new Date().toISOString()
      };
    });

    return completed;
  }

  function normalizeQueue(rawQueue, challengeSet, completedChallenges) {
    const queue = [];
    const inQueue = new Set();

    if (Array.isArray(rawQueue)) {
      rawQueue.forEach((cardId) => {
        if (challengeSet.has(cardId) && !completedChallenges[cardId] && !inQueue.has(cardId)) {
          queue.push(cardId);
          inQueue.add(cardId);
        }
      });
    }

    const missing = [];
    challengeSet.forEach((cardId) => {
      if (!completedChallenges[cardId] && !inQueue.has(cardId)) {
        missing.push(cardId);
      }
    });

    return queue.concat(shuffleArray(missing));
  }

  function normalizeDrafts(raw, seenIds) {
    const drafts = {};

    if (raw.drafts && typeof raw.drafts === "object") {
      Object.keys(raw.drafts).forEach((cardId) => {
        if (!seenIds.has(cardId)) return;
        const d = raw.drafts[cardId];
        if (!d || typeof d !== "object") return;
        const difficulty = normalizeDifficulty(d.difficulty);
        const note = typeof d.note === "string" ? d.note : "";
        if (difficulty || note.trim()) {
          drafts[cardId] = {
            difficulty,
            note,
            updatedAt:
              typeof d.updatedAt === "string" ? d.updatedAt : new Date().toISOString()
          };
        }
      });
    } else if (raw.entries && typeof raw.entries === "object") {
      // Backward compatibility for v1/v2 state exports
      Object.keys(raw.entries).forEach((cardId) => {
        if (!seenIds.has(cardId)) return;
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

    return drafts;
  }

  function normalizeHistory(rawHistory) {
    if (!Array.isArray(rawHistory)) return [];
    const seen = new Set();
    const history = [];

    rawHistory.forEach((item, idx) => {
      if (!item || typeof item !== "object" || typeof item.text !== "string") return;
      const id =
        typeof item.id === "string" && item.id.trim()
          ? item.id.trim()
          : `hist-${idx}-${Date.now()}`;
      if (seen.has(id)) return;
      seen.add(id);

      history.push({
        id,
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

    history.sort((a, b) => toTimestamp(b.completedAt) - toTimestamp(a.completedAt));
    return history.slice(0, CONFIG.MAX_HISTORY_ITEMS);
  }

  function normalizeState(raw) {
    if (!raw || !Array.isArray(raw.cards)) {
      throw new Error("Ungültiges Format: Kartenliste fehlt.");
    }

    const { cards, seenIds } = normalizeCards(raw.cards);
    const challengeSet = new Set(
      cards.filter((c) => c.category === "challenge").map((c) => c.id)
    );
    const reflectionList = cards.filter((c) => c.category === "reflection");
    const reflectionSet = new Set(reflectionList.map((c) => c.id));

    const completedChallenges = normalizeCompleted(raw.completedChallenges, challengeSet);
    const challengeQueue = normalizeQueue(raw.challengeQueue, challengeSet, completedChallenges);
    const drafts = normalizeDrafts(raw, seenIds);
    const history = normalizeHistory(raw.history);

    const deleted = {};
    if (raw.deleted && typeof raw.deleted === "object") {
      Object.keys(raw.deleted).forEach((cardId) => {
        if (typeof raw.deleted[cardId] === "string") {
          deleted[cardId] = raw.deleted[cardId];
        }
      });
    }

    let currentReflectionId =
      typeof raw.currentReflectionId === "string" && reflectionSet.has(raw.currentReflectionId)
        ? raw.currentReflectionId
        : null;
    if (!currentReflectionId && reflectionList.length > 0) {
      currentReflectionId =
        reflectionList[Math.floor(Math.random() * reflectionList.length)].id;
    }

    return {
      version: 3,
      cards,
      challengeQueue,
      completedChallenges,
      rhythmStep: raw.rhythmStep === "reflection" ? "reflection" : "challenge",
      currentReflectionId,
      drafts,
      history,
      deleted
    };
  }

  function createDefaultState() {
    const baseCards = Array.isArray(DEFAULT_CARDS)
      ? DEFAULT_CARDS.map((card) => ({
          id: String(card.id),
          category: card.category === "reflection" ? "reflection" : "challenge",
          text: String(card.text),
          updatedAt: CONFIG.DEFAULT_TIMESTAMP
        }))
      : [];

    return normalizeState({
      version: 3,
      cards: baseCards,
      challengeQueue: [],
      completedChallenges: {},
      rhythmStep: "challenge",
      currentReflectionId: null,
      drafts: {},
      history: [],
      deleted: {}
    });
  }

  function syncDefaultCards(currentState) {
    if (!Array.isArray(DEFAULT_CARDS)) return false;

    const existingMap = new Map(currentState.cards.map((c) => [c.id, c]));
    const newChallengeIds = [];
    let changed = false;

    DEFAULT_CARDS.forEach((defCard) => {
      const id = String(defCard.id);
      const category = defCard.category === "reflection" ? "reflection" : "challenge";
      const text = String(defCard.text).trim();

      if (currentState.deleted && currentState.deleted[id]) return;

      const existing = existingMap.get(id);
      if (!existing) {
        currentState.cards.push({
          id,
          category,
          text,
          updatedAt: CONFIG.DEFAULT_TIMESTAMP
        });
        if (category === "challenge" && !currentState.completedChallenges[id]) {
          newChallengeIds.push(id);
        }
        changed = true;
      } else if (existing.updatedAt === CONFIG.DEFAULT_TIMESTAMP && existing.text !== text) {
        existing.text = text;
        existing.category = category;
        changed = true;
      }
    });

    if (newChallengeIds.length > 0) {
      shuffleArray(newChallengeIds).forEach((id) => {
        const insertAt =
          currentState.challengeQueue.length > 1
            ? 1 + Math.floor(Math.random() * currentState.challengeQueue.length)
            : currentState.challengeQueue.length;
        currentState.challengeQueue.splice(insertAt, 0, id);
      });
    }

    return changed;
  }

  function serializeState(stateObj, includeExportTimestamp) {
    const payload = {
      version: 3,
      cards: stateObj.cards,
      challengeQueue: stateObj.challengeQueue,
      completedChallenges: stateObj.completedChallenges,
      rhythmStep: stateObj.rhythmStep,
      currentReflectionId: stateObj.currentReflectionId,
      drafts: stateObj.drafts,
      history: stateObj.history,
      deleted: stateObj.deleted
    };
    if (includeExportTimestamp) {
      payload.exportedAt = new Date().toISOString();
    }
    return payload;
  }

  function mergeStates(localState, incomingState) {
    const mergedDeleted = { ...localState.deleted };
    Object.entries(incomingState.deleted || {}).forEach(([cardId, ts]) => {
      if (toTimestamp(ts) >= toTimestamp(mergedDeleted[cardId])) {
        mergedDeleted[cardId] = ts;
      }
    });

    const cardMap = new Map();
    const order = [];
    const upsertCard = (card) => {
      const existing = cardMap.get(card.id);
      if (!existing) {
        cardMap.set(card.id, card);
        order.push(card.id);
      } else if (toTimestamp(card.updatedAt) > toTimestamp(existing.updatedAt)) {
        cardMap.set(card.id, card);
      }
    };

    localState.cards.forEach(upsertCard);
    incomingState.cards.forEach(upsertCard);

    const localIds = new Set(localState.cards.map((c) => c.id));
    const mergedCards = [];
    let addedCards = 0;
    let removedCards = 0;

    order.forEach((cardId) => {
      const card = cardMap.get(cardId);
      const deletedAt = mergedDeleted[cardId];
      if (deletedAt && toTimestamp(deletedAt) >= toTimestamp(card.updatedAt)) {
        if (localIds.has(cardId)) removedCards += 1;
        return;
      }
      if (!localIds.has(cardId)) addedCards += 1;
      mergedCards.push(card);
    });

    const survivingIds = new Set(mergedCards.map((c) => c.id));
    const mergedCompleted = { ...localState.completedChallenges };
    let updatedEntries = 0;

    Object.entries(incomingState.completedChallenges || {}).forEach(([cardId, inc]) => {
      if (!survivingIds.has(cardId)) return;
      const loc = mergedCompleted[cardId];
      if (!loc || toTimestamp(inc.completedAt) > toTimestamp(loc.completedAt)) {
        mergedCompleted[cardId] = inc;
        updatedEntries += 1;
      }
    });

    const mergedDrafts = {};
    survivingIds.forEach((cardId) => {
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

    const historyMap = new Map((localState.history || []).map((h) => [h.id, h]));
    (incomingState.history || []).forEach((h) => {
      if (!historyMap.has(h.id)) {
        historyMap.set(h.id, h);
        updatedEntries += 1;
      }
    });

    const merged = normalizeState({
      version: 3,
      cards: mergedCards,
      challengeQueue: localState.challengeQueue,
      completedChallenges: mergedCompleted,
      rhythmStep: localState.rhythmStep,
      currentReflectionId: localState.currentReflectionId,
      drafts: mergedDrafts,
      history: Array.from(historyMap.values()),
      deleted: mergedDeleted
    });

    return {
      state: merged,
      stats: { addedCards, removedCards, updatedEntries }
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(CONFIG.STORAGE_KEY);
      if (!raw) return createDefaultState();
      const normalized = normalizeState(JSON.parse(raw));
      if (syncDefaultCards(normalized)) {
        try {
          localStorage.setItem(CONFIG.STORAGE_KEY, JSON.stringify(normalized));
        } catch {
          // Ignore quota errors
        }
      }
      return normalized;
    } catch {
      return createDefaultState();
    }
  }

  // =========================================================================
  // 4. Sync Encoding / Decoding (Base64URL + CompressionStream)
  // =========================================================================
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
    while (base64.length % 4 !== 0) base64 += "=";
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  }

  async function transformBytesThroughStream(bytes, stream) {
    const piped = new Blob([bytes]).stream().pipeThrough(stream);
    const buffer = await new Response(piped).arrayBuffer();
    return new Uint8Array(buffer);
  }

  async function encodeSyncPayload(stateObj) {
    const json = JSON.stringify(serializeState(stateObj, false));
    const rawBytes = new TextEncoder().encode(json);
    if (typeof CompressionStream === "function") {
      const compressed = await transformBytesThroughStream(
        rawBytes,
        new CompressionStream("deflate-raw")
      );
      return "z." + bytesToBase64Url(compressed);
    }
    return "u." + bytesToBase64Url(rawBytes);
  }

  async function decodeSyncPayload(encoded) {
    const mode = encoded.slice(0, 2);
    const bytes = base64UrlToBytes(encoded.slice(2));
    let plainBytes = bytes;

    if (mode === "z.") {
      if (typeof DecompressionStream !== "function") {
        throw new Error("Komprimierter Link wird von diesem Browser nicht unterstützt.");
      }
      plainBytes = await transformBytesThroughStream(
        bytes,
        new DecompressionStream("deflate-raw")
      );
    } else if (mode !== "u.") {
      throw new Error("Unbekanntes Link-Format.");
    }

    const json = new TextDecoder().decode(plainBytes);
    return normalizeState(JSON.parse(json));
  }

  // =========================================================================
  // 5. App Runtime State & DOM References
  // =========================================================================
  let state = loadState();
  let activeMode = "rhythm";
  let pendingSyncState = null;
  let isAnimatingSwipe = false;
  let lastUndoSnapshot = null;
  let nextReflectionId = null;
  let lastPreviewKey = "";

  const timers = {
    noteFeedback: null,
    undo: null,
    cardTransition: null,
    swipeComplete: null
  };

  const dom = {
    themeColorMeta: document.getElementById("theme-color-meta"),
    filterButtons: document.querySelectorAll(".filter-btn"),
    themeToggleBtn: document.getElementById("theme-toggle-btn"),
    iconMoon: document.getElementById("icon-moon"),
    iconSun: document.getElementById("icon-sun"),

    openProgressBtn: document.getElementById("open-progress-btn"),
    closeProgressBtn: document.getElementById("close-progress-btn"),
    progressBackdrop: document.getElementById("progress-backdrop"),
    progressPanel: document.getElementById("progress-panel"),

    openManagerBtn: document.getElementById("open-manager-btn"),
    closeManagerBtn: document.getElementById("close-manager-btn"),
    managerBackdrop: document.getElementById("manager-backdrop"),
    managerPanel: document.getElementById("manager-panel"),

    cardStackLip: document.getElementById("card-stack-lip"),
    cardNext: document.getElementById("card-next"),
    cardNextCategory: document.getElementById("card-next-category"),
    cardNextStepHint: document.getElementById("card-next-step-hint"),
    cardNextText: document.getElementById("card-next-text"),
    swipeBadgeLeft: document.getElementById("swipe-badge-left"),
    swipeBadgeRight: document.getElementById("swipe-badge-right"),
    cardDisplay: document.getElementById("card-display"),
    cardCategory: document.getElementById("card-category"),
    cardStepHint: document.getElementById("card-step-hint"),
    cardText: document.getElementById("card-text"),

    interactionArea: document.getElementById("interaction-area"),
    difficultySection: document.getElementById("difficulty-section"),
    difficultyButtons: document.querySelectorAll(".difficulty-btn"),
    toggleNoteBtn: document.getElementById("toggle-note-btn"),
    toggleNoteLabel: document.getElementById("toggle-note-label"),
    noteBox: document.getElementById("note-box"),
    cardNoteInput: document.getElementById("card-note"),
    noteFeedback: document.getElementById("note-feedback"),

    undoBar: document.getElementById("undo-bar"),
    undoText: document.getElementById("undo-text"),
    undoBtn: document.getElementById("undo-btn"),
    swipeCueLeft: document.getElementById("swipe-cue-left"),
    swipeCueRight: document.getElementById("swipe-cue-right"),
    deckCompleteArea: document.getElementById("deck-complete-area"),
    restartChallengesBtn: document.getElementById("restart-challenges-btn"),

    progressFraction: document.getElementById("progress-fraction"),
    progressPercent: document.getElementById("progress-percent"),
    progressBarFill: document.getElementById("progress-bar-fill"),
    progressCaption: document.getElementById("progress-caption"),
    statChallengesDone: document.getElementById("stat-challenges-done"),
    statHardDone: document.getElementById("stat-hard-done"),
    statReflectionsDone: document.getElementById("stat-reflections-done"),
    resetProgressBtn: document.getElementById("reset-progress-btn"),
    resetConfirmBox: document.getElementById("reset-confirm-box"),
    cancelResetBtn: document.getElementById("cancel-reset-btn"),
    confirmResetBtn: document.getElementById("confirm-reset-btn"),
    historyCount: document.getElementById("history-count"),
    historyFilter: document.getElementById("history-filter"),
    historyList: document.getElementById("history-list"),

    addCardForm: document.getElementById("add-card-form"),
    newCardText: document.getElementById("new-card-text"),
    newCardCategory: document.getElementById("new-card-category"),
    shareSyncBtn: document.getElementById("share-sync-btn"),
    exportBtn: document.getElementById("export-btn"),
    importBtn: document.getElementById("import-btn"),
    importFileInput: document.getElementById("import-file-input"),
    backupFeedback: document.getElementById("backup-feedback"),
    managerFilter: document.getElementById("manager-filter"),
    cardsCount: document.getElementById("cards-count"),
    cardsList: document.getElementById("cards-list"),

    syncBackdrop: document.getElementById("sync-backdrop"),
    syncDialog: document.getElementById("sync-dialog"),
    syncDialogSummary: document.getElementById("sync-dialog-summary"),
    confirmSyncBtn: document.getElementById("confirm-sync-btn"),
    cancelSyncBtn: document.getElementById("cancel-sync-btn")
  };

  function saveState() {
    try {
      localStorage.setItem(CONFIG.STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors silently
    }
  }

  function syncModalScrollLock() {
    const anyOpen =
      !dom.progressPanel.hidden || !dom.managerPanel.hidden || !dom.syncDialog.hidden;
    document.body.classList.toggle("has-modal-open", anyOpen);
  }

  // =========================================================================
  // 6. Card Selection & Deck Operations
  // =========================================================================
  const getCardById = (id) => (id ? state.cards.find((c) => c.id === id) || null : null);

  const getCardsByCategory = (category) =>
    category === "all" ? state.cards : state.cards.filter((c) => c.category === category);

  function chooseRandomReflectionId(excludeId) {
    const pool = getCardsByCategory("reflection");
    if (pool.length === 0) return null;
    const candidates =
      excludeId && pool.length > 1 ? pool.filter((c) => c.id !== excludeId) : pool;
    return candidates[Math.floor(Math.random() * candidates.length)].id;
  }

  function ensureNextReflectionId() {
    const pool = getCardsByCategory("reflection");
    if (pool.length === 0) {
      nextReflectionId = null;
      return null;
    }
    const valid =
      nextReflectionId &&
      getCardById(nextReflectionId) &&
      (pool.length === 1 || nextReflectionId !== state.currentReflectionId);
    if (!valid) {
      nextReflectionId = chooseRandomReflectionId(state.currentReflectionId);
    }
    return nextReflectionId;
  }

  function pickNextReflection(excludeCurrent) {
    const pool = getCardsByCategory("reflection");
    if (pool.length === 0) {
      state.currentReflectionId = null;
      nextReflectionId = null;
      return;
    }
    if (
      excludeCurrent &&
      nextReflectionId &&
      getCardById(nextReflectionId) &&
      (pool.length === 1 || nextReflectionId !== state.currentReflectionId)
    ) {
      state.currentReflectionId = nextReflectionId;
    } else {
      state.currentReflectionId = chooseRandomReflectionId(
        excludeCurrent ? state.currentReflectionId : null
      );
    }
    nextReflectionId = chooseRandomReflectionId(state.currentReflectionId);
  }

  function getActiveCategoryToShow() {
    if (activeMode === "challenge") return "challenge";
    if (activeMode === "reflection") return "reflection";
    return state.rhythmStep;
  }

  function getActiveCard() {
    const category = getActiveCategoryToShow();
    if (category === "challenge") {
      return state.challengeQueue.length > 0 ? getCardById(state.challengeQueue[0]) : null;
    }
    if (!state.currentReflectionId || !getCardById(state.currentReflectionId)) {
      pickNextReflection(false);
    }
    return getCardById(state.currentReflectionId);
  }

  function updateDraft(cardId, patch) {
    if (!cardId) return;
    const existing = state.drafts[cardId] || { difficulty: null, note: "" };
    const nextDiff = patch.difficulty !== undefined ? patch.difficulty : existing.difficulty;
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
    if (!card) return;
    const draft = state.drafts[card.id] || { difficulty: null, note: "" };
    const now = new Date().toISOString();

    state.history.unshift({
      id: `h-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      cardId: card.id,
      category: card.category,
      text: card.text,
      difficulty: card.category === "challenge" ? draft.difficulty || null : null,
      note: (draft.note || "").trim(),
      completedAt: now
    });
    if (state.history.length > CONFIG.MAX_HISTORY_ITEMS) {
      state.history.length = CONFIG.MAX_HISTORY_ITEMS;
    }

    if (card.category === "challenge") {
      state.completedChallenges[card.id] = {
        difficulty: draft.difficulty || null,
        note: (draft.note || "").trim(),
        completedAt: now
      };
      state.challengeQueue = state.challengeQueue.filter((id) => id !== card.id);
      delete state.drafts[card.id];
      if (activeMode === "rhythm" && getCardsByCategory("reflection").length > 0) {
        state.rhythmStep = "reflection";
      }
    } else {
      delete state.drafts[card.id];
      pickNextReflection(true);
      if (activeMode === "rhythm") {
        state.rhythmStep = "challenge";
      }
    }

    saveState();
    renderMainCard(false, "none");
  }

  function skipCurrentCard() {
    const card = getActiveCard();
    if (!card) return;

    if (card.category === "challenge") {
      const rest = state.challengeQueue.slice(1);
      if (rest.length === 0) {
        state.challengeQueue = [card.id];
      } else {
        const insertIndex = 1 + Math.floor(Math.random() * rest.length);
        rest.splice(insertIndex, 0, card.id);
        state.challengeQueue = rest;
      }
    } else {
      pickNextReflection(true);
    }

    saveState();
    renderMainCard(false, "none");
  }

  // =========================================================================
  // 7. Main Card Rendering, Undo & Swipe Physics
  // =========================================================================
  function setNoteExpanded(expanded) {
    dom.noteBox.hidden = !expanded;
    dom.toggleNoteBtn.setAttribute("aria-expanded", String(expanded));
    const hasText = dom.cardNoteInput.value.trim().length > 0;
    dom.toggleNoteLabel.textContent = expanded
      ? "Notiz ausblenden"
      : hasText
        ? "Notiz anzeigen"
        : "Notiz hinzufügen";
  }

  function formatChallengeStepHint(remaining) {
    if (activeMode === "rhythm") return `1 / 2 · Tag (${remaining} offen)`;
    return remaining === 1 ? "Noch 1 offen" : `Noch ${remaining} offen`;
  }

  function getNextCardPreview(direction) {
    const current = getActiveCard();
    if (!current) return null;
    const totalChallenges = getCardsByCategory("challenge").length;
    const reflections = getCardsByCategory("reflection");

    if (current.category === "challenge") {
      if (direction === "right") {
        if (activeMode === "rhythm" && reflections.length > 0) {
          if (!state.currentReflectionId || !getCardById(state.currentReflectionId)) {
            pickNextReflection(false);
          }
          const reflCard = getCardById(state.currentReflectionId);
          if (reflCard) {
            return {
              type: "card",
              card: reflCard,
              categoryLabel: CATEGORY_LABELS.reflection,
              stepHint: "2 / 2 · Abend"
            };
          }
        }
        if (state.challengeQueue.length > 1) {
          const nextChallenge = getCardById(state.challengeQueue[1]);
          if (nextChallenge) {
            return {
              type: "card",
              card: nextChallenge,
              categoryLabel: CATEGORY_LABELS.challenge,
              stepHint: formatChallengeStepHint(state.challengeQueue.length - 1)
            };
          }
        }
        if (totalChallenges > 0) {
          return {
            type: "complete",
            categoryLabel: "Alle Challenges gemeistert",
            text: `Du hast alle ${totalChallenges} Alltags-Challenges dieser Runde umgesetzt. Schau in deinen Fortschritt oder starte eine neue Runde.`
          };
        }
        return null;
      }

      // Left swipe on challenge: skip -> next in queue (or same card if only 1 left)
      const nextId =
        state.challengeQueue.length > 1 ? state.challengeQueue[1] : current.id;
      const nextChallenge = getCardById(nextId);
      if (!nextChallenge) return null;
      return {
        type: "card",
        card: nextChallenge,
        categoryLabel: CATEGORY_LABELS.challenge,
        stepHint: formatChallengeStepHint(state.challengeQueue.length)
      };
    }

    // Current card is reflection
    if (direction === "right" && activeMode === "rhythm") {
      if (state.challengeQueue.length > 0) {
        const nextChallenge = getCardById(state.challengeQueue[0]);
        if (nextChallenge) {
          return {
            type: "card",
            card: nextChallenge,
            categoryLabel: CATEGORY_LABELS.challenge,
            stepHint: formatChallengeStepHint(state.challengeQueue.length)
          };
        }
      }
      if (totalChallenges > 0) {
        return {
          type: "complete",
          categoryLabel: "Alle Challenges gemeistert",
          text: `Du hast alle ${totalChallenges} Alltags-Challenges dieser Runde umgesetzt. Schau in deinen Fortschritt oder starte eine neue Runde.`
        };
      }
      return null;
    }

    const nextReflId = ensureNextReflectionId();
    const nextRefl = getCardById(nextReflId);
    if (!nextRefl) return null;
    return {
      type: "card",
      card: nextRefl,
      categoryLabel: CATEGORY_LABELS.reflection,
      stepHint: activeMode === "rhythm" ? "2 / 2 · Abend" : "Wiederholbar"
    };
  }

  function renderNextCard(direction, force) {
    const preview = getNextCardPreview(direction);
    const key = preview
      ? preview.type === "card"
        ? `card:${preview.card.id}:${preview.stepHint}`
        : `complete:${preview.categoryLabel}`
      : "none";

    if (!force && key === lastPreviewKey) return;
    lastPreviewKey = key;

    if (!preview) {
      dom.cardNext.hidden = true;
      if (dom.cardStackLip) dom.cardStackLip.hidden = true;
      return;
    }

    dom.cardNext.hidden = false;
    if (preview.type === "complete") {
      if (dom.cardStackLip) dom.cardStackLip.hidden = true;
      dom.cardNextCategory.textContent = preview.categoryLabel;
      dom.cardNextStepHint.textContent = "";
      dom.cardNextText.textContent = preview.text;
      dom.cardNextText.classList.add("card-empty");
    } else {
      if (dom.cardStackLip) dom.cardStackLip.hidden = false;
      dom.cardNextCategory.textContent = preview.categoryLabel;
      dom.cardNextStepHint.textContent = preview.stepHint;
      dom.cardNextText.textContent = preview.card.text;
      dom.cardNextText.classList.remove("card-empty");
    }
  }

  function triggerCardEnterAnimation(mode) {
    dom.cardDisplay.classList.remove("is-undo-entering");
    if (mode === "undo") {
      void dom.cardDisplay.offsetWidth;
      dom.cardDisplay.classList.add("is-undo-entering");
    }
  }

  function resetSwipeVisuals(instant) {
    if (instant) {
      dom.cardDisplay.classList.add("no-transition");
    }
    dom.cardDisplay.style.transform = "";
    dom.cardDisplay.style.opacity = "";
    dom.cardDisplay.classList.remove(
      "is-flying",
      "is-dragging",
      "is-tilting-left",
      "is-tilting-right"
    );
    if (instant) {
      void dom.cardDisplay.offsetWidth;
      dom.cardDisplay.classList.remove("no-transition");
    }
    dom.swipeBadgeLeft.style.opacity = "0";
    dom.swipeBadgeLeft.style.transform = "scale(0.92)";
    dom.swipeBadgeRight.style.opacity = "0";
    dom.swipeBadgeRight.style.transform = "scale(0.92)";
  }

  function renderMainCard(animate, enterMode) {
    window.clearTimeout(timers.cardTransition);
    const categoryToShow = getActiveCategoryToShow();
    const card = getActiveCard();
    const totalChallenges = getCardsByCategory("challenge").length;

    const applyUpdate = () => {
      resetSwipeVisuals(true);
      dom.cardNext.style.visibility = "";

      if (!card) {
        dom.cardDisplay.classList.remove("is-swipeable");
        renderNextCard("right", true);
        dom.interactionArea.hidden = true;
        dom.cardText.classList.add("card-empty");
        dom.cardStepHint.textContent = "";

        if (categoryToShow === "challenge" && totalChallenges > 0) {
          dom.cardCategory.textContent = "Alle Challenges gemeistert";
          dom.cardText.textContent = `Du hast alle ${totalChallenges} Alltags-Challenges dieser Runde umgesetzt. Schau in deinen Fortschritt oder starte eine neue Runde.`;
          dom.deckCompleteArea.hidden = false;
        } else {
          dom.cardCategory.textContent = CATEGORY_LABELS[categoryToShow] || "Keine Karten";
          dom.cardText.textContent =
            "In dieser Kategorie sind derzeit keine Karten vorhanden. Du kannst unter „Verwalten“ neue anlegen.";
          dom.deckCompleteArea.hidden = true;
        }
        return;
      }

      dom.deckCompleteArea.hidden = true;
      dom.interactionArea.hidden = false;
      dom.cardDisplay.classList.add("is-swipeable");
      dom.cardText.classList.remove("card-empty");

      dom.cardCategory.textContent = CATEGORY_LABELS[card.category] || "";
      dom.cardText.textContent = card.text;

      const draft = state.drafts[card.id] || { difficulty: null, note: "" };

      if (card.category === "challenge") {
        dom.cardStepHint.textContent = formatChallengeStepHint(state.challengeQueue.length);
        dom.difficultySection.hidden = false;
        dom.swipeBadgeLeft.textContent = "Später nochmal";
        dom.swipeBadgeRight.textContent = "Gemacht";
        dom.swipeCueLeft.textContent = "Später";
        dom.swipeCueRight.textContent = "Gemacht";
        dom.cardNoteInput.placeholder =
          "Optional: Wann heute umsetzen oder wie ist es gelaufen?";

        dom.difficultyButtons.forEach((btn) => {
          const isSelected = btn.dataset.difficulty === draft.difficulty;
          btn.classList.toggle("is-selected", isSelected);
          btn.setAttribute("aria-pressed", String(isSelected));
        });
      } else {
        dom.cardStepHint.textContent =
          activeMode === "rhythm" ? "2 / 2 · Abend" : "Wiederholbar";
        dom.difficultySection.hidden = true;
        dom.swipeBadgeLeft.textContent = "Andere Frage";
        dom.swipeBadgeRight.textContent = "Reflektiert";
        dom.swipeCueLeft.textContent = "Andere Frage";
        dom.swipeCueRight.textContent = "Reflektiert";
        dom.cardNoteInput.placeholder = "Optional: Kurzer Gedanke zu dieser Frage";
      }

      dom.cardNoteInput.value = draft.note || "";
      dom.noteFeedback.textContent = "";
      setNoteExpanded(false);
      renderNextCard("right", true);
    };

    if (!animate) {
      applyUpdate();
      triggerCardEnterAnimation(enterMode);
      return;
    }

    dom.cardNext.style.visibility = "hidden";
    dom.cardDisplay.classList.add("is-transitioning");
    timers.cardTransition = window.setTimeout(() => {
      applyUpdate();
      dom.cardDisplay.classList.remove("is-transitioning");
      triggerCardEnterAnimation(enterMode);
    }, 150);
  }

  function showUndoBar(message, snapshot) {
    lastUndoSnapshot = snapshot;
    dom.undoText.textContent = message;
    dom.undoBar.hidden = false;
    window.clearTimeout(timers.undo);
    timers.undo = window.setTimeout(hideUndoBar, CONFIG.UNDO_TIMEOUT_MS);
  }

  function hideUndoBar() {
    window.clearTimeout(timers.undo);
    timers.undo = null;
    lastUndoSnapshot = null;
    dom.undoBar.hidden = true;
  }

  function performUndo() {
    if (!lastUndoSnapshot || isAnimatingSwipe) return;
    state = cloneDeep(lastUndoSnapshot.state);
    activeMode = lastUndoSnapshot.activeMode;
    saveState();
    hideUndoBar();
    setActiveMode(activeMode, false);
    renderMainCard(false, "undo");
    if (!dom.managerPanel.hidden) renderManagerList();
  }

  function animateCardAction(direction) {
    const activeCard = getActiveCard();
    if (isAnimatingSwipe || !activeCard) return;

    isAnimatingSwipe = true;
    window.clearTimeout(timers.cardTransition);
    const undoSnapshot = { state: cloneDeep(state), activeMode };
    const undoMessage =
      direction === "right"
        ? activeCard.category === "challenge"
          ? "Als gemacht gespeichert"
          : "Reflexion gespeichert"
        : activeCard.category === "challenge"
          ? "Zurück in den Stapel gelegt"
          : "Nächste Frage gewählt";

    triggerHaptic(12);
    renderNextCard(direction);
    dom.cardDisplay.classList.remove("is-undo-entering", "is-dragging");

    window.requestAnimationFrame(() => {
      const flyDistance = Math.max(window.innerWidth * 0.72, 420);
      const sign = direction === "right" ? 1 : -1;

      dom.cardDisplay.classList.add("is-flying");
      dom.cardDisplay.style.transform = `translateX(${Math.round(sign * flyDistance)}px) translateY(32px) rotate(${sign * 26}deg) scale(1.02, 0.97)`;
      dom.cardDisplay.style.opacity = "0";

      const activeBadge = direction === "right" ? dom.swipeBadgeRight : dom.swipeBadgeLeft;
      const inactiveBadge = direction === "right" ? dom.swipeBadgeLeft : dom.swipeBadgeRight;
      activeBadge.style.opacity = "1";
      activeBadge.style.transform = "scale(1)";
      inactiveBadge.style.opacity = "0";

      timers.swipeComplete = window.setTimeout(() => {
        if (direction === "right") {
          completeCurrentCard();
        } else {
          skipCurrentCard();
        }
        showUndoBar(undoMessage, undoSnapshot);
        isAnimatingSwipe = false;
      }, 260);
    });
  }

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
    let axisLocked = null;
    let pointerId = null;

    dom.cardDisplay.addEventListener("pointerdown", (event) => {
      if (isAnimatingSwipe || !getActiveCard()) return;
      if (event.button && event.button !== 0) return;
      if (event.target.closest("button, textarea, input, select")) return;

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
      dom.cardDisplay.classList.remove("is-undo-entering");
      dom.cardDisplay.setPointerCapture(pointerId);
    });

    dom.cardDisplay.addEventListener("pointermove", (event) => {
      if (!dragging || event.pointerId !== pointerId) return;
      const now = performance.now();
      const dx = event.clientX - startX;
      const dy = event.clientY - startY;

      if (!axisLocked) {
        if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
        axisLocked = Math.abs(dx) >= Math.abs(dy) ? "x" : "y";
        if (axisLocked === "y") {
          dragging = false;
          return;
        }
        dom.cardDisplay.classList.add("is-dragging");
      }

      const dt = Math.max(1, now - lastTime);
      velocityX = (event.clientX - lastX) / dt;
      lastX = event.clientX;
      lastTime = now;

      currentX = dx;
      renderNextCard(dx < 0 ? "left" : "right");
      const ratio = Math.min(1, Math.abs(dx) / CONFIG.SWIPE_THRESHOLD);

      if (ratio >= 1 && !crossedThreshold) {
        crossedThreshold = true;
        triggerHaptic(8);
      } else if (ratio < 0.85 && crossedThreshold) {
        crossedThreshold = false;
      }

      const rotation = Math.max(-22, Math.min(22, dx * 0.12));
      const arcY = Math.min(18, Math.abs(dx) * 0.06);
      const stretchX = 1 + ratio * 0.018;
      const squashY = 1 - ratio * 0.015;
      dom.cardDisplay.style.transform = `translateX(${dx}px) translateY(${arcY.toFixed(1)}px) rotate(${rotation.toFixed(2)}deg) scale(${stretchX.toFixed(3)}, ${squashY.toFixed(3)})`;

      if (dx > 16) {
        dom.cardDisplay.classList.add("is-tilting-right");
        dom.cardDisplay.classList.remove("is-tilting-left");
        dom.swipeBadgeRight.style.opacity = String(ratio);
        dom.swipeBadgeRight.style.transform = `scale(${(0.92 + ratio * 0.08).toFixed(3)})`;
        dom.swipeBadgeLeft.style.opacity = "0";
      } else if (dx < -16) {
        dom.cardDisplay.classList.add("is-tilting-left");
        dom.cardDisplay.classList.remove("is-tilting-right");
        dom.swipeBadgeLeft.style.opacity = String(ratio);
        dom.swipeBadgeLeft.style.transform = `scale(${(0.92 + ratio * 0.08).toFixed(3)})`;
        dom.swipeBadgeRight.style.opacity = "0";
      } else {
        dom.cardDisplay.classList.remove("is-tilting-left", "is-tilting-right");
        dom.swipeBadgeLeft.style.opacity = "0";
        dom.swipeBadgeRight.style.opacity = "0";
      }
    });

    const finishDrag = (event) => {
      if (!dragging || event.pointerId !== pointerId) return;
      dragging = false;
      try {
        dom.cardDisplay.releasePointerCapture(pointerId);
      } catch {
        // Ignore if already released
      }

      if (axisLocked !== "x") return;

      const elapsed = Math.max(1, performance.now() - startTime);
      const avgVelocity = currentX / elapsed;
      const effectiveVelocity =
        Math.abs(velocityX) > Math.abs(avgVelocity) ? velocityX : avgVelocity;

      const isFlickRight =
        currentX >= CONFIG.FLICK_MIN_DISTANCE &&
        effectiveVelocity >= CONFIG.FLICK_MIN_VELOCITY;
      const isFlickLeft =
        currentX <= -CONFIG.FLICK_MIN_DISTANCE &&
        effectiveVelocity <= -CONFIG.FLICK_MIN_VELOCITY;

      if (currentX >= CONFIG.SWIPE_THRESHOLD || isFlickRight) {
        animateCardAction("right");
      } else if (currentX <= -CONFIG.SWIPE_THRESHOLD || isFlickLeft) {
        animateCardAction("left");
      } else {
        resetSwipeVisuals(false);
      }
    };

    dom.cardDisplay.addEventListener("pointerup", finishDrag);
    dom.cardDisplay.addEventListener("pointercancel", finishDrag);
  }

  // =========================================================================
  // 8. Progress Panel & Reset
  // =========================================================================
  function openProgress() {
    dom.resetConfirmBox.hidden = true;
    dom.resetProgressBtn.hidden = false;
    renderProgressPanel();
    dom.progressBackdrop.hidden = false;
    dom.progressPanel.hidden = false;
    syncModalScrollLock();
    dom.closeProgressBtn.focus();
  }

  function closeProgress() {
    dom.progressBackdrop.hidden = true;
    dom.progressPanel.hidden = true;
    syncModalScrollLock();
    dom.openProgressBtn.focus();
  }

  function resetAllProgress() {
    hideUndoBar();
    state.completedChallenges = {};
    state.history = [];
    state.drafts = {};
    state.challengeQueue = shuffleArray(
      getCardsByCategory("challenge").map((c) => c.id)
    );
    state.rhythmStep = "challenge";
    pickNextReflection(false);
    saveState();

    dom.resetConfirmBox.hidden = true;
    dom.resetProgressBtn.hidden = false;
    renderProgressPanel();
    dom.progressCaption.textContent =
      "Fortschritt und alle gemachten Karten wurden vollständig zurückgesetzt.";
    renderMainCard(false);
    if (!dom.managerPanel.hidden) renderManagerList();
  }

  function restartChallengeRound() {
    hideUndoBar();
    state.completedChallenges = {};
    state.challengeQueue = shuffleArray(
      getCardsByCategory("challenge").map((c) => c.id)
    );
    state.rhythmStep = "challenge";
    saveState();
    renderMainCard(true);
  }

  function renderProgressPanel() {
    const totalChallenges = getCardsByCategory("challenge").length;
    const doneChallenges = Object.keys(state.completedChallenges).length;
    const percent =
      totalChallenges > 0 ? Math.round((doneChallenges / totalChallenges) * 100) : 0;

    dom.progressFraction.textContent = `${doneChallenges} / ${totalChallenges}`;
    dom.progressPercent.textContent = `${percent} %`;
    dom.progressBarFill.style.width = `${percent}%`;

    let challengeDoneCount = 0;
    let hardCount = 0;
    let reflectionCount = 0;
    state.history.forEach((h) => {
      if (h.category === "challenge") {
        challengeDoneCount += 1;
        if (h.difficulty === "fordernd") hardCount += 1;
      } else {
        reflectionCount += 1;
      }
    });

    dom.statChallengesDone.textContent = String(challengeDoneCount);
    dom.statHardDone.textContent = String(hardCount);
    dom.statReflectionsDone.textContent = String(reflectionCount);

    if (challengeDoneCount === 0 && reflectionCount === 0) {
      dom.progressCaption.textContent =
        "Jede abgeschlossene Challenge und Reflexion erscheint hier als konkreter Nachweis deines Fortschritts.";
    } else if (hardCount > 0) {
      dom.progressCaption.textContent = `Du hast bereits ${hardCount} ${hardCount === 1 ? "fordernde Challenge" : "fordernde Challenges"} durchgezogen – genau diese Momente stärken deine Selbstwirksamkeit.`;
    } else if (doneChallenges === totalChallenges && totalChallenges > 0) {
      dom.progressCaption.textContent =
        "Alle Challenges der aktuellen Runde sind geschafft. Du kannst jederzeit eine neue Runde starten.";
    } else {
      dom.progressCaption.textContent =
        "Konstante kleine Schritte wirken stärker als seltene große Vorhaben.";
    }

    const filter = dom.historyFilter.value;
    const filteredHistory =
      filter === "all"
        ? state.history
        : state.history.filter((h) => h.category === filter);

    dom.historyCount.textContent = String(filteredHistory.length);

    if (filteredHistory.length === 0) {
      dom.historyList.replaceChildren(
        createEl("li", "list-empty", "Noch keine absolvierten Karten in dieser Ansicht.")
      );
      return;
    }

    const fragment = document.createDocumentFragment();
    filteredHistory.forEach((item) => {
      const li = createEl("li", "card-item");
      const meta = createEl("div", "card-item-meta");
      const dateStr = item.completedAt ? ` · ${formatDate(item.completedAt)}` : "";
      meta.appendChild(createEl("span", "", `${CATEGORY_LABELS[item.category] || ""}${dateStr}`));

      const badges = createEl("div", "card-item-badges");
      if (item.difficulty && DIFFICULTY_LABELS[item.difficulty]) {
        badges.appendChild(createEl("span", "card-item-status", DIFFICULTY_LABELS[item.difficulty]));
      }
      badges.appendChild(
        createEl(
          "span",
          "card-item-status is-done",
          item.category === "challenge" ? "Gemacht" : "Reflektiert"
        )
      );
      meta.appendChild(badges);

      li.appendChild(meta);
      li.appendChild(createEl("p", "card-item-text", item.text));
      if (item.note && item.note.trim()) {
        li.appendChild(createEl("p", "card-item-note", item.note.trim()));
      }
      fragment.appendChild(li);
    });

    dom.historyList.replaceChildren(fragment);
  }

  // =========================================================================
  // 9. Management Panel & Sync/Backup UI
  // =========================================================================
  function openManager() {
    dom.backupFeedback.textContent = "";
    renderManagerList();
    dom.managerBackdrop.hidden = false;
    dom.managerPanel.hidden = false;
    syncModalScrollLock();
    dom.closeManagerBtn.focus();
  }

  function closeManager() {
    dom.managerBackdrop.hidden = true;
    dom.managerPanel.hidden = true;
    syncModalScrollLock();
    dom.openManagerBtn.focus();
  }

  function renderManagerList() {
    const cards = getCardsByCategory(dom.managerFilter.value);
    dom.cardsCount.textContent = String(cards.length);

    if (cards.length === 0) {
      dom.cardsList.replaceChildren(
        createEl("li", "list-empty", "Keine Karten in dieser Ansicht.")
      );
      return;
    }

    // Precompute reflection counts in O(M) instead of O(N*M)
    const reflectionCounts = new Map();
    state.history.forEach((h) => {
      if (h.category === "reflection" && h.cardId) {
        reflectionCounts.set(h.cardId, (reflectionCounts.get(h.cardId) || 0) + 1);
      }
    });

    const fragment = document.createDocumentFragment();
    cards.forEach((card) => {
      const completed = state.completedChallenges[card.id];
      const draft = state.drafts[card.id];
      const li = createEl("li", "card-item");

      const meta = createEl("div", "card-item-meta");
      meta.appendChild(createEl("span", "", CATEGORY_LABELS[card.category] || ""));

      const statusSpan = createEl("span", "card-item-status");
      if (card.category === "challenge") {
        if (completed) {
          statusSpan.classList.add("is-done");
          statusSpan.textContent = completed.difficulty
            ? `Gemacht · ${DIFFICULTY_LABELS[completed.difficulty]}`
            : "Gemacht";
        } else {
          statusSpan.textContent = "Im Stapel";
        }
      } else {
        const count = reflectionCounts.get(card.id) || 0;
        statusSpan.textContent = count > 0 ? `${count}x reflektiert` : "Wiederholbar";
      }
      meta.appendChild(statusSpan);

      li.appendChild(meta);
      li.appendChild(createEl("p", "card-item-text", card.text));

      const displayNote = (completed && completed.note) || (draft && draft.note) || "";
      if (displayNote.trim()) {
        li.appendChild(createEl("p", "card-item-note", displayNote.trim()));
      }

      const actions = createEl("div", "card-item-actions");
      const showBtn = createEl("button", "item-action-btn", "Anzeigen");
      showBtn.type = "button";
      showBtn.addEventListener("click", () => {
        if (card.category === "challenge") {
          delete state.completedChallenges[card.id];
          state.challengeQueue = [
            card.id,
            ...state.challengeQueue.filter((id) => id !== card.id)
          ];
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

      const deleteBtn = createEl("button", "item-action-btn", "Löschen");
      deleteBtn.type = "button";
      deleteBtn.addEventListener("click", () => deleteCard(card.id));

      actions.append(showBtn, deleteBtn);
      li.appendChild(actions);
      fragment.appendChild(li);
    });

    dom.cardsList.replaceChildren(fragment);
  }

  function deleteCard(cardId) {
    hideUndoBar();
    state.cards = state.cards.filter((card) => card.id !== cardId);
    state.challengeQueue = state.challengeQueue.filter((id) => id !== cardId);
    delete state.completedChallenges[cardId];
    delete state.drafts[cardId];
    if (state.currentReflectionId === cardId) pickNextReflection(false);
    state.deleted[cardId] = new Date().toISOString();
    saveState();
    renderMainCard(false);
    renderManagerList();
  }

  function setActiveMode(mode, shouldRender) {
    if (isAnimatingSwipe) return;
    activeMode = mode;
    dom.filterButtons.forEach((btn) => {
      const isActive = btn.dataset.filter === mode;
      btn.classList.toggle("is-active", isActive);
      btn.setAttribute("aria-pressed", String(isActive));
    });
    if (shouldRender) renderMainCard(true);
  }

  function exportStateAsJson() {
    const payload = serializeState(state, true);
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json"
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `impulskarten-stand-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    dom.backupFeedback.textContent = "Stand wurde als JSON exportiert.";
  }

  async function shareCurrentState() {
    dom.backupFeedback.textContent = "";
    const isHttp =
      window.location.protocol === "https:" || window.location.protocol === "http:";

    try {
      if (isHttp) {
        const encoded = await encodeSyncPayload(state);
        const shareUrl = `${window.location.href.split("#")[0]}${CONFIG.SYNC_HASH_PREFIX}${encoded}`;

        if (shareUrl.length <= CONFIG.MAX_SYNC_URL_LENGTH) {
          if (navigator.share) {
            try {
              await navigator.share({
                title: "Impulskarten",
                text: "Aktueller Stand für Impulskarten",
                url: shareUrl
              });
              dom.backupFeedback.textContent = "Sync-Link geteilt.";
              return;
            } catch (shareErr) {
              if (shareErr && shareErr.name === "AbortError") return;
            }
          }

          if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(shareUrl);
            dom.backupFeedback.textContent =
              "Sync-Link in die Zwischenablage kopiert. Auf dem anderen Gerät einfach öffnen.";
            return;
          }
        }
      }

      const jsonText = JSON.stringify(serializeState(state, true), null, 2);
      const fileName = `impulskarten-stand-${new Date().toISOString().slice(0, 10)}.json`;

      if (typeof File === "function" && navigator.canShare && navigator.share) {
        const file = new File([jsonText], fileName, { type: "application/json" });
        if (navigator.canShare({ files: [file] })) {
          try {
            await navigator.share({ title: "Impulskarten-Stand", files: [file] });
            dom.backupFeedback.textContent = "Stand als JSON-Datei geteilt.";
            return;
          } catch (fileShareErr) {
            if (fileShareErr && fileShareErr.name === "AbortError") return;
          }
        }
      }

      exportStateAsJson();
    } catch {
      dom.backupFeedback.textContent =
        "Teilen nicht möglich – bitte stattdessen „JSON exportieren“ nutzen.";
    }
  }

  function formatMergeFeedback(stats) {
    const parts = [];
    if (stats.addedCards > 0) {
      parts.push(`${stats.addedCards} ${stats.addedCards === 1 ? "neue Karte" : "neue Karten"}`);
    }
    if (stats.removedCards > 0) {
      parts.push(
        `${stats.removedCards} ${stats.removedCards === 1 ? "gelöschte Karte" : "gelöschte Karten"}`
      );
    }
    if (stats.updatedEntries > 0) {
      parts.push(
        `${stats.updatedEntries} ${stats.updatedEntries === 1 ? "neuer Eintrag" : "neue Einträge"}`
      );
    }
    return parts.length === 0
      ? "Stand war bereits aktuell."
      : `Zusammengeführt: ${parts.join(", ")}.`;
  }

  function openSyncDialog(incomingState) {
    pendingSyncState = incomingState;
    const cardCount = incomingState.cards.length;
    const historyCount = incomingState.history.length;
    dom.syncDialogSummary.textContent = `Der geteilte Link enthält ${cardCount} ${cardCount === 1 ? "Karte" : "Karten"} und ${historyCount} ${historyCount === 1 ? "absolvierten Eintrag" : "absolvierte Einträge"}. Bestehende Daten bleiben erhalten; neuere Änderungen werden ergänzt.`;
    dom.syncBackdrop.hidden = false;
    dom.syncDialog.hidden = false;
    syncModalScrollLock();
    dom.confirmSyncBtn.focus();
  }

  function closeSyncDialog() {
    pendingSyncState = null;
    dom.syncBackdrop.hidden = true;
    dom.syncDialog.hidden = true;
    syncModalScrollLock();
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
    if (!dom.managerPanel.hidden) renderManagerList();
    dom.backupFeedback.textContent = formatMergeFeedback(result.stats);
  }

  async function checkIncomingSyncHash() {
    const hash = window.location.hash || "";
    if (!hash.startsWith(CONFIG.SYNC_HASH_PREFIX)) return;

    const encoded = hash.slice(CONFIG.SYNC_HASH_PREFIX.length).trim();
    if (window.history && window.history.replaceState) {
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
    } else {
      window.location.hash = "";
    }
    if (!encoded) return;

    try {
      const incoming = await decodeSyncPayload(encoded);
      openSyncDialog(incoming);
    } catch {
      openManager();
      dom.backupFeedback.textContent =
        "Der Sync-Link konnte nicht gelesen werden (ungültiges oder unvollständiges Format).";
    }
  }

  function handleImportFile(event) {
    const file = event.target.files && event.target.files[0];
    if (!file) return;

    if (file.size > CONFIG.MAX_IMPORT_BYTES) {
      dom.backupFeedback.textContent = "Import fehlgeschlagen: Datei ist zu groß (max. 2 MB).";
      dom.importFileInput.value = "";
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const normalized = normalizeState(JSON.parse(String(reader.result)));
        const result = mergeStates(state, normalized);
        state = result.state;
        saveState();
        renderMainCard(false);
        renderManagerList();
        dom.backupFeedback.textContent = formatMergeFeedback(result.stats);
      } catch {
        dom.backupFeedback.textContent =
          "Import fehlgeschlagen: Bitte eine gültige JSON-Datei wählen.";
      } finally {
        dom.importFileInput.value = "";
      }
    };
    reader.onerror = () => {
      dom.backupFeedback.textContent = "Datei konnte nicht gelesen werden.";
      dom.importFileInput.value = "";
    };
    reader.readAsText(file);
  }

  // =========================================================================
  // 10. Theme & Service Worker
  // =========================================================================
  const colorSchemeMedia = window.matchMedia
    ? window.matchMedia("(prefers-color-scheme: dark)")
    : null;

  const getSystemTheme = () => (colorSchemeMedia && colorSchemeMedia.matches ? "dark" : "light");

  function applyTheme(theme) {
    const isDark = theme === "dark";
    document.documentElement.setAttribute("data-theme", theme);
    dom.iconMoon.hidden = isDark;
    dom.iconSun.hidden = !isDark;
    dom.themeToggleBtn.setAttribute(
      "aria-label",
      isDark ? "Hellen Modus aktivieren" : "Dunklen Modus aktivieren"
    );
    dom.themeToggleBtn.setAttribute("title", isDark ? "Heller Modus" : "Dunkler Modus");
    if (dom.themeColorMeta) {
      dom.themeColorMeta.setAttribute("content", THEME_COLORS[theme] || THEME_COLORS.light);
    }
  }

  function initTheme() {
    const saved = localStorage.getItem(CONFIG.THEME_KEY);
    applyTheme(saved === "dark" || saved === "light" ? saved : getSystemTheme());

    if (colorSchemeMedia) {
      const onSystemChange = (event) => {
        localStorage.removeItem(CONFIG.THEME_KEY);
        applyTheme(event.matches ? "dark" : "light");
      };
      if (typeof colorSchemeMedia.addEventListener === "function") {
        colorSchemeMedia.addEventListener("change", onSystemChange);
      } else if (typeof colorSchemeMedia.addListener === "function") {
        colorSchemeMedia.addListener(onSystemChange);
      }
    }
  }

  function toggleTheme() {
    const current = document.documentElement.getAttribute("data-theme");
    const next = current === "dark" ? "light" : "dark";
    if (next === getSystemTheme()) {
      localStorage.removeItem(CONFIG.THEME_KEY);
    } else {
      localStorage.setItem(CONFIG.THEME_KEY, next);
    }
    applyTheme(next);
  }

  function registerServiceWorker() {
    const isSecureOrLocal =
      window.location.protocol === "https:" ||
      window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1";

    if ("serviceWorker" in navigator && isSecureOrLocal) {
      window.addEventListener("load", () => {
        navigator.serviceWorker.register("./sw.js").catch(() => {});
      });
    }
  }

  // =========================================================================
  // 11. Event Binding & Bootstrap
  // =========================================================================
  function bindEvents() {
    dom.cardDisplay.addEventListener("animationend", (event) => {
      if (event.animationName === "cardEnter") {
        dom.cardDisplay.classList.remove("is-undo-entering");
      }
    });

    dom.filterButtons.forEach((btn) => {
      btn.addEventListener("click", () => setActiveMode(btn.dataset.filter, true));
    });

    dom.themeToggleBtn.addEventListener("click", toggleTheme);

    dom.difficultyButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        const card = getActiveCard();
        if (!card || card.category !== "challenge") return;
        const clicked = btn.dataset.difficulty;
        const existing = state.drafts[card.id];
        const nextDiff = existing && existing.difficulty === clicked ? null : clicked;
        updateDraft(card.id, { difficulty: nextDiff });

        dom.difficultyButtons.forEach((b) => {
          const isSelected = b.dataset.difficulty === nextDiff;
          b.classList.toggle("is-selected", isSelected);
          b.setAttribute("aria-pressed", String(isSelected));
        });
      });
    });

    dom.toggleNoteBtn.addEventListener("click", () => {
      const opening = dom.noteBox.hidden;
      setNoteExpanded(opening);
      if (opening) dom.cardNoteInput.focus();
    });

    dom.cardNoteInput.addEventListener("input", () => {
      const card = getActiveCard();
      if (!card) return;
      updateDraft(card.id, { note: dom.cardNoteInput.value });
      dom.noteFeedback.textContent = "Gespeichert";
      window.clearTimeout(timers.noteFeedback);
      timers.noteFeedback = window.setTimeout(() => {
        dom.noteFeedback.textContent = "";
      }, 1300);
    });

    dom.restartChallengesBtn.addEventListener("click", restartChallengeRound);
    dom.undoBtn.addEventListener("click", performUndo);

    dom.openProgressBtn.addEventListener("click", openProgress);
    dom.closeProgressBtn.addEventListener("click", closeProgress);
    dom.progressBackdrop.addEventListener("click", closeProgress);
    dom.historyFilter.addEventListener("change", renderProgressPanel);
    dom.resetProgressBtn.addEventListener("click", () => {
      dom.resetProgressBtn.hidden = true;
      dom.resetConfirmBox.hidden = false;
    });
    dom.cancelResetBtn.addEventListener("click", () => {
      dom.resetConfirmBox.hidden = true;
      dom.resetProgressBtn.hidden = false;
    });
    dom.confirmResetBtn.addEventListener("click", resetAllProgress);

    dom.openManagerBtn.addEventListener("click", openManager);
    dom.closeManagerBtn.addEventListener("click", closeManager);
    dom.managerBackdrop.addEventListener("click", closeManager);

    dom.confirmSyncBtn.addEventListener("click", confirmSyncMerge);
    dom.cancelSyncBtn.addEventListener("click", closeSyncDialog);
    dom.syncBackdrop.addEventListener("click", closeSyncDialog);

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        if (!dom.syncDialog.hidden) closeSyncDialog();
        else if (!dom.progressPanel.hidden) closeProgress();
        else if (!dom.managerPanel.hidden) closeManager();
        return;
      }

      const isModalOpen =
        !dom.syncDialog.hidden || !dom.progressPanel.hidden || !dom.managerPanel.hidden;
      const isTyping =
        document.activeElement &&
        /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName);
      if (isModalOpen || isTyping) return;

      if (event.key === "ArrowRight") animateCardAction("right");
      else if (event.key === "ArrowLeft") animateCardAction("left");
    });

    dom.addCardForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const text = dom.newCardText.value.trim();
      if (!text) return;

      const category =
        dom.newCardCategory.value === "reflection" ? "reflection" : "challenge";
      const newCard = {
        id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        category,
        text,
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

      dom.newCardText.value = "";
      renderManagerList();
      renderMainCard(false);
    });

    dom.managerFilter.addEventListener("change", renderManagerList);
    dom.shareSyncBtn.addEventListener("click", shareCurrentState);
    dom.exportBtn.addEventListener("click", exportStateAsJson);
    dom.importBtn.addEventListener("click", () => dom.importFileInput.click());
    dom.importFileInput.addEventListener("change", handleImportFile);
    window.addEventListener("hashchange", checkIncomingSyncHash);
  }

  initTheme();
  bindEvents();
  initSwipeGestures();
  renderMainCard(false);
  registerServiceWorker();
  checkIncomingSyncHash();
})();
