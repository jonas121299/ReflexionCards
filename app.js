(function () {
  "use strict";

  // =========================================================================
  // 1. Constants & Configuration
  // =========================================================================
  const CONFIG = {
    STORAGE_KEY: "impulskarten_state_v1",
    THEME_KEY: "impulskarten_theme",
    PREFS_KEY: "impulskarten_prefs_v1",
    INTRO_SESSION_KEY: "impulskarten_intro_played_v1",
    GIST_CONFIG_KEY: "impulskarten_gist_sync_v1",
    GIST_FILENAME: "impulskarten-state.json",
    GIST_DESCRIPTION: "Impulskarten – Persoenlicher Sync-Stand",
    GIST_SYNC_DEBOUNCE_MS: 2000,
    DEFER_DAYS_MS: 3 * 24 * 60 * 60 * 1000,
    DEFER_MIN_CARDS: 3,
    DEFER_MAX_CARDS: 5,
    SYNC_HASH_PREFIX: "#sync=",
    MAX_SYNC_URL_LENGTH: 8000,
    MAX_IMPORT_BYTES: 2 * 1024 * 1024, // 2 MB guard
    MAX_HISTORY_ITEMS: 300,
    SWIPE_THRESHOLD: 85,
    FLICK_MIN_DISTANCE: 42,
    FLICK_MIN_VELOCITY: 0.45,
    FLICK_MAX_AGE_MS: 80,
    UNDO_TIMEOUT_MS: 5000,
    NOTE_SAVE_DEBOUNCE_MS: 250,
    NOTICE_TIMEOUT_MS: 5000,
    DELETE_CONFIRM_TIMEOUT_MS: 4000,
    DEFAULT_TIMESTAMP: "1970-01-01T00:00:00.000Z"
  };

  const THEME_COLORS = {
    light: "#1c2b24",
    dark: "#0f1713"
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

  // Lightweight Web Audio API analog sound synthesizer (opt-in, default OFF)
  let sharedAudioCtx = null;

  function getAudioContext() {
    if (!prefs.soundEnabled) return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    try {
      if (!sharedAudioCtx) sharedAudioCtx = new AudioCtx();
      if (sharedAudioCtx.state === "suspended") {
        sharedAudioCtx.resume().catch(() => {});
      }
      return sharedAudioCtx;
    } catch {
      return null;
    }
  }

  function createNoiseBuffer(ctx, durationSec) {
    const length = Math.max(1, Math.floor(ctx.sampleRate * durationSec));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i += 1) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.08 * white) / 1.08;
      data[i] = last * 2.2;
    }
    return buffer;
  }

  function playPaperSlide() {
    const ctx = getAudioContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = createNoiseBuffer(ctx, 0.14);

      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(1100, now);
      filter.frequency.exponentialRampToValueAtTime(520, now + 0.13);
      filter.Q.value = 1.4;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.055, now + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.135);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(now);
      src.stop(now + 0.14);
    } catch {
      // Ignore audio errors
    }
  }

  function playStampThud() {
    const ctx = getAudioContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(105, now);
      osc.frequency.exponentialRampToValueAtTime(46, now + 0.075);

      const oscGain = ctx.createGain();
      oscGain.gain.setValueAtTime(0.001, now);
      oscGain.gain.linearRampToValueAtTime(0.11, now + 0.008);
      oscGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.085);

      osc.connect(oscGain);
      oscGain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.09);

      const tap = ctx.createBufferSource();
      tap.buffer = createNoiseBuffer(ctx, 0.03);
      const hp = ctx.createBiquadFilter();
      hp.type = "bandpass";
      hp.frequency.value = 720;
      const tapGain = ctx.createGain();
      tapGain.gain.setValueAtTime(0.04, now);
      tapGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.028);

      tap.connect(hp);
      hp.connect(tapGain);
      tapGain.connect(ctx.destination);
      tap.start(now);
      tap.stop(now + 0.03);
    } catch {
      // Ignore audio errors
    }
  }

  function playCardFlip() {
    const ctx = getAudioContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = createNoiseBuffer(ctx, 0.09);
      const filter = ctx.createBiquadFilter();
      filter.type = "highpass";
      filter.frequency.value = 1400;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.04, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.085);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(now);
      src.stop(now + 0.09);
    } catch {
      // Ignore audio errors
    }
  }

  function loadPrefs() {
    try {
      const raw = localStorage.getItem(CONFIG.PREFS_KEY);
      if (!raw) return { lowEnergyMode: false, soundEnabled: false };
      const parsed = JSON.parse(raw);
      return {
        lowEnergyMode: Boolean(parsed && parsed.lowEnergyMode),
        soundEnabled: Boolean(parsed && parsed.soundEnabled)
      };
    } catch {
      return { lowEnergyMode: false, soundEnabled: false };
    }
  }

  function savePrefs() {
    try {
      localStorage.setItem(CONFIG.PREFS_KEY, JSON.stringify(prefs));
    } catch {
      // Ignore storage errors
    }
  }

  function prefersReducedMotion() {
    return Boolean(
      window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches
    );
  }

  function getLocalDateKey(input) {
    const d = input instanceof Date ? input : new Date(toTimestamp(input));
    if (Number.isNaN(d.getTime())) return "";
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function truncateText(text, maxLen) {
    const clean = String(text || "").trim();
    if (clean.length <= maxLen) return clean;
    return clean.slice(0, maxLen - 1).trimEnd() + "…";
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

      const category = item.category === "reflection" ? "reflection" : "challenge";
      const normalizedCard = {
        id,
        category,
        text: item.text.trim(),
        updatedAt:
          typeof item.updatedAt === "string"
            ? item.updatedAt
            : CONFIG.DEFAULT_TIMESTAMP
      };
      if (category === "challenge") {
        const level = normalizeDifficulty(item.level);
        if (level) normalizedCard.level = level;
      }
      cards.push(normalizedCard);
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

  function buildFreshChallengeQueue(challengeCards, completedChallenges) {
    const openCards = challengeCards.filter((card) => !completedChallenges[card.id]);
    const easyCards = shuffleArray(openCards.filter((card) => card.level === "leicht"));
    const otherCards = openCards.filter((card) => card.level !== "leicht");

    const starter = easyCards.slice(0, 4);
    const remaining = shuffleArray(easyCards.slice(4).concat(otherCards));
    return starter.concat(remaining).map((card) => card.id);
  }

  function normalizeQueue(rawQueue, challengeCards, completedChallenges) {
    const challengeSet = new Set(challengeCards.map((c) => c.id));
    const queue = [];
    const inQueue = new Set();

    if (Array.isArray(rawQueue) && rawQueue.length > 0) {
      rawQueue.forEach((cardId) => {
        if (challengeSet.has(cardId) && !completedChallenges[cardId] && !inQueue.has(cardId)) {
          queue.push(cardId);
          inQueue.add(cardId);
        }
      });
    }

    if (queue.length === 0) {
      return buildFreshChallengeQueue(challengeCards, completedChallenges);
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
    const challengeCards = cards.filter((c) => c.category === "challenge");
    const challengeSet = new Set(challengeCards.map((c) => c.id));
    const reflectionList = cards.filter((c) => c.category === "reflection");
    const reflectionSet = new Set(reflectionList.map((c) => c.id));

    const completedChallenges = normalizeCompleted(raw.completedChallenges, challengeSet);
    const challengeQueue = normalizeQueue(raw.challengeQueue, challengeCards, completedChallenges);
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

    const reflectionBag = [];
    const seenBag = new Set();
    if (Array.isArray(raw.reflectionBag)) {
      raw.reflectionBag.forEach((cardId) => {
        if (typeof cardId === "string" && reflectionSet.has(cardId) && !seenBag.has(cardId)) {
          reflectionBag.push(cardId);
          seenBag.add(cardId);
        }
      });
    }

    let currentReflectionId =
      typeof raw.currentReflectionId === "string" && reflectionSet.has(raw.currentReflectionId)
        ? raw.currentReflectionId
        : null;
    if (!currentReflectionId && reflectionList.length > 0) {
      const freshBag = shuffleArray(reflectionList.map((c) => c.id));
      currentReflectionId = freshBag.shift();
      reflectionBag.splice(0, reflectionBag.length, ...freshBag);
    }

    const deferredChallenges = {};
    if (raw.deferredChallenges && typeof raw.deferredChallenges === "object") {
      Object.keys(raw.deferredChallenges).forEach((cardId) => {
        if (!challengeSet.has(cardId) || completedChallenges[cardId]) return;
        const item = raw.deferredChallenges[cardId];
        if (!item || typeof item !== "object") return;
        const dueAt = typeof item.dueAt === "string" ? item.dueAt : new Date().toISOString();
        const deferredAt =
          typeof item.deferredAt === "string" ? item.deferredAt : new Date().toISOString();
        const cardsRemaining =
          typeof item.cardsRemaining === "number" && Number.isFinite(item.cardsRemaining)
            ? Math.max(0, Math.round(item.cardsRemaining))
            : CONFIG.DEFER_MIN_CARDS;
        deferredChallenges[cardId] = { deferredAt, dueAt, cardsRemaining };
      });
    }

    return {
      version: 3,
      cards,
      challengeQueue,
      completedChallenges,
      deferredChallenges,
      rhythmStep: raw.rhythmStep === "reflection" ? "reflection" : "challenge",
      currentReflectionId,
      reflectionBag,
      drafts,
      history,
      deleted
    };
  }

  function createDefaultState() {
    const baseCards = Array.isArray(DEFAULT_CARDS)
      ? DEFAULT_CARDS.map((card) => {
          const category = card.category === "reflection" ? "reflection" : "challenge";
          const mapped = {
            id: String(card.id),
            category,
            text: String(card.text),
            updatedAt: CONFIG.DEFAULT_TIMESTAMP
          };
          if (category === "challenge") {
            const level = normalizeDifficulty(card.level);
            if (level) mapped.level = level;
          }
          return mapped;
        })
      : [];

    return normalizeState({
      version: 3,
      cards: baseCards,
      challengeQueue: [],
      completedChallenges: {},
      deferredChallenges: {},
      rhythmStep: "challenge",
      currentReflectionId: null,
      reflectionBag: [],
      drafts: {},
      history: [],
      deleted: {}
    });
  }

  function syncDefaultCards(currentState) {
    if (!Array.isArray(DEFAULT_CARDS)) return false;

    const defaultIdSet = new Set(DEFAULT_CARDS.map((c) => String(c.id)));
    let changed = false;

    // Remove retired default cards that are no longer in DEFAULT_CARDS (keep custom user cards)
    const removedIds = new Set();
    currentState.cards = currentState.cards.filter((card) => {
      if (card.updatedAt === CONFIG.DEFAULT_TIMESTAMP && !defaultIdSet.has(card.id)) {
        removedIds.add(card.id);
        return false;
      }
      return true;
    });

    if (removedIds.size > 0) {
      changed = true;
      currentState.challengeQueue = currentState.challengeQueue.filter((id) => !removedIds.has(id));
      currentState.reflectionBag = currentState.reflectionBag.filter((id) => !removedIds.has(id));
      removedIds.forEach((id) => {
        delete currentState.completedChallenges[id];
        if (currentState.deferredChallenges) delete currentState.deferredChallenges[id];
        delete currentState.drafts[id];
      });
      if (removedIds.has(currentState.currentReflectionId)) {
        currentState.currentReflectionId = null;
      }
    }

    const existingMap = new Map(currentState.cards.map((c) => [c.id, c]));
    const newChallengeIds = [];
    const newReflectionIds = [];

    DEFAULT_CARDS.forEach((defCard) => {
      const id = String(defCard.id);
      const category = defCard.category === "reflection" ? "reflection" : "challenge";
      const text = String(defCard.text).trim();
      const defLevel = category === "challenge" ? normalizeDifficulty(defCard.level) : null;

      if (currentState.deleted && currentState.deleted[id]) return;

      const existing = existingMap.get(id);
      if (!existing) {
        const added = {
          id,
          category,
          text,
          updatedAt: CONFIG.DEFAULT_TIMESTAMP
        };
        if (defLevel) added.level = defLevel;
        currentState.cards.push(added);
        if (category === "challenge" && !currentState.completedChallenges[id]) {
          newChallengeIds.push(id);
        } else if (category === "reflection") {
          newReflectionIds.push(id);
        }
        changed = true;
      } else {
        if (existing.updatedAt === CONFIG.DEFAULT_TIMESTAMP && existing.text !== text) {
          existing.text = text;
          existing.category = category;
          changed = true;
        }
        if (category === "challenge" && defLevel && existing.level !== defLevel) {
          existing.level = defLevel;
          changed = true;
        }
      }
    });

    if (newChallengeIds.length > 0) {
      if (currentState.challengeQueue.length === 0) {
        const challengeCards = currentState.cards.filter((c) => c.category === "challenge");
        currentState.challengeQueue = buildFreshChallengeQueue(
          challengeCards,
          currentState.completedChallenges
        );
      } else {
        shuffleArray(newChallengeIds).forEach((id) => {
          const insertAt =
            currentState.challengeQueue.length > 1
              ? 1 + Math.floor(Math.random() * currentState.challengeQueue.length)
              : currentState.challengeQueue.length;
          currentState.challengeQueue.splice(insertAt, 0, id);
        });
      }
    }

    if (newReflectionIds.length > 0 && !currentState.currentReflectionId) {
      const freshBag = shuffleArray(newReflectionIds);
      currentState.currentReflectionId = freshBag.shift() || null;
      currentState.reflectionBag = freshBag;
    }

    return changed;
  }

  function serializeState(stateObj, includeExportTimestamp) {
    const payload = {
      version: 3,
      cards: stateObj.cards,
      challengeQueue: stateObj.challengeQueue,
      completedChallenges: stateObj.completedChallenges,
      deferredChallenges: stateObj.deferredChallenges || {},
      rhythmStep: stateObj.rhythmStep,
      currentReflectionId: stateObj.currentReflectionId,
      reflectionBag: stateObj.reflectionBag,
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

    const mergedDeferred = { ...(localState.deferredChallenges || {}) };
    Object.entries(incomingState.deferredChallenges || {}).forEach(([cardId, inc]) => {
      if (!survivingIds.has(cardId) || mergedCompleted[cardId]) return;
      const loc = mergedDeferred[cardId];
      if (!loc || toTimestamp(inc.deferredAt) > toTimestamp(loc.deferredAt)) {
        mergedDeferred[cardId] = inc;
      }
    });

    const merged = normalizeState({
      version: 3,
      cards: mergedCards,
      challengeQueue: localState.challengeQueue,
      completedChallenges: mergedCompleted,
      deferredChallenges: mergedDeferred,
      rhythmStep: localState.rhythmStep,
      currentReflectionId: localState.currentReflectionId,
      reflectionBag: localState.reflectionBag,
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
    if (encoded.length > CONFIG.MAX_SYNC_URL_LENGTH * 2) {
      throw new Error("Sync-Link ist zu groß.");
    }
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

    if (plainBytes.byteLength > CONFIG.MAX_IMPORT_BYTES) {
      throw new Error("Sync-Daten überschreiten das Größenlimit.");
    }

    const json = new TextDecoder().decode(plainBytes);
    return normalizeState(JSON.parse(json));
  }

  // =========================================================================
  // 5. App Runtime State & DOM References
  // =========================================================================
  let prefs = loadPrefs();
  let state = loadState();
  let activeMode = "rhythm";
  let pendingSyncState = null;
  let isAnimatingSwipe = false;
  let isCardFlipped = false;
  let lastUndoSnapshot = null;
  let nextReflectionId = null;
  let lastPreviewKey = "";
  let hasPendingNoteSave = false;
  let appNoticeActionHandler = null;
  let syncDialogPreviousFocus = null;
  let isGistSyncing = false;
  let gistSyncQueued = false;
  let gistPendingPush = false;
  let suppressNextGistSchedule = false;

  const timers = {
    noteFeedback: null,
    noteSave: null,
    undo: null,
    cardTransition: null,
    stampHold: null,
    swipeComplete: null,
    appNotice: null,
    gistSync: null,
    introCleanup: null
  };

  const dom = {
    appRoot: document.querySelector(".app"),
    themeColorMeta: document.getElementById("theme-color-meta"),
    filterButtons: document.querySelectorAll(".filter-btn"),
    themeToggleBtn: document.getElementById("theme-toggle-btn"),
    themeToggleLabel: document.getElementById("theme-toggle-label"),

    openProgressBtn: document.getElementById("open-progress-btn"),
    closeProgressBtn: document.getElementById("close-progress-btn"),
    progressBackdrop: document.getElementById("progress-backdrop"),
    progressPanel: document.getElementById("progress-panel"),

    openManagerBtn: document.getElementById("open-manager-btn"),
    syncStatusDot: document.getElementById("sync-status-dot"),
    closeManagerBtn: document.getElementById("close-manager-btn"),
    managerBackdrop: document.getElementById("manager-backdrop"),
    managerPanel: document.getElementById("manager-panel"),

    cardLiveStatus: document.getElementById("card-live-status"),
    lowEnergyIndicator: document.getElementById("low-energy-indicator"),
    cardStackInner: document.querySelector(".card-stack-inner"),
    cardStackLips: [
      document.getElementById("card-stack-lip-1"),
      document.getElementById("card-stack-lip-2"),
      document.getElementById("card-stack-lip-3"),
      document.getElementById("card-stack-lip-4")
    ],
    cardFooterRow: document.getElementById("card-footer-row"),
    cardNext: document.getElementById("card-next"),
    cardNextCategory: document.getElementById("card-next-category"),
    cardNextStepHint: document.getElementById("card-next-step-hint"),
    cardNextText: document.getElementById("card-next-text"),
    swipeBadgeLeft: document.getElementById("swipe-badge-left"),
    swipeBadgeRight: document.getElementById("swipe-badge-right"),
    cardDisplay: document.getElementById("card-display"),
    cardFlipInner: document.getElementById("card-flip-inner"),
    cardStamp: document.getElementById("card-stamp"),
    cardCategory: document.getElementById("card-category"),
    cardStepHint: document.getElementById("card-step-hint"),
    cardTodayContext: document.getElementById("card-today-context"),
    cardText: document.getElementById("card-text"),

    interactionArea: document.getElementById("interaction-area"),
    difficultySection: document.getElementById("difficulty-section"),
    difficultyButtons: document.querySelectorAll(".difficulty-btn"),
    toggleNoteBtn: document.getElementById("toggle-note-btn"),
    toggleNoteLabel: document.getElementById("toggle-note-label"),
    noteHasDot: document.getElementById("note-has-dot"),
    flipBackBtn: document.getElementById("flip-back-btn"),
    cardNoteInput: document.getElementById("card-note"),
    noteFeedback: document.getElementById("note-feedback"),

    appNotice: document.getElementById("app-notice"),
    appNoticeText: document.getElementById("app-notice-text"),
    appNoticeAction: document.getElementById("app-notice-action"),

    undoBar: document.getElementById("undo-bar"),
    undoText: document.getElementById("undo-text"),
    undoBtn: document.getElementById("undo-btn"),
    swipeCueLeftBtn: document.getElementById("swipe-cue-left-btn"),
    swipeCueRightBtn: document.getElementById("swipe-cue-right-btn"),
    swipeCueLeft: document.getElementById("swipe-cue-left"),
    swipeCueRight: document.getElementById("swipe-cue-right"),
    deckCompleteArea: document.getElementById("deck-complete-area"),
    restartChallengesBtn: document.getElementById("restart-challenges-btn"),

    progressFraction: document.getElementById("progress-fraction"),
    progressWeekSummary: document.getElementById("progress-week-summary"),
    progressCaption: document.getElementById("progress-caption"),
    stampGrid: document.getElementById("stamp-grid"),
    stampDetail: document.getElementById("stamp-detail"),
    stampDetailMeta: document.getElementById("stamp-detail-meta"),
    stampDetailText: document.getElementById("stamp-detail-text"),
    stampDetailNote: document.getElementById("stamp-detail-note"),
    closeStampDetailBtn: document.getElementById("close-stamp-detail-btn"),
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

    prefLowEnergy: document.getElementById("pref-low-energy"),
    prefSound: document.getElementById("pref-sound"),
    addCardForm: document.getElementById("add-card-form"),
    newCardText: document.getElementById("new-card-text"),
    newCardCategory: document.getElementById("new-card-category"),
    gistStatusText: document.getElementById("gist-status-text"),
    gistConnectForm: document.getElementById("gist-connect-form"),
    gistTokenInput: document.getElementById("gist-token-input"),
    gistConnectBtn: document.getElementById("gist-connect-btn"),
    gistConnectedActions: document.getElementById("gist-connected-actions"),
    gistSyncNowBtn: document.getElementById("gist-sync-now-btn"),
    gistDisconnectBtn: document.getElementById("gist-disconnect-btn"),
    shareSyncBtn: document.getElementById("share-sync-btn"),
    exportBtn: document.getElementById("export-btn"),
    importBtn: document.getElementById("import-btn"),
    importFileInput: document.getElementById("import-file-input"),
    backupFeedback: document.getElementById("backup-feedback"),
    managerFilter: document.getElementById("manager-filter"),
    managerSearch: document.getElementById("manager-search"),
    cardsCount: document.getElementById("cards-count"),
    cardsList: document.getElementById("cards-list"),

    syncBackdrop: document.getElementById("sync-backdrop"),
    syncDialog: document.getElementById("sync-dialog"),
    syncDialogSummary: document.getElementById("sync-dialog-summary"),
    confirmSyncBtn: document.getElementById("confirm-sync-btn"),
    cancelSyncBtn: document.getElementById("cancel-sync-btn")
  };

  function showAppNotice(message, options) {
    if (!dom.appNotice || !dom.appNoticeText) return;
    window.clearTimeout(timers.appNotice);
    timers.appNotice = null;
    dom.appNoticeText.textContent = message;

    const opts = options || {};
    if (dom.appNoticeAction) {
      if (opts.actionLabel && typeof opts.onAction === "function") {
        dom.appNoticeAction.textContent = opts.actionLabel;
        dom.appNoticeAction.hidden = false;
        appNoticeActionHandler = opts.onAction;
      } else {
        dom.appNoticeAction.hidden = true;
        appNoticeActionHandler = null;
      }
    }

    dom.appNotice.hidden = false;
    if (opts.autoDismissMs && opts.autoDismissMs > 0) {
      timers.appNotice = window.setTimeout(hideAppNotice, opts.autoDismissMs);
    }
  }

  function hideAppNotice() {
    window.clearTimeout(timers.appNotice);
    timers.appNotice = null;
    appNoticeActionHandler = null;
    if (dom.appNotice) dom.appNotice.hidden = true;
    if (dom.appNoticeAction) dom.appNoticeAction.hidden = true;
  }

  function saveState() {
    try {
      localStorage.setItem(CONFIG.STORAGE_KEY, JSON.stringify(state));
      if (!suppressNextGistSchedule) {
        scheduleGistSync();
      }
      return true;
    } catch {
      showAppNotice(
        "Speicher voll oder blockiert – Änderungen können nicht lokal gesichert werden.",
        { autoDismissMs: 0 }
      );
      return false;
    }
  }

  function flushPendingSave(showNoteFeedback) {
    if (!hasPendingNoteSave) return true;
    window.clearTimeout(timers.noteSave);
    timers.noteSave = null;
    hasPendingNoteSave = false;
    const saved = saveState();
    if (showNoteFeedback && dom.noteFeedback) {
      dom.noteFeedback.textContent = saved ? "Gespeichert" : "Nicht lokal gespeichert";
      window.clearTimeout(timers.noteFeedback);
      timers.noteFeedback = window.setTimeout(() => {
        dom.noteFeedback.textContent = "";
      }, 1300);
    }
    return saved;
  }

  function syncModalScrollLock() {
    const progressOpen = !dom.progressPanel.hidden;
    const managerOpen = !dom.managerPanel.hidden;
    const syncOpen = !dom.syncDialog.hidden;
    const anyOpen = progressOpen || managerOpen || syncOpen;
    document.body.classList.toggle("has-modal-open", anyOpen);

    if (dom.appRoot) dom.appRoot.inert = anyOpen;
    if (dom.progressPanel) dom.progressPanel.inert = syncOpen;
    if (dom.managerPanel) dom.managerPanel.inert = syncOpen;
  }

  // =========================================================================
  // 6. Card Selection & Deck Operations
  // =========================================================================
  const getCardById = (id) => (id ? state.cards.find((c) => c.id === id) || null : null);

  const getCardsByCategory = (category) =>
    category === "all" ? state.cards : state.cards.filter((c) => c.category === category);

  function refillReflectionBag(excludeId) {
    const pool = getCardsByCategory("reflection").map((c) => c.id);
    if (pool.length === 0) return [];
    const shuffled = shuffleArray(pool);
    if (shuffled.length > 1 && excludeId && shuffled[0] === excludeId) {
      const swapIdx = 1 + Math.floor(Math.random() * (shuffled.length - 1));
      [shuffled[0], shuffled[swapIdx]] = [shuffled[swapIdx], shuffled[0]];
    }
    return shuffled;
  }

  function sanitizeReflectionBag(excludeId) {
    const pool = getCardsByCategory("reflection");
    const validIds = new Set(pool.map((c) => c.id));
    if (!Array.isArray(state.reflectionBag)) {
      state.reflectionBag = [];
    }
    const seen = new Set();
    state.reflectionBag = state.reflectionBag.filter((id) => {
      if (!validIds.has(id) || seen.has(id)) return false;
      seen.add(id);
      return true;
    });
    if (pool.length > 1 && excludeId && state.reflectionBag[0] === excludeId) {
      state.reflectionBag.shift();
    }
  }

  function ensureNextReflectionId() {
    const pool = getCardsByCategory("reflection");
    if (pool.length === 0) {
      state.reflectionBag = [];
      nextReflectionId = null;
      return null;
    }
    if (pool.length === 1) {
      state.reflectionBag = [];
      nextReflectionId = pool[0].id;
      return nextReflectionId;
    }

    sanitizeReflectionBag(state.currentReflectionId);
    if (state.reflectionBag.length === 0) {
      state.reflectionBag = refillReflectionBag(state.currentReflectionId);
    }
    nextReflectionId = state.reflectionBag[0] || null;
    return nextReflectionId;
  }

  function pickNextReflection(excludeCurrent) {
    const pool = getCardsByCategory("reflection");
    if (pool.length === 0) {
      state.currentReflectionId = null;
      state.reflectionBag = [];
      nextReflectionId = null;
      return;
    }
    if (pool.length === 1) {
      state.currentReflectionId = pool[0].id;
      state.reflectionBag = [];
      nextReflectionId = pool[0].id;
      return;
    }

    const excludeId = excludeCurrent ? state.currentReflectionId : null;
    sanitizeReflectionBag(excludeId);
    if (state.reflectionBag.length === 0) {
      state.reflectionBag = refillReflectionBag(excludeId);
    }
    state.currentReflectionId = state.reflectionBag.shift();
    ensureNextReflectionId();
  }

  function getActiveCategoryToShow() {
    if (activeMode === "challenge") return "challenge";
    if (activeMode === "reflection") return "reflection";
    return state.rhythmStep;
  }

  function getEffectiveChallengeQueue() {
    if (!prefs.lowEnergyMode) return state.challengeQueue;
    return state.challengeQueue.filter((id) => {
      const c = getCardById(id);
      return c && c.level === "leicht";
    });
  }

  function promoteDueDeferredChallenges(preserveFront) {
    if (!state.deferredChallenges) state.deferredChallenges = {};
    const nowMs = Date.now();
    const dueIds = [];

    Object.entries(state.deferredChallenges).forEach(([cardId, info]) => {
      if (state.completedChallenges[cardId] || !state.challengeQueue.includes(cardId)) {
        delete state.deferredChallenges[cardId];
        return;
      }
      if (nowMs >= toTimestamp(info.dueAt) || info.cardsRemaining <= 0) {
        dueIds.push({ cardId, dueAtMs: toTimestamp(info.dueAt) });
      }
    });

    if (dueIds.length === 0) return;
    dueIds.sort((a, b) => a.dueAtMs - b.dueAtMs);

    const activeId = preserveFront ? state.challengeQueue[0] : null;
    dueIds.forEach(({ cardId }) => {
      if (cardId === activeId) {
        delete state.deferredChallenges[cardId];
        return;
      }
      state.challengeQueue = state.challengeQueue.filter((id) => id !== cardId);
      const insertPos = preserveFront && state.challengeQueue.length > 0 ? 1 : 0;
      state.challengeQueue.splice(insertPos, 0, cardId);
      delete state.deferredChallenges[cardId];
    });
  }

  function advanceDeferredCounters(excludeCardId) {
    if (!state.deferredChallenges) return;
    Object.keys(state.deferredChallenges).forEach((cardId) => {
      if (cardId === excludeCardId) return;
      const info = state.deferredChallenges[cardId];
      if (info && typeof info.cardsRemaining === "number" && info.cardsRemaining > 0) {
        info.cardsRemaining -= 1;
      }
    });
  }

  function getActiveCard() {
    const category = getActiveCategoryToShow();
    if (category === "challenge") {
      const queue = getEffectiveChallengeQueue();
      return queue.length > 0 ? getCardById(queue[0]) : null;
    }
    if (!state.currentReflectionId || !getCardById(state.currentReflectionId)) {
      pickNextReflection(false);
    }
    return getCardById(state.currentReflectionId);
  }

  function updateDraft(cardId, patch, options) {
    if (!cardId) return false;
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

    if (options && options.debounce) {
      hasPendingNoteSave = true;
      window.clearTimeout(timers.noteSave);
      timers.noteSave = window.setTimeout(() => {
        flushPendingSave(true);
      }, CONFIG.NOTE_SAVE_DEBOUNCE_MS);
      return true;
    }

    window.clearTimeout(timers.noteSave);
    timers.noteSave = null;
    hasPendingNoteSave = false;
    return saveState();
  }

  function completeCurrentCard() {
    flushPendingSave(false);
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
      if (state.deferredChallenges) delete state.deferredChallenges[card.id];
      state.challengeQueue = state.challengeQueue.filter((id) => id !== card.id);
      advanceDeferredCounters(card.id);
      promoteDueDeferredChallenges(false);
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

  function getNextChallengeAfterSkip(currentCard) {
    const effective = getEffectiveChallengeQueue();
    const rest = effective.filter((id) => id !== currentCard.id);
    if (rest.length === 0) return currentCard;
    if (currentCard.level === "fordernd") {
      const firstNext = getCardById(rest[0]);
      if (firstNext && firstNext.level === "fordernd") {
        const gentlerId = rest.find((id, idx) => {
          if (idx === 0) return false;
          const c = getCardById(id);
          return c && c.level !== "fordernd";
        });
        if (gentlerId) return getCardById(gentlerId);
      }
    }
    return getCardById(rest[0]);
  }

  function skipCurrentCard() {
    flushPendingSave(false);
    const card = getActiveCard();
    if (!card) return;

    if (card.category === "challenge") {
      const rest = state.challengeQueue.filter((id) => id !== card.id);
      if (rest.length === 0) {
        state.challengeQueue = [card.id];
      } else {
        if (card.level === "fordernd") {
          const firstNext = getCardById(rest[0]);
          if (firstNext && firstNext.level === "fordernd") {
            const gentlerIdx = rest.findIndex((id, idx) => {
              if (idx === 0) return false;
              const c = getCardById(id);
              return c && c.level !== "fordernd";
            });
            if (gentlerIdx !== -1) {
              [rest[0], rest[gentlerIdx]] = [rest[gentlerIdx], rest[0]];
            }
          }
        }
        // Smart "Später" deferral: reappear after 3 days or 3-5 other cards
        const deferSteps =
          CONFIG.DEFER_MIN_CARDS +
          Math.floor(Math.random() * (CONFIG.DEFER_MAX_CARDS - CONFIG.DEFER_MIN_CARDS + 1));
        const nowMs = Date.now();
        if (!state.deferredChallenges) state.deferredChallenges = {};
        state.deferredChallenges[card.id] = {
          deferredAt: new Date(nowMs).toISOString(),
          dueAt: new Date(nowMs + CONFIG.DEFER_DAYS_MS).toISOString(),
          cardsRemaining: deferSteps
        };
        const insertIndex = Math.min(rest.length, deferSteps);
        rest.splice(insertIndex, 0, card.id);
        state.challengeQueue = rest;
        advanceDeferredCounters(card.id);
        promoteDueDeferredChallenges(true);
      }
    } else {
      pickNextReflection(true);
    }

    saveState();
    renderMainCard(false, "none");
  }

  // =========================================================================
  // 7. Main Card Rendering, 3D Note Flip, Undo & Swipe Physics
  // =========================================================================
  function updateNoteDot() {
    if (!dom.noteHasDot) return;
    const hasText = dom.cardNoteInput.value.trim().length > 0;
    dom.noteHasDot.hidden = !hasText;
  }

  function setNoteExpanded(expanded, withFeedback) {
    isCardFlipped = Boolean(expanded);
    dom.cardDisplay.classList.toggle("is-flipped", isCardFlipped);
    dom.toggleNoteBtn.setAttribute("aria-expanded", String(isCardFlipped));
    updateNoteDot();
    if (withFeedback) {
      triggerHaptic(10);
      playCardFlip();
    }
    if (isCardFlipped) {
      window.setTimeout(() => {
        if (isCardFlipped && dom.cardNoteInput) {
          dom.cardNoteInput.focus({ preventScroll: true });
        }
      }, prefersReducedMotion() ? 0 : 220);
    } else {
      flushPendingSave(false);
    }
  }

  function updateStackThickness(remainingCount) {
    const thresholds = [2, 10, 35, 65];
    dom.cardStackLips.forEach((lip, idx) => {
      if (lip) lip.hidden = remainingCount < thresholds[idx];
    });
  }

  function formatChallengeStepHint(remaining) {
    const total = getCardsByCategory("challenge").length;
    if (total > 0) {
      const currentNum = Math.min(total, Math.max(1, total - remaining + 1));
      const pad = (n) => String(n).padStart(2, "0");
      return `№ ${pad(currentNum)} / ${pad(total)}`;
    }
    return `${remaining} offen`;
  }

  function formatReflectionStepHint(card) {
    const reflections = getCardsByCategory("reflection");
    const total = reflections.length;
    if (!card || total === 0) {
      return activeMode === "rhythm" ? "ABEND · 2 / 2" : "Wiederholbar";
    }
    const idx = reflections.findIndex((c) => c.id === card.id);
    const num = idx >= 0 ? idx + 1 : 1;
    const pad = (n) => String(n).padStart(2, "0");
    return activeMode === "rhythm"
      ? `ABEND · № ${pad(num)} / ${pad(total)}`
      : `№ ${pad(num)} / ${pad(total)}`;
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
              stepHint: formatReflectionStepHint(reflCard)
            };
          }
        }
        const effQueue = getEffectiveChallengeQueue();
        if (effQueue.length > 1) {
          const nextChallenge = getCardById(effQueue[1]);
          if (nextChallenge) {
            return {
              type: "card",
              card: nextChallenge,
              categoryLabel: CATEGORY_LABELS.challenge,
              stepHint: formatChallengeStepHint(effQueue.length - 1)
            };
          }
        }
        if (totalChallenges > 0) {
          return {
            type: "complete",
            categoryLabel: prefs.lowEnergyMode
              ? "Alle leichten Challenges geschafft"
              : "Alle Challenges gemeistert",
            text: prefs.lowEnergyMode
              ? "Im Wenig-Energie-Modus sind alle leichten Challenges erledigt. Du kannst den Modus jederzeit deaktivieren."
              : `Du hast alle ${totalChallenges} Alltags-Challenges dieser Runde umgesetzt. Schau in deinen Fortschritt oder starte eine neue Runde.`
          };
        }
        return null;
      }

      // Left swipe on challenge: skip -> next in queue (or same card if only 1 left)
      const nextChallenge = getNextChallengeAfterSkip(current);
      if (!nextChallenge) return null;
      return {
        type: "card",
        card: nextChallenge,
        categoryLabel: CATEGORY_LABELS.challenge,
        stepHint: formatChallengeStepHint(getEffectiveChallengeQueue().length)
      };
    }

    // Current card is reflection
    if (direction === "right" && activeMode === "rhythm") {
      const effQueue = getEffectiveChallengeQueue();
      if (effQueue.length > 0) {
        const nextChallenge = getCardById(effQueue[0]);
        if (nextChallenge) {
          return {
            type: "card",
            card: nextChallenge,
            categoryLabel: CATEGORY_LABELS.challenge,
            stepHint: formatChallengeStepHint(effQueue.length)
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
      stepHint: formatReflectionStepHint(nextRefl)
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
      return;
    }

    dom.cardNext.hidden = false;
    if (preview.type === "complete") {
      dom.cardNextCategory.textContent = preview.categoryLabel;
      dom.cardNextStepHint.textContent = "";
      dom.cardNextText.textContent = preview.text;
      dom.cardNextText.classList.add("card-empty");
    } else {
      dom.cardNextCategory.textContent = preview.categoryLabel;
      dom.cardNextStepHint.textContent = preview.stepHint;
      dom.cardNextText.textContent = preview.card.text;
      dom.cardNextText.classList.remove("card-empty");
    }
  }

  function clearIntroAnimation() {
    window.clearTimeout(timers.introCleanup);
    timers.introCleanup = null;
    if (dom.appRoot) {
      dom.appRoot.classList.remove("is-intro-animating", "is-intro-reduced");
    }
    if (dom.cardStackInner) {
      dom.cardStackInner.classList.remove("is-deck-settling");
    }
  }

  function playDeckSettleAnimation() {
    if (!dom.cardStackInner || prefersReducedMotion()) return;
    window.clearTimeout(timers.introCleanup);
    dom.cardStackInner.classList.remove("is-deck-settling");
    void dom.cardStackInner.offsetWidth;
    dom.cardStackInner.classList.add("is-deck-settling");
    timers.introCleanup = window.setTimeout(clearIntroAnimation, 390);
  }

  function playIntroAnimationOnce() {
    if (!dom.appRoot) return;
    if (prefersReducedMotion()) {
      dom.appRoot.classList.add("is-intro-reduced");
      timers.introCleanup = window.setTimeout(clearIntroAnimation, 240);
      return;
    }

    dom.appRoot.classList.add("is-intro-animating");
    timers.introCleanup = window.setTimeout(clearIntroAnimation, 440);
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
      dom.cardNext.classList.add("no-transition");
    }
    dom.cardDisplay.style.transform = "";
    dom.cardDisplay.style.opacity = "";
    dom.cardDisplay.classList.remove(
      "is-flying",
      "is-dragging",
      "is-tilting-left",
      "is-tilting-right"
    );
    if (dom.cardStamp) {
      dom.cardStamp.classList.remove("is-stamped");
    }
    if (instant) {
      // Force cardDisplay back into place on top BEFORE resetting cardNext underneath (zero flicker)
      void dom.cardDisplay.offsetWidth;
      dom.cardNext.style.transform = "";
      dom.cardNext.style.opacity = "";
      dom.cardNext.classList.remove("is-dragging", "is-promoting");
      void dom.cardNext.offsetWidth;
      dom.cardDisplay.classList.remove("no-transition");
      dom.cardNext.classList.remove("no-transition");
    } else {
      dom.cardNext.style.transform = "";
      dom.cardNext.style.opacity = "";
      dom.cardNext.classList.remove("is-dragging", "is-promoting");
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
      if (dom.lowEnergyIndicator) {
        dom.lowEnergyIndicator.hidden = !prefs.lowEnergyMode;
      }

      if (!card) {
        document.body.dataset.cardKind = "challenge";
        setNoteExpanded(false, false);
        dom.cardDisplay.classList.remove("is-swipeable");
        updateStackThickness(0);
        renderNextCard("right", true);
        if (dom.cardFooterRow) dom.cardFooterRow.hidden = true;
        dom.interactionArea.hidden = true;
        dom.cardText.classList.add("card-empty");
        dom.cardStepHint.textContent = "";
        if (dom.cardTodayContext) {
          dom.cardTodayContext.textContent = "";
          dom.cardTodayContext.hidden = true;
        }

        if (categoryToShow === "challenge" && prefs.lowEnergyMode && state.challengeQueue.length > 0) {
          dom.cardCategory.textContent = "Alle leichten Challenges geschafft";
          dom.cardText.textContent =
            "Alle leichten Alltags-Challenges sind erledigt. Deaktiviere oben den Wenig-Energie-Modus, um mit den übrigen Karten weiterzumachen.";
          dom.deckCompleteArea.hidden = true;
        } else if (categoryToShow === "challenge" && totalChallenges > 0) {
          dom.cardCategory.textContent = "Alle Challenges gemeistert";
          dom.cardText.textContent = `Du hast alle ${totalChallenges} Alltags-Challenges dieser Runde umgesetzt. Schau in deinen Fortschritt oder starte eine neue Runde.`;
          dom.deckCompleteArea.hidden = false;
        } else {
          dom.cardCategory.textContent = CATEGORY_LABELS[categoryToShow] || "Keine Karten";
          dom.cardText.textContent =
            "In dieser Kategorie sind derzeit keine Karten vorhanden. Du kannst unter „Verwalten“ neue anlegen.";
          dom.deckCompleteArea.hidden = true;
        }
        if (dom.cardLiveStatus) {
          dom.cardLiveStatus.textContent = dom.cardCategory.textContent;
        }
        return;
      }

      document.body.dataset.cardKind = card.category;
      dom.deckCompleteArea.hidden = true;
      if (dom.cardFooterRow) dom.cardFooterRow.hidden = false;
      dom.interactionArea.hidden = false;
      dom.cardDisplay.classList.add("is-swipeable");
      dom.cardText.classList.remove("card-empty");

      dom.cardCategory.textContent = CATEGORY_LABELS[card.category] || "";
      dom.cardText.textContent = card.text;

      const draft = state.drafts[card.id] || { difficulty: null, note: "" };

      if (card.category === "challenge") {
        dom.cardStepHint.textContent = formatChallengeStepHint(getEffectiveChallengeQueue().length);
        dom.difficultySection.hidden = false;
        dom.swipeBadgeLeft.textContent = "Später nochmal";
        dom.swipeBadgeRight.textContent = "Gemacht";
        dom.swipeCueLeft.textContent = "Später";
        dom.swipeCueRight.textContent = "Gemacht";
        dom.cardNoteInput.placeholder =
          "Wann und wo heute? (z. B. nach dem Mittagessen)";
        if (dom.cardTodayContext) {
          dom.cardTodayContext.textContent = "";
          dom.cardTodayContext.hidden = true;
        }

        dom.difficultyButtons.forEach((btn) => {
          const isSelected = btn.dataset.difficulty === draft.difficulty;
          btn.classList.toggle("is-selected", isSelected);
          btn.setAttribute("aria-pressed", String(isSelected));
        });
      } else {
        dom.cardStepHint.textContent = formatReflectionStepHint(card);
        dom.difficultySection.hidden = true;
        dom.swipeBadgeLeft.textContent = "Andere Frage";
        dom.swipeBadgeRight.textContent = "Reflektiert";
        dom.swipeCueLeft.textContent = "Andere Frage";
        dom.swipeCueRight.textContent = "Reflektiert";
        dom.cardNoteInput.placeholder = "Optional: Kurzer Gedanke zu dieser Frage";

        if (dom.cardTodayContext) {
          let todayChallenge = null;
          if (activeMode === "rhythm") {
            const todayKey = getLocalDateKey(new Date());
            todayChallenge = state.history.find(
              (h) => h.category === "challenge" && getLocalDateKey(h.completedAt) === todayKey
            );
          }
          if (todayChallenge) {
            dom.cardTodayContext.textContent =
              "Heute umgesetzt: " + truncateText(todayChallenge.text, 110);
            dom.cardTodayContext.hidden = false;
          } else {
            dom.cardTodayContext.textContent = "";
            dom.cardTodayContext.hidden = true;
          }
        }
      }

      dom.cardNoteInput.value = draft.note || "";
      dom.noteFeedback.textContent = "";
      setNoteExpanded(false, false);
      const stableDeckSize =
        activeMode === "reflection"
          ? getCardsByCategory("reflection").length
          : getEffectiveChallengeQueue().length;
      updateStackThickness(stableDeckSize);
      renderNextCard("right", true);

      if (dom.cardLiveStatus) {
        dom.cardLiveStatus.textContent = `${CATEGORY_LABELS[card.category] || ""}: ${card.text}`;
      }
    };

    if (!animate || prefersReducedMotion()) {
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

  function cancelPendingSwipe() {
    window.clearTimeout(timers.stampHold);
    timers.stampHold = null;
    window.clearTimeout(timers.swipeComplete);
    timers.swipeComplete = null;
    window.clearTimeout(timers.cardTransition);
    timers.cardTransition = null;
    isAnimatingSwipe = false;
    dom.cardDisplay.classList.remove("is-transitioning");
    dom.cardNext.style.visibility = "";
    resetSwipeVisuals(true);
  }

  function animateCardAction(direction) {
    const activeCard = getActiveCard();
    if (isAnimatingSwipe || isCardFlipped || !activeCard) return;

    isAnimatingSwipe = true;
    window.clearTimeout(timers.cardTransition);
    timers.cardTransition = null;
    dom.cardDisplay.classList.remove("is-transitioning");
    dom.cardNext.style.visibility = "";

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
    dom.cardNext.classList.remove("is-dragging");

    if (prefersReducedMotion()) {
      if (direction === "right") {
        completeCurrentCard();
      } else {
        skipCurrentCard();
      }
      showUndoBar(undoMessage, undoSnapshot);
      isAnimatingSwipe = false;
      return;
    }

    const startFlyOut = () => {
      window.requestAnimationFrame(() => {
        const flyDistance = Math.max(window.innerWidth * 0.72, 420);
        const sign = direction === "right" ? 1 : -1;

        dom.cardDisplay.classList.add("is-flying");
        dom.cardDisplay.style.transform = `translate3d(${Math.round(sign * flyDistance)}px, 24px, 0) rotate(${sign * 20}deg)`;
        dom.cardDisplay.style.opacity = "0";

        dom.cardNext.style.transform = "";
        dom.cardNext.style.opacity = "";
        dom.cardNext.classList.add("is-promoting");

        const activeBadge = direction === "right" ? dom.swipeBadgeRight : dom.swipeBadgeLeft;
        const inactiveBadge = direction === "right" ? dom.swipeBadgeLeft : dom.swipeBadgeRight;
        activeBadge.style.opacity = "1";
        activeBadge.style.transform = "scale(1)";
        inactiveBadge.style.opacity = "0";

        timers.swipeComplete = window.setTimeout(() => {
          timers.swipeComplete = null;
          if (direction === "right") {
            completeCurrentCard();
          } else {
            skipCurrentCard();
          }
          showUndoBar(undoMessage, undoSnapshot);
          isAnimatingSwipe = false;
        }, 255);
      });
    };

    if (direction === "right" && dom.cardStamp) {
      playStampThud();
      dom.cardStamp.textContent = activeCard.category === "challenge" ? "Gemacht" : "Reflektiert";
      dom.cardStamp.classList.add("is-stamped");
      timers.stampHold = window.setTimeout(() => {
        timers.stampHold = null;
        playPaperSlide();
        startFlyOut();
      }, 175);
    } else {
      playPaperSlide();
      startFlyOut();
    }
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
    let hasPointerCapture = false;

    const releaseCaptureIfHeld = () => {
      if (!hasPointerCapture || pointerId === null) return;
      hasPointerCapture = false;
      try {
        dom.cardDisplay.releasePointerCapture(pointerId);
      } catch {
        // Ignore if already released
      }
    };

    dom.cardDisplay.addEventListener("pointerdown", (event) => {
      clearIntroAnimation();
      if (isAnimatingSwipe || isCardFlipped || !getActiveCard()) return;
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
      hasPointerCapture = false;
      dom.cardDisplay.classList.remove("is-undo-entering");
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
        dom.cardNext.classList.add("is-dragging");
        try {
          dom.cardDisplay.setPointerCapture(pointerId);
          hasPointerCapture = true;
        } catch {
          hasPointerCapture = false;
        }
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

      const rotation = Math.max(-20, Math.min(20, dx * 0.11));
      const arcY = Math.min(16, Math.abs(dx) * 0.055);
      dom.cardDisplay.style.transform = `translate3d(${dx}px, ${arcY.toFixed(1)}px, 0) rotate(${rotation.toFixed(2)}deg)`;

      const nextY = 3 * (1 - ratio);
      const nextScale = 0.99 + ratio * 0.01;
      const nextOpacity = 0.96 + ratio * 0.04;
      dom.cardNext.style.transform = `translate3d(0, ${nextY.toFixed(2)}px, 0) scale(${nextScale.toFixed(4)})`;
      dom.cardNext.style.opacity = nextOpacity.toFixed(3);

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

    const cancelDrag = (event) => {
      if (!dragging || event.pointerId !== pointerId) return;
      dragging = false;
      releaseCaptureIfHeld();
      axisLocked = null;
      resetSwipeVisuals(false);
    };

    const finishDrag = (event) => {
      if (!dragging || event.pointerId !== pointerId) return;
      dragging = false;
      releaseCaptureIfHeld();

      if (axisLocked !== "x") return;

      const now = performance.now();
      const elapsed = Math.max(1, now - startTime);
      const avgVelocity = currentX / elapsed;
      const effectiveVelocity =
        Math.abs(velocityX) > Math.abs(avgVelocity) ? velocityX : avgVelocity;
      const isRecentMove = now - lastTime < CONFIG.FLICK_MAX_AGE_MS;

      const isFlickRight =
        isRecentMove &&
        currentX >= CONFIG.FLICK_MIN_DISTANCE &&
        effectiveVelocity >= CONFIG.FLICK_MIN_VELOCITY;
      const isFlickLeft =
        isRecentMove &&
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
    dom.cardDisplay.addEventListener("pointercancel", cancelDrag);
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
    cancelPendingSwipe();
    hideUndoBar();
    state.completedChallenges = {};
    state.deferredChallenges = {};
    state.history = [];
    state.drafts = {};
    state.challengeQueue = buildFreshChallengeQueue(
      getCardsByCategory("challenge"),
      state.completedChallenges
    );
    state.rhythmStep = "challenge";
    state.reflectionBag = [];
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
    state.deferredChallenges = {};
    state.challengeQueue = buildFreshChallengeQueue(
      getCardsByCategory("challenge"),
      state.completedChallenges
    );
    state.rhythmStep = "challenge";
    saveState();
    renderMainCard(true);
  }

  function renderProgressPanel() {
    const totalChallenges = getCardsByCategory("challenge").length;
    const doneChallenges = Object.keys(state.completedChallenges).length;

    dom.progressFraction.textContent = `${doneChallenges} / ${totalChallenges}`;

    // Render analog 90-box stamp card grid
    if (dom.stampGrid) {
      const completedEntries = Object.entries(state.completedChallenges)
        .map(([cardId, info]) => {
          const card = getCardById(cardId);
          const histMatch = state.history.find(
            (h) => h.category === "challenge" && h.cardId === cardId
          );
          return {
            cardId,
            text: (card && card.text) || (histMatch && histMatch.text) || "",
            difficulty: info.difficulty || null,
            note: info.note || "",
            completedAt: info.completedAt || ""
          };
        })
        .sort((a, b) => toTimestamp(a.completedAt) - toTimestamp(b.completedAt));

      const slotCount = Math.max(totalChallenges, completedEntries.length);
      const gridFrag = document.createDocumentFragment();
      if (dom.stampDetail) dom.stampDetail.hidden = true;

      for (let i = 0; i < slotCount; i += 1) {
        const entry = completedEntries[i];
        if (entry) {
          const cell = createEl("button", "stamp-cell is-done");
          cell.type = "button";
          cell.setAttribute("role", "listitem");
          cell.setAttribute(
            "aria-label",
            `Challenge ${i + 1} erledigt am ${formatDate(entry.completedAt)}`
          );
          cell.addEventListener("click", () => {
            dom.stampGrid.querySelectorAll(".is-active-detail").forEach((el) => {
              el.classList.remove("is-active-detail");
            });
            cell.classList.add("is-active-detail");
            if (dom.stampDetail) {
              const parts = [];
              if (entry.completedAt) parts.push(formatDate(entry.completedAt));
              if (entry.difficulty && DIFFICULTY_LABELS[entry.difficulty]) {
                parts.push(DIFFICULTY_LABELS[entry.difficulty]);
              }
              dom.stampDetailMeta.textContent = parts.join(" · ") || "Erledigt";
              dom.stampDetailText.textContent = entry.text;
              if (entry.note && entry.note.trim()) {
                dom.stampDetailNote.textContent = entry.note.trim();
                dom.stampDetailNote.hidden = false;
              } else {
                dom.stampDetailNote.textContent = "";
                dom.stampDetailNote.hidden = true;
              }
              dom.stampDetail.hidden = false;
            }
          });
          gridFrag.appendChild(cell);
        } else {
          const emptyCell = createEl("span", "stamp-cell");
          emptyCell.setAttribute("role", "listitem");
          emptyCell.setAttribute("aria-label", `Offener Platz ${i + 1}`);
          gridFrag.appendChild(emptyCell);
        }
      }
      dom.stampGrid.replaceChildren(gridFrag);
    }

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

    if (dom.progressWeekSummary) {
      const now = new Date();
      const dayOfWeek = (now.getDay() + 6) % 7; // Monday = 0
      const weekStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - dayOfWeek);
      const weekStartMs = weekStart.getTime();
      let weekChallenges = 0;
      let weekReflections = 0;
      state.history.forEach((h) => {
        if (toTimestamp(h.completedAt) >= weekStartMs) {
          if (h.category === "challenge") weekChallenges += 1;
          else weekReflections += 1;
        }
      });
      dom.progressWeekSummary.textContent = `Diese Woche: ${weekChallenges} ${weekChallenges === 1 ? "Challenge" : "Challenges"} · ${weekReflections} ${weekReflections === 1 ? "Reflexion" : "Reflexionen"}`;
    }

    if (challengeDoneCount === 0 && reflectionCount === 0) {
      dom.progressCaption.textContent =
        "Jede abgeschlossene Challenge und Reflexion erscheint hier als konkreter Nachweis deines Fortschritts.";
    } else if (doneChallenges === totalChallenges && totalChallenges > 0) {
      dom.progressCaption.textContent =
        "Alle Challenges der aktuellen Runde sind geschafft. Du kannst jederzeit eine neue Runde starten.";
    } else if (hardCount > 0) {
      dom.progressCaption.textContent = `Du hast bereits ${hardCount} ${hardCount === 1 ? "fordernde Challenge" : "fordernde Challenges"} durchgezogen – genau diese Momente stärken deine Selbstwirksamkeit.`;
    } else {
      dom.progressCaption.textContent =
        "Konstante kleine Schritte wirken stärker als seltene große Vorhaben.";
    }

    const filter = dom.historyFilter.value;
    let filteredHistory = state.history;
    if (filter === "challenge" || filter === "reflection") {
      filteredHistory = state.history.filter((h) => h.category === filter);
    } else if (filter === "fordernd") {
      filteredHistory = state.history.filter((h) => h.difficulty === "fordernd");
    } else if (filter === "with-note") {
      filteredHistory = state.history.filter((h) => Boolean(h.note && h.note.trim()));
    }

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
    renderGistSyncUI();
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
    const query = dom.managerSearch ? dom.managerSearch.value.trim().toLowerCase() : "";
    const allInCategory = getCardsByCategory(dom.managerFilter.value);
    const cards = query
      ? allInCategory.filter((card) => {
          const completed = state.completedChallenges[card.id];
          const draft = state.drafts[card.id];
          const noteText = ((completed && completed.note) || (draft && draft.note) || "").toLowerCase();
          return card.text.toLowerCase().includes(query) || noteText.includes(query);
        })
      : allInCategory;
    dom.cardsCount.textContent = String(cards.length);

    if (cards.length === 0) {
      dom.cardsList.replaceChildren(
        createEl(
          "li",
          "list-empty",
          query ? "Keine Karten passend zur Suche gefunden." : "Keine Karten in dieser Ansicht."
        )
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
      const textEl = createEl("p", "card-item-text", card.text);
      li.appendChild(textEl);

      const displayNote = (completed && completed.note) || (draft && draft.note) || "";
      if (displayNote.trim()) {
        li.appendChild(createEl("p", "card-item-note", displayNote.trim()));
      }

      const actions = createEl("div", "card-item-actions");
      const showBtn = createEl("button", "item-action-btn", "Anzeigen");
      showBtn.type = "button";
      showBtn.addEventListener("click", () => {
        hideUndoBar();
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

      const editBtn = createEl("button", "item-action-btn", "Bearbeiten");
      editBtn.type = "button";
      editBtn.addEventListener("click", () => {
        const editor = createEl("textarea", "card-edit-textarea");
        editor.value = card.text;
        editor.maxLength = 320;
        editor.rows = 3;

        const saveEditBtn = createEl("button", "item-action-btn is-confirming", "Speichern");
        saveEditBtn.type = "button";
        saveEditBtn.addEventListener("click", () => {
          const updatedText = editor.value.trim();
          if (!updatedText) return;
          card.text = updatedText;
          card.updatedAt = new Date().toISOString();
          saveState();
          renderMainCard(false);
          renderManagerList();
        });

        const cancelEditBtn = createEl("button", "item-action-btn", "Abbrechen");
        cancelEditBtn.type = "button";
        cancelEditBtn.addEventListener("click", () => renderManagerList());

        textEl.replaceWith(editor);
        actions.replaceChildren(cancelEditBtn, saveEditBtn);
        editor.focus();
      });

      const deleteBtn = createEl("button", "item-action-btn", "Löschen");
      deleteBtn.type = "button";
      let confirmDeleteTimer = null;
      deleteBtn.addEventListener("click", () => {
        if (deleteBtn.classList.contains("is-confirming")) {
          window.clearTimeout(confirmDeleteTimer);
          deleteCard(card.id);
          return;
        }
        deleteBtn.classList.add("is-confirming");
        deleteBtn.textContent = "Wirklich löschen?";
        confirmDeleteTimer = window.setTimeout(() => {
          deleteBtn.classList.remove("is-confirming");
          deleteBtn.textContent = "Löschen";
        }, CONFIG.DELETE_CONFIRM_TIMEOUT_MS);
      });

      actions.append(showBtn, editBtn, deleteBtn);
      li.appendChild(actions);
      fragment.appendChild(li);
    });

    dom.cardsList.replaceChildren(fragment);
  }

  function deleteCard(cardId) {
    cancelPendingSwipe();
    hideUndoBar();
    state.cards = state.cards.filter((card) => card.id !== cardId);
    state.challengeQueue = state.challengeQueue.filter((id) => id !== cardId);
    state.reflectionBag = (state.reflectionBag || []).filter((id) => id !== cardId);
    delete state.completedChallenges[cardId];
    if (state.deferredChallenges) delete state.deferredChallenges[cardId];
    delete state.drafts[cardId];
    if (state.currentReflectionId === cardId) pickNextReflection(false);
    state.deleted[cardId] = new Date().toISOString();
    saveState();
    renderMainCard(false);
    renderManagerList();
  }

  function setActiveMode(mode, shouldRender) {
    if (isAnimatingSwipe) return;
    const modeChanged = activeMode !== mode;
    activeMode = mode;
    dom.filterButtons.forEach((btn) => {
      const isActive = btn.dataset.filter === mode;
      btn.classList.toggle("is-active", isActive);
      btn.setAttribute("aria-pressed", String(isActive));
    });
    if (shouldRender) {
      renderMainCard(false);
      if (modeChanged) playDeckSettleAnimation();
    }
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
    if (dom.syncDialog.hidden) {
      syncDialogPreviousFocus = document.activeElement;
    }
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
    if (syncDialogPreviousFocus && typeof syncDialogPreviousFocus.focus === "function") {
      try {
        syncDialogPreviousFocus.focus();
      } catch {
        // Ignore if element is no longer focusable
      }
    }
    syncDialogPreviousFocus = null;
  }

  function confirmSyncMerge() {
    if (!pendingSyncState) {
      closeSyncDialog();
      return;
    }
    cancelPendingSwipe();
    hideUndoBar();
    const result = mergeStates(state, pendingSyncState);
    state = result.state;
    saveState();
    closeSyncDialog();
    renderMainCard(false);
    if (!dom.managerPanel.hidden) renderManagerList();
    const feedback = formatMergeFeedback(result.stats);
    dom.backupFeedback.textContent = feedback;
    showAppNotice(feedback, { autoDismissMs: CONFIG.NOTICE_TIMEOUT_MS });
  }

  async function checkIncomingSyncHash() {
    const hash = window.location.hash || "";
    if (!hash.startsWith(CONFIG.SYNC_HASH_PREFIX)) return;

    const encoded = hash.slice(CONFIG.SYNC_HASH_PREFIX.length).trim();
    try {
      if (window.history && window.history.replaceState) {
        window.history.replaceState(null, "", window.location.pathname + window.location.search);
      } else {
        window.location.hash = "";
      }
    } catch {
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
        cancelPendingSwipe();
        hideUndoBar();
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
  // 10. GitHub Gist Auto-Sync & Storage Persistence
  // =========================================================================
  function loadGistConfig() {
    try {
      const raw = localStorage.getItem(CONFIG.GIST_CONFIG_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed.token !== "string" || !parsed.token.trim()) return null;
      return {
        token: parsed.token.trim(),
        gistId: typeof parsed.gistId === "string" && parsed.gistId.trim() ? parsed.gistId.trim() : null,
        remoteUpdatedAt: typeof parsed.remoteUpdatedAt === "string" ? parsed.remoteUpdatedAt : null,
        lastSyncedAt: typeof parsed.lastSyncedAt === "string" ? parsed.lastSyncedAt : null
      };
    } catch {
      return null;
    }
  }

  function saveGistConfig(cfg) {
    try {
      if (!cfg) {
        localStorage.removeItem(CONFIG.GIST_CONFIG_KEY);
      } else {
        localStorage.setItem(CONFIG.GIST_CONFIG_KEY, JSON.stringify(cfg));
      }
    } catch {
      // Ignore storage errors
    }
  }

  function formatSyncTime(iso) {
    const ms = toTimestamp(iso);
    if (!ms) return "";
    try {
      return new Intl.DateTimeFormat("de-DE", {
        day: "2-digit",
        month: "2-digit",
        hour: "2-digit",
        minute: "2-digit"
      }).format(new Date(ms));
    } catch {
      return "";
    }
  }

  function renderGistSyncUI(customMessage) {
    if (!dom.gistStatusText || !dom.gistConnectForm || !dom.gistConnectedActions) return;
    const cfg = loadGistConfig();

    if (dom.syncStatusDot) {
      dom.syncStatusDot.hidden = !cfg;
      dom.syncStatusDot.classList.toggle("is-syncing", Boolean(cfg && isGistSyncing));
      dom.syncStatusDot.classList.toggle("is-pending", Boolean(cfg && !isGistSyncing && gistPendingPush));
    }

    if (!cfg) {
      dom.gistConnectForm.hidden = false;
      dom.gistConnectedActions.hidden = true;
      dom.gistStatusText.classList.remove("is-connected");
      dom.gistStatusText.textContent =
        customMessage || "Nicht verbunden – dein Stand liegt aktuell nur im Browser.";
      return;
    }

    dom.gistConnectForm.hidden = true;
    dom.gistConnectedActions.hidden = false;
    dom.gistStatusText.classList.toggle("is-connected", !customMessage && !gistPendingPush);

    if (customMessage) {
      dom.gistStatusText.textContent = customMessage;
    } else if (gistPendingPush) {
      dom.gistStatusText.textContent =
        "Verbunden · Offline – Änderungen werden synchronisiert, sobald wieder Verbindung besteht.";
    } else if (cfg.lastSyncedAt) {
      dom.gistStatusText.textContent = `Verbunden · Zuletzt gesichert: ${formatSyncTime(cfg.lastSyncedAt)}`;
    } else {
      dom.gistStatusText.textContent = "Verbunden mit privatem GitHub Gist.";
    }
  }

  async function githubApiRequest(path, token, options) {
    const opts = options || {};
    const response = await fetch(`https://api.github.com${path}`, {
      method: opts.method || "GET",
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${token}`,
        "X-GitHub-Api-Version": "2022-11-28",
        ...(opts.body ? { "Content-Type": "application/json" } : {})
      },
      body: opts.body ? JSON.stringify(opts.body) : undefined,
      cache: "no-store"
    });

    if (!response.ok) {
      const err = new Error(`GitHub API ${response.status}`);
      err.status = response.status;
      throw err;
    }
    return response.json();
  }

  function isFreshLocalState(s) {
    const hasCustomCards = s.cards.some((c) => c.updatedAt !== CONFIG.DEFAULT_TIMESTAMP);
    return (
      !hasCustomCards &&
      Object.keys(s.completedChallenges).length === 0 &&
      s.history.length === 0 &&
      Object.keys(s.drafts).length === 0 &&
      Object.keys(s.deleted).length === 0
    );
  }

  async function readGistState(gistObj) {
    const file = gistObj && gistObj.files && gistObj.files[CONFIG.GIST_FILENAME];
    if (!file) return null;

    let rawContent = typeof file.content === "string" ? file.content : "";
    if (file.truncated && file.raw_url) {
      const rawResp = await fetch(file.raw_url, { cache: "no-store" });
      if (rawResp.ok) rawContent = await rawResp.text();
    }
    if (!rawContent.trim()) return null;
    return normalizeState(JSON.parse(rawContent));
  }

  async function findExistingImpulskartenGist(token) {
    const list = await githubApiRequest("/gists?per_page=100", token);
    if (!Array.isArray(list)) return null;
    const match = list.find(
      (g) => g && g.files && hasOwn(g.files, CONFIG.GIST_FILENAME)
    );
    return match ? match.id : null;
  }

  async function syncWithGist(options) {
    const opts = options || {};
    const cfg = loadGistConfig();
    if (!cfg) return;

    if (!navigator.onLine) {
      if (opts.pushLocal) gistPendingPush = true;
      renderGistSyncUI(
        opts.silent ? null : "Offline – Synchronisation wird nachgeholt, sobald Verbindung besteht."
      );
      return;
    }

    if (isGistSyncing) {
      gistSyncQueued = true;
      if (opts.pushLocal) gistPendingPush = true;
      return;
    }

    isGistSyncing = true;
    if (!opts.silent) {
      renderGistSyncUI("Synchronisiere mit GitHub …");
    }

    try {
      let gistId = cfg.gistId;
      let gistObj = null;

      if (!gistId) {
        gistId = await findExistingImpulskartenGist(cfg.token);
      }

      if (gistId) {
        try {
          gistObj = await githubApiRequest(`/gists/${encodeURIComponent(gistId)}`, cfg.token);
        } catch (fetchErr) {
          if (fetchErr && fetchErr.status === 404) {
            gistId = await findExistingImpulskartenGist(cfg.token);
            if (gistId) {
              gistObj = await githubApiRequest(`/gists/${encodeURIComponent(gistId)}`, cfg.token);
            }
          } else {
            throw fetchErr;
          }
        }
      }

      // Create new private Gist if none exists yet
      if (!gistObj) {
        const content = JSON.stringify(serializeState(state, true), null, 2);
        const created = await githubApiRequest("/gists", cfg.token, {
          method: "POST",
          body: {
            description: CONFIG.GIST_DESCRIPTION,
            public: false,
            files: {
              [CONFIG.GIST_FILENAME]: { content }
            }
          }
        });
        gistPendingPush = false;
        saveGistConfig({
          token: cfg.token,
          gistId: created.id,
          remoteUpdatedAt: created.updated_at || new Date().toISOString(),
          lastSyncedAt: new Date().toISOString()
        });
        renderGistSyncUI();
        if (opts.announceOnMain) {
          showAppNotice("Privater GitHub Gist angelegt und Stand gesichert.", {
            autoDismissMs: CONFIG.NOTICE_TIMEOUT_MS
          });
        }
        return;
      }

      const remoteUpdatedAt = gistObj.updated_at || null;
      const remoteChanged = !cfg.remoteUpdatedAt || remoteUpdatedAt !== cfg.remoteUpdatedAt;
      let needPush = Boolean(opts.pushLocal || gistPendingPush);
      let restoredFromCloud = false;

      if (remoteChanged) {
        const remoteState = await readGistState(gistObj);
        if (remoteState) {
          if (isFreshLocalState(state)) {
            const synced = syncDefaultCards(remoteState);
            state = remoteState;
            restoredFromCloud = true;
            if (synced) needPush = true;
          } else {
            const merged = mergeStates(state, remoteState);
            syncDefaultCards(merged.state);
            state = merged.state;
            if (
              merged.stats.addedCards > 0 ||
              merged.stats.removedCards > 0 ||
              merged.stats.updatedEntries > 0
            ) {
              restoredFromCloud = true;
            }
            needPush = true;
          }

          suppressNextGistSchedule = true;
          try {
            saveState();
          } finally {
            suppressNextGistSchedule = false;
          }
          cancelPendingSwipe();
          hideUndoBar();
          renderMainCard(false);
          if (!dom.progressPanel.hidden) renderProgressPanel();
          if (!dom.managerPanel.hidden) renderManagerList();
        }
      }

      let finalRemoteUpdatedAt = remoteUpdatedAt;
      if (needPush) {
        const content = JSON.stringify(serializeState(state, true), null, 2);
        const updated = await githubApiRequest(
          `/gists/${encodeURIComponent(gistObj.id)}`,
          cfg.token,
          {
            method: "PATCH",
            body: {
              description: CONFIG.GIST_DESCRIPTION,
              files: {
                [CONFIG.GIST_FILENAME]: { content }
              }
            }
          }
        );
        finalRemoteUpdatedAt = updated.updated_at || new Date().toISOString();
      }

      gistPendingPush = false;
      saveGistConfig({
        token: cfg.token,
        gistId: gistObj.id,
        remoteUpdatedAt: finalRemoteUpdatedAt,
        lastSyncedAt: new Date().toISOString()
      });
      renderGistSyncUI();

      if (opts.announceOnMain) {
        showAppNotice(
          restoredFromCloud
            ? "Stand aus deinem privaten GitHub Gist wiederhergestellt."
            : "Mit GitHub Gist synchronisiert.",
          { autoDismissMs: CONFIG.NOTICE_TIMEOUT_MS }
        );
      }
    } catch (err) {
      if (opts.pushLocal) gistPendingPush = true;
      const status = err && err.status;
      if (status === 401 || status === 403) {
        renderGistSyncUI("Token ungültig oder fehlende „gist“-Berechtigung. Bitte neu verbinden.");
        if (!opts.silent) {
          saveGistConfig(null);
          renderGistSyncUI("Token abgelehnt (401/403). Bitte prüfe den Scope „gist“.");
        }
      } else {
        renderGistSyncUI("Synchronisation fehlgeschlagen – wird automatisch erneut versucht.");
      }
    } finally {
      isGistSyncing = false;
      if (gistSyncQueued) {
        gistSyncQueued = false;
        syncWithGist({ pushLocal: gistPendingPush, silent: true });
      }
    }
  }

  function scheduleGistSync() {
    if (!loadGistConfig()) return;
    gistPendingPush = true;
    window.clearTimeout(timers.gistSync);
    timers.gistSync = window.setTimeout(() => {
      timers.gistSync = null;
      syncWithGist({ pushLocal: true, silent: true });
    }, CONFIG.GIST_SYNC_DEBOUNCE_MS);
  }

  async function handleGistConnect(event) {
    event.preventDefault();
    const token = dom.gistTokenInput ? dom.gistTokenInput.value.trim() : "";
    if (!token) return;

    if (dom.gistConnectBtn) dom.gistConnectBtn.disabled = true;
    saveGistConfig({
      token,
      gistId: null,
      remoteUpdatedAt: null,
      lastSyncedAt: null
    });
    if (dom.gistTokenInput) dom.gistTokenInput.value = "";

    await syncWithGist({ pushLocal: true, silent: false, announceOnMain: true });
    if (dom.gistConnectBtn) dom.gistConnectBtn.disabled = false;
  }

  function handleGistDisconnect() {
    window.clearTimeout(timers.gistSync);
    timers.gistSync = null;
    gistPendingPush = false;
    gistSyncQueued = false;
    saveGistConfig(null);
    renderGistSyncUI("GitHub Cloud-Sync getrennt. Deine lokalen Daten bleiben erhalten.");
  }

  function requestPersistentStorage() {
    if (navigator.storage && typeof navigator.storage.persist === "function") {
      navigator.storage.persist().catch(() => {});
    }
  }

  // =========================================================================
  // 11. Theme & Service Worker
  // =========================================================================
  const colorSchemeMedia = window.matchMedia
    ? window.matchMedia("(prefers-color-scheme: dark)")
    : null;

  const getSystemTheme = () => (colorSchemeMedia && colorSchemeMedia.matches ? "dark" : "light");

  function applyTheme(theme) {
    const isDark = theme === "dark";
    document.documentElement.setAttribute("data-theme", theme);
    if (dom.themeToggleLabel) {
      dom.themeToggleLabel.textContent = isDark ? "Hell" : "Dunkel";
    }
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
    let saved = null;
    try {
      saved = localStorage.getItem(CONFIG.THEME_KEY);
    } catch {
      saved = null;
    }
    applyTheme(saved === "dark" || saved === "light" ? saved : getSystemTheme());

    if (colorSchemeMedia) {
      const onSystemChange = (event) => {
        try {
          localStorage.removeItem(CONFIG.THEME_KEY);
        } catch {
          // Ignore storage errors
        }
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
    try {
      if (next === getSystemTheme()) {
        localStorage.removeItem(CONFIG.THEME_KEY);
      } else {
        localStorage.setItem(CONFIG.THEME_KEY, next);
      }
    } catch {
      // Ignore storage errors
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
        navigator.serviceWorker
          .register("./sw.js")
          .then((registration) => {
            const notifyUpdate = () => {
              showAppNotice("Neue Version verfügbar", {
                actionLabel: "Neu laden",
                onAction: () => window.location.reload(),
                autoDismissMs: 0
              });
            };

            if (registration.waiting && navigator.serviceWorker.controller) {
              notifyUpdate();
            }

            registration.addEventListener("updatefound", () => {
              const newWorker = registration.installing;
              if (!newWorker) return;
              newWorker.addEventListener("statechange", () => {
                if (newWorker.state === "installed" && navigator.serviceWorker.controller) {
                  notifyUpdate();
                }
              });
            });
          })
          .catch(() => {});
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
      setNoteExpanded(!isCardFlipped, true);
    });

    if (dom.flipBackBtn) {
      dom.flipBackBtn.addEventListener("click", () => {
        setNoteExpanded(false, true);
      });
    }

    if (dom.lowEnergyIndicator) {
      dom.lowEnergyIndicator.addEventListener("click", () => {
        prefs.lowEnergyMode = false;
        savePrefs();
        if (dom.prefLowEnergy) dom.prefLowEnergy.checked = false;
        renderMainCard(false);
      });
    }

    if (dom.prefLowEnergy) {
      dom.prefLowEnergy.checked = prefs.lowEnergyMode;
      dom.prefLowEnergy.addEventListener("change", () => {
        prefs.lowEnergyMode = dom.prefLowEnergy.checked;
        savePrefs();
        renderMainCard(false);
      });
    }

    if (dom.prefSound) {
      dom.prefSound.checked = prefs.soundEnabled;
      dom.prefSound.addEventListener("change", () => {
        prefs.soundEnabled = dom.prefSound.checked;
        savePrefs();
        if (prefs.soundEnabled) playCardFlip();
      });
    }

    if (dom.closeStampDetailBtn) {
      dom.closeStampDetailBtn.addEventListener("click", () => {
        if (dom.stampDetail) dom.stampDetail.hidden = true;
        if (dom.stampGrid) {
          dom.stampGrid.querySelectorAll(".is-active-detail").forEach((el) => {
            el.classList.remove("is-active-detail");
          });
        }
      });
    }

    dom.cardNoteInput.addEventListener("input", () => {
      const card = getActiveCard();
      if (!card) return;
      updateDraft(card.id, { note: dom.cardNoteInput.value }, { debounce: true });
      updateNoteDot();
    });

    dom.cardNoteInput.addEventListener("blur", () => {
      flushPendingSave(true);
    });

    window.addEventListener("pagehide", () => {
      flushPendingSave(false);
    });

    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") {
        flushPendingSave(false);
      }
    });

    if (dom.appNoticeAction) {
      dom.appNoticeAction.addEventListener("click", () => {
        if (typeof appNoticeActionHandler === "function") {
          appNoticeActionHandler();
        }
      });
    }

    if (dom.swipeCueLeftBtn) {
      dom.swipeCueLeftBtn.addEventListener("click", () => animateCardAction("left"));
    }
    if (dom.swipeCueRightBtn) {
      dom.swipeCueRightBtn.addEventListener("click", () => animateCardAction("right"));
    }

    dom.restartChallengesBtn.addEventListener("click", restartChallengeRound);
    dom.undoBtn.addEventListener("click", performUndo);

    dom.openProgressBtn.addEventListener("click", openProgress);
    dom.closeProgressBtn.addEventListener("click", closeProgress);
    dom.progressBackdrop.addEventListener("click", closeProgress);
    dom.historyFilter.addEventListener("change", renderProgressPanel);
    dom.resetProgressBtn.addEventListener("click", () => {
      dom.resetProgressBtn.hidden = true;
      dom.resetConfirmBox.hidden = false;
      dom.cancelResetBtn.focus();
    });
    dom.cancelResetBtn.addEventListener("click", () => {
      dom.resetConfirmBox.hidden = true;
      dom.resetProgressBtn.hidden = false;
      dom.resetProgressBtn.focus();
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
        else if (isCardFlipped) setNoteExpanded(false, true);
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

      hideUndoBar();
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
    if (dom.managerSearch) {
      dom.managerSearch.addEventListener("input", renderManagerList);
    }
    if (dom.gistConnectForm) {
      dom.gistConnectForm.addEventListener("submit", handleGistConnect);
    }
    if (dom.gistSyncNowBtn) {
      dom.gistSyncNowBtn.addEventListener("click", () => {
        syncWithGist({ pushLocal: true, silent: false, announceOnMain: true });
      });
    }
    if (dom.gistDisconnectBtn) {
      dom.gistDisconnectBtn.addEventListener("click", handleGistDisconnect);
    }
    window.addEventListener("online", () => {
      if (loadGistConfig()) {
        syncWithGist({ pushLocal: gistPendingPush, silent: true });
      }
    });
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible" && loadGistConfig()) {
        syncWithGist({ pushLocal: gistPendingPush, silent: true });
      }
    });
    dom.shareSyncBtn.addEventListener("click", shareCurrentState);
    dom.exportBtn.addEventListener("click", exportStateAsJson);
    dom.importBtn.addEventListener("click", () => dom.importFileInput.click());
    dom.importFileInput.addEventListener("change", handleImportFile);
    window.addEventListener("hashchange", checkIncomingSyncHash);

    window.addEventListener("storage", (event) => {
      if (event.key === CONFIG.STORAGE_KEY && typeof event.newValue === "string") {
        try {
          const incoming = normalizeState(JSON.parse(event.newValue));
          syncDefaultCards(incoming);
          cancelPendingSwipe();
          hideUndoBar();
          state = incoming;
          renderMainCard(false);
          if (!dom.progressPanel.hidden) renderProgressPanel();
          if (!dom.managerPanel.hidden) renderManagerList();
        } catch {
          // Ignore malformed external storage payloads
        }
      } else if (event.key === CONFIG.THEME_KEY) {
        const savedTheme = event.newValue;
        applyTheme(
          savedTheme === "dark" || savedTheme === "light" ? savedTheme : getSystemTheme()
        );
      }
    });
  }

  initTheme();
  promoteDueDeferredChallenges(false);
  bindEvents();
  initSwipeGestures();
  renderMainCard(false);
  playIntroAnimationOnce();
  renderGistSyncUI();
  requestPersistentStorage();
  registerServiceWorker();
  checkIncomingSyncHash();
  if (loadGistConfig()) {
    syncWithGist({ pushLocal: false, silent: true });
  }
})();
