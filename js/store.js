(function () {
  "use strict";

  const ns = (window.Impulskarten = window.Impulskarten || {});
  const CONFIG = ns.CONFIG;
  const CATEGORY_LABELS = ns.CATEGORY_LABELS;
  const { toTimestamp, normalizeDifficulty, cloneDeep, shuffleArray, getLocalDateKey } = ns.utils;

  function normalizePhase(value) {
    const n = Number(value);
    return Number.isInteger(n) && n >= 1 && n <= 4 ? n : null;
  }

  function createEmptyDailyRhythm(dateKey) {
    return {
      dateKey: dateKey || getLocalDateKey(new Date()),
      skipsUsed: 0,
      challengeDone: false,
      reflectionDone: false,
      overrideActive: false
    };
  }

  function normalizeDailyRhythm(raw) {
    const todayKey = getLocalDateKey(new Date());
    if (
      !raw ||
      typeof raw !== "object" ||
      typeof raw.dateKey !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(raw.dateKey) ||
      raw.dateKey !== todayKey
    ) {
      return createEmptyDailyRhythm(todayKey);
    }
    return {
      dateKey: raw.dateKey,
      skipsUsed:
        typeof raw.skipsUsed === "number" && Number.isFinite(raw.skipsUsed)
          ? Math.max(0, Math.round(raw.skipsUsed))
          : 0,
      challengeDone: Boolean(raw.challengeDone),
      reflectionDone: Boolean(raw.reflectionDone),
      overrideActive: Boolean(raw.overrideActive)
    };
  }

  function sanitizeDeferredChallenges(deferredObj, validOpenChallengeSet, completedChallenges) {
    const sanitized = {};
    if (!deferredObj || typeof deferredObj !== "object") return sanitized;
    const completed = completedChallenges || {};
    Object.keys(deferredObj).forEach((cardId) => {
      if (!validOpenChallengeSet.has(cardId) || completed[cardId]) return;
      const item = deferredObj[cardId];
      if (!item || typeof item !== "object") return;
      const dueAt = typeof item.dueAt === "string" ? item.dueAt : new Date().toISOString();
      const deferredAt =
        typeof item.deferredAt === "string" ? item.deferredAt : new Date().toISOString();
      const cardsRemaining =
        typeof item.cardsRemaining === "number" && Number.isFinite(item.cardsRemaining)
          ? Math.max(0, Math.round(item.cardsRemaining))
          : CONFIG.DEFER_MIN_CARDS;
      sanitized[cardId] = { deferredAt, dueAt, cardsRemaining };
    });
    return sanitized;
  }

  // =========================================================================
  // Preferences Persistence
  // =========================================================================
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

  // =========================================================================
  // State Normalization, Merging & Persistence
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
        const phase = normalizePhase(item.phase);
        if (phase) normalizedCard.phase = phase;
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
    const hasPhases = openCards.some((card) => normalizePhase(card.phase) !== null);

    if (!hasPhases) {
      const easyCards = shuffleArray(openCards.filter((card) => card.level === "leicht"));
      const otherCards = openCards.filter((card) => card.level !== "leicht");
      const starter = easyCards.slice(0, 4);
      const remaining = shuffleArray(easyCards.slice(4).concat(otherCards));
      return starter.concat(remaining).map((card) => card.id);
    }

    const buckets = { 1: [], 2: [], 3: [], 4: [] };
    const unphased = [];
    openCards.forEach((card) => {
      const p = normalizePhase(card.phase);
      if (p) buckets[p].push(card);
      else unphased.push(card);
    });

    const orderedPhases = [1, 2, 3, 4].map((p) => {
      const list = buckets[p];
      if (p === 1 && list.length > 0) {
        const easy = shuffleArray(list.filter((c) => c.level === "leicht"));
        const rest = list.filter((c) => c.level !== "leicht");
        return easy.slice(0, 4).concat(shuffleArray(easy.slice(4).concat(rest)));
      }
      return shuffleArray(list);
    });

    if (unphased.length > 0) {
      const firstNonEmpty = orderedPhases.find((arr) => arr.length > 0);
      if (firstNonEmpty) {
        const insertPos = Math.min(4, firstNonEmpty.length);
        firstNonEmpty.splice(insertPos, 0, ...shuffleArray(unphased));
      } else {
        orderedPhases[0] = shuffleArray(unphased);
      }
    }

    // Smooth exposure-ladder transitions: weave up to 3 cards from next phase into end of current phase
    for (let i = 0; i < orderedPhases.length - 1; i += 1) {
      const curr = orderedPhases[i];
      const next = orderedPhases[i + 1];
      if (curr.length >= 8 && next.length >= 6) {
        const blendCount = Math.min(3, Math.floor(next.length / 5));
        const borrowed = next.splice(0, blendCount);
        borrowed.forEach((card) => {
          const tailStart = Math.max(4, curr.length - 6);
          const pos = tailStart + Math.floor(Math.random() * (curr.length - tailStart + 1));
          curr.splice(pos, 0, card);
        });
      }
    }

    return orderedPhases.flat().map((card) => card.id);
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

    const queueSet = new Set(challengeQueue);
    const validOpenChallengeSet = new Set(
      challengeCards.map((c) => c.id).filter((id) => challengeSet.has(id) && queueSet.has(id))
    );
    const deferredChallenges = sanitizeDeferredChallenges(
      raw.deferredChallenges,
      validOpenChallengeSet,
      completedChallenges
    );

    const todayKey = getLocalDateKey(new Date());
    const hasMatchingTodayRhythm = Boolean(
      raw.dailyRhythm &&
        typeof raw.dailyRhythm === "object" &&
        raw.dailyRhythm.dateKey === todayKey
    );
    const dailyRhythm = normalizeDailyRhythm(raw.dailyRhythm);

    return {
      version: 3,
      cards,
      challengeQueue,
      completedChallenges,
      deferredChallenges,
      dailyRhythm,
      rhythmStep:
        hasMatchingTodayRhythm && raw.rhythmStep === "reflection" ? "reflection" : "challenge",
      currentReflectionId,
      reflectionBag,
      drafts,
      history,
      deleted
    };
  }

  function createDefaultState() {
    const baseCards =
      typeof DEFAULT_CARDS !== "undefined" && Array.isArray(DEFAULT_CARDS)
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
              const phase = normalizePhase(card.phase);
              if (phase) mapped.phase = phase;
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
      dailyRhythm: createEmptyDailyRhythm(),
      rhythmStep: "challenge",
      currentReflectionId: null,
      reflectionBag: [],
      drafts: {},
      history: [],
      deleted: {}
    });
  }

  function syncDefaultCards(currentState) {
    if (typeof DEFAULT_CARDS === "undefined" || !Array.isArray(DEFAULT_CARDS)) return false;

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
      const defPhase = category === "challenge" ? normalizePhase(defCard.phase) : null;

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
        if (defPhase) added.phase = defPhase;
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
        if (category === "challenge" && defPhase && existing.phase !== defPhase) {
          existing.phase = defPhase;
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
        const cardLookup = new Map(currentState.cards.map((c) => [c.id, c]));
        const byPhase = { 1: [], 2: [], 3: [], 4: [], other: [] };
        newChallengeIds.forEach((id) => {
          const c = cardLookup.get(id);
          const p = c ? normalizePhase(c.phase) : null;
          if (p) byPhase[p].push(id);
          else byPhase.other.push(id);
        });
        [1, 2, 3, 4, "other"].forEach((key) => {
          if (byPhase[key].length > 0) {
            currentState.challengeQueue.push(...shuffleArray(byPhase[key]));
          }
        });
      }
    }

    if (newReflectionIds.length > 0 && !currentState.currentReflectionId) {
      const freshBag = shuffleArray(newReflectionIds);
      currentState.currentReflectionId = freshBag.shift() || null;
      currentState.reflectionBag = freshBag;
    }

    const queueSet = new Set(
      Array.isArray(currentState.challengeQueue) ? currentState.challengeQueue : []
    );
    const completed = currentState.completedChallenges || {};
    const deleted = currentState.deleted || {};
    const validOpenChallengeSet = new Set();
    currentState.cards.forEach((card) => {
      if (
        card.category === "challenge" &&
        queueSet.has(card.id) &&
        !completed[card.id] &&
        !deleted[card.id]
      ) {
        validOpenChallengeSet.add(card.id);
      }
    });
    const rawDeferred =
      currentState.deferredChallenges && typeof currentState.deferredChallenges === "object"
        ? currentState.deferredChallenges
        : null;
    const sanitizedDeferred = sanitizeDeferredChallenges(
      rawDeferred,
      validOpenChallengeSet,
      completed
    );
    if (rawDeferred && Object.keys(rawDeferred).length !== Object.keys(sanitizedDeferred).length) {
      changed = true;
    }
    currentState.deferredChallenges = sanitizedDeferred;

    return changed;
  }

  function serializeState(stateObj, includeExportTimestamp) {
    const target = stateObj || state;
    const payload = {
      version: 3,
      cards: target.cards,
      challengeQueue: target.challengeQueue,
      completedChallenges: target.completedChallenges,
      deferredChallenges: target.deferredChallenges || {},
      dailyRhythm: target.dailyRhythm || createEmptyDailyRhythm(),
      rhythmStep: target.rhythmStep,
      currentReflectionId: target.currentReflectionId,
      reflectionBag: target.reflectionBag,
      drafts: target.drafts,
      history: target.history,
      deleted: target.deleted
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

    const survivingChallengeIds = new Set(
      mergedCards.filter((c) => c.category === "challenge").map((c) => c.id)
    );
    const mergedDeferred = {};
    const mergeDeferredFrom = (sourceDeferred) => {
      if (!sourceDeferred || typeof sourceDeferred !== "object") return;
      Object.entries(sourceDeferred).forEach(([cardId, entry]) => {
        if (!survivingChallengeIds.has(cardId) || mergedCompleted[cardId]) return;
        if (!entry || typeof entry !== "object") return;
        const existing = mergedDeferred[cardId];
        if (!existing || toTimestamp(entry.deferredAt) > toTimestamp(existing.deferredAt)) {
          mergedDeferred[cardId] = entry;
        }
      });
    };
    mergeDeferredFrom(localState.deferredChallenges);
    mergeDeferredFrom(incomingState.deferredChallenges);

    const locDaily = normalizeDailyRhythm(localState.dailyRhythm);
    const incDaily = normalizeDailyRhythm(incomingState.dailyRhythm);
    const mergedDaily =
      locDaily.dateKey === incDaily.dateKey
        ? {
            dateKey: locDaily.dateKey,
            skipsUsed: Math.max(locDaily.skipsUsed, incDaily.skipsUsed),
            challengeDone: locDaily.challengeDone || incDaily.challengeDone,
            reflectionDone: locDaily.reflectionDone || incDaily.reflectionDone,
            overrideActive: locDaily.overrideActive || incDaily.overrideActive
          }
        : locDaily.dateKey > incDaily.dateKey
          ? locDaily
          : incDaily;

    const mergedRhythmStep =
      localState.dailyRhythm && localState.dailyRhythm.dateKey === mergedDaily.dateKey
        ? localState.rhythmStep
        : incomingState.dailyRhythm && incomingState.dailyRhythm.dateKey === mergedDaily.dateKey
          ? incomingState.rhythmStep
          : "challenge";

    const merged = normalizeState({
      version: 3,
      cards: mergedCards,
      challengeQueue: localState.challengeQueue,
      completedChallenges: mergedCompleted,
      deferredChallenges: mergedDeferred,
      dailyRhythm: mergedDaily,
      rhythmStep: mergedRhythmStep,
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

  function isFreshLocalState(s) {
    const target = s || state;
    const hasCustomCards = target.cards.some((c) => c.updatedAt !== CONFIG.DEFAULT_TIMESTAMP);
    return (
      !hasCustomCards &&
      Object.keys(target.completedChallenges).length === 0 &&
      target.history.length === 0 &&
      Object.keys(target.drafts).length === 0 &&
      Object.keys(target.deleted).length === 0
    );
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
  // Runtime Store State
  // =========================================================================
  let prefs = loadPrefs();
  let state = loadState();
  let activeMode = "rhythm";
  let nextReflectionId = null;
  let hasPendingNoteSave = false;
  let lastUndoSnapshot = null;
  let noteSaveTimer = null;
  let noteFeedbackTimer = null;

  function getState() {
    return state;
  }

  function setState(nextState) {
    state = nextState;
    nextReflectionId = null;
    return state;
  }

  function getPrefs() {
    return prefs;
  }

  function setPref(key, value) {
    prefs[key] = Boolean(value);
    savePrefs();
    return prefs;
  }

  function getActiveMode() {
    return activeMode;
  }

  function setActiveMode(mode) {
    const modeChanged = activeMode !== mode;
    activeMode = mode;
    return modeChanged;
  }

  function saveState(opts) {
    try {
      localStorage.setItem(CONFIG.STORAGE_KEY, JSON.stringify(state));
      if (
        !(opts && opts.skipGist) &&
        ns.sync &&
        typeof ns.sync.scheduleGistSync === "function"
      ) {
        ns.sync.scheduleGistSync();
      }
      return true;
    } catch {
      if (ns.ui && typeof ns.ui.showStorageWarning === "function") {
        ns.ui.showStorageWarning();
      }
      return false;
    }
  }

  function flushPendingSave(showNoteFeedback) {
    if (!hasPendingNoteSave) return true;
    window.clearTimeout(noteSaveTimer);
    noteSaveTimer = null;
    hasPendingNoteSave = false;
    const saved = saveState();
    const noteFeedbackEl =
      (ns.ui && ns.ui.dom && ns.ui.dom.noteFeedback) ||
      document.getElementById("note-feedback");
    if (showNoteFeedback && noteFeedbackEl) {
      noteFeedbackEl.textContent = saved ? "Gespeichert" : "Nicht lokal gespeichert";
      window.clearTimeout(noteFeedbackTimer);
      noteFeedbackTimer = window.setTimeout(() => {
        noteFeedbackEl.textContent = "";
      }, 1300);
    }
    return saved;
  }

  // =========================================================================
  // Card Selection & Deck Operations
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

  function ensureTodayRhythm() {
    const todayKey = getLocalDateKey(new Date());
    const daily = state.dailyRhythm;
    if (
      !daily ||
      typeof daily !== "object" ||
      typeof daily.dateKey !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(daily.dateKey) ||
      daily.dateKey !== todayKey
    ) {
      state.dailyRhythm = createEmptyDailyRhythm(todayKey);
      state.rhythmStep = "challenge";
      return true;
    }
    daily.skipsUsed =
      typeof daily.skipsUsed === "number" && Number.isFinite(daily.skipsUsed)
        ? Math.max(0, Math.round(daily.skipsUsed))
        : 0;
    daily.challengeDone = Boolean(daily.challengeDone);
    daily.reflectionDone = Boolean(daily.reflectionDone);
    daily.overrideActive = Boolean(daily.overrideActive);
    if (state.rhythmStep !== "challenge" && state.rhythmStep !== "reflection") {
      state.rhythmStep = "challenge";
    }
    return false;
  }

  function getDailyRhythm() {
    ensureTodayRhythm();
    return state.dailyRhythm;
  }

  function isDailyRhythmComplete() {
    if (activeMode !== "rhythm") return false;
    const daily = getDailyRhythm();
    return Boolean(daily.challengeDone && daily.reflectionDone && !daily.overrideActive);
  }

  function canSkipCurrentCard() {
    if (activeMode !== "rhythm") return true;
    const daily = getDailyRhythm();
    if (daily.overrideActive) return true;
    if (isDailyRhythmComplete()) return false;
    const category = getActiveCategoryToShow();
    if (category === "reflection") return false;
    return daily.skipsUsed < CONFIG.MAX_DAILY_RHYTHM_SKIPS;
  }

  function enableDailyOverride() {
    const daily = getDailyRhythm();
    daily.overrideActive = true;
    daily.skipsUsed = 0;
    state.rhythmStep = "challenge";
    saveState();
  }

  function getActiveCard() {
    if (isDailyRhythmComplete()) return null;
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

  function formatChallengeStepHint(remaining, card) {
    const total = getCardsByCategory("challenge").length;
    const phase = card ? normalizePhase(card.phase) : null;
    const phasePrefix = phase ? `PHASE ${phase} · ` : "";
    if (total > 0) {
      const currentNum = Math.min(total, Math.max(1, total - remaining + 1));
      const pad = (n) => String(n).padStart(2, "0");
      return `${phasePrefix}№ ${pad(currentNum)} / ${pad(total)}`;
    }
    return `${phasePrefix}${remaining} offen`;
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

  function getNextCardPreview(direction) {
    if (isDailyRhythmComplete()) return null;
    if (direction === "left" && !canSkipCurrentCard()) return null;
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
              stepHint: formatChallengeStepHint(effQueue.length - 1, nextChallenge)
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
        stepHint: formatChallengeStepHint(getEffectiveChallengeQueue().length, nextChallenge)
      };
    }

    // Current card is reflection
    if (direction === "right" && activeMode === "rhythm") {
      const daily = getDailyRhythm();
      if (!daily.overrideActive && daily.challengeDone) {
        return {
          type: "daily-done",
          categoryLabel: "Tages-Rhythmus · Erledigt",
          stepHint: "Für heute Ruhe",
          text: "Du hast deine Challenge und Abend-Reflexion für heute abgeschlossen. Morgen wartet dein nächster Impuls."
        };
      }
      const effQueue = getEffectiveChallengeQueue();
      if (effQueue.length > 0) {
        const nextChallenge = getCardById(effQueue[0]);
        if (nextChallenge) {
          return {
            type: "card",
            card: nextChallenge,
            categoryLabel: CATEGORY_LABELS.challenge,
            stepHint: formatChallengeStepHint(effQueue.length, nextChallenge)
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

  function updateDraft(cardId, patch, opts) {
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

    if (opts && opts.debounce) {
      hasPendingNoteSave = true;
      window.clearTimeout(noteSaveTimer);
      noteSaveTimer = window.setTimeout(() => {
        flushPendingSave(true);
      }, CONFIG.NOTE_SAVE_DEBOUNCE_MS);
      return true;
    }

    window.clearTimeout(noteSaveTimer);
    noteSaveTimer = null;
    hasPendingNoteSave = false;
    return saveState();
  }

  function completeCurrentCard() {
    flushPendingSave(false);
    const daily = getDailyRhythm();
    const card = getActiveCard();
    if (!card) return null;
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
      if (activeMode === "rhythm") {
        daily.challengeDone = true;
        if (getCardsByCategory("reflection").length > 0) {
          state.rhythmStep = "reflection";
        } else {
          daily.reflectionDone = true;
        }
      }
    } else {
      delete state.drafts[card.id];
      pickNextReflection(true);
      if (activeMode === "rhythm") {
        daily.reflectionDone = true;
        state.rhythmStep = "challenge";
      }
    }

    saveState();
    return card;
  }

  function skipCurrentCard() {
    flushPendingSave(false);
    if (!canSkipCurrentCard()) return null;
    const daily = getDailyRhythm();
    const card = getActiveCard();
    if (!card) return null;

    if (card.category === "challenge") {
      if (activeMode === "rhythm" && !daily.overrideActive) {
        daily.skipsUsed += 1;
      }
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
    return card;
  }

  function addCard(text, category) {
    const cleanText = String(text || "").trim();
    if (!cleanText) return null;

    const normalizedCat = category === "reflection" ? "reflection" : "challenge";
    const newCard = {
      id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      category: normalizedCat,
      text: cleanText,
      updatedAt: new Date().toISOString()
    };

    state.cards.unshift(newCard);
    delete state.deleted[newCard.id];
    if (normalizedCat === "challenge") {
      state.challengeQueue.unshift(newCard.id);
    } else if (!state.currentReflectionId) {
      state.currentReflectionId = newCard.id;
    }
    saveState();
    return newCard;
  }

  function updateCardText(cardId, newText) {
    const cleanText = String(newText || "").trim();
    const card = getCardById(cardId);
    if (!card || !cleanText) return false;

    card.text = cleanText;
    card.updatedAt = new Date().toISOString();
    saveState();
    return true;
  }

  function deleteCard(cardId) {
    state.cards = state.cards.filter((card) => card.id !== cardId);
    state.challengeQueue = state.challengeQueue.filter((id) => id !== cardId);
    state.reflectionBag = (state.reflectionBag || []).filter((id) => id !== cardId);
    delete state.completedChallenges[cardId];
    if (state.deferredChallenges) delete state.deferredChallenges[cardId];
    delete state.drafts[cardId];
    if (state.currentReflectionId === cardId) pickNextReflection(false);
    state.deleted[cardId] = new Date().toISOString();
    saveState();
    return true;
  }

  function showCardNow(card) {
    const target = typeof card === "string" ? getCardById(card) : card;
    if (!target) return null;

    if (target.category === "challenge") {
      delete state.completedChallenges[target.id];
      if (state.deferredChallenges) delete state.deferredChallenges[target.id];
      state.challengeQueue = [
        target.id,
        ...state.challengeQueue.filter((id) => id !== target.id)
      ];
      if (activeMode === "reflection" || (activeMode === "rhythm" && isDailyRhythmComplete())) {
        activeMode = "challenge";
      } else if (activeMode === "rhythm") {
        state.rhythmStep = "challenge";
      }
    } else {
      state.currentReflectionId = target.id;
      if (activeMode === "challenge" || (activeMode === "rhythm" && isDailyRhythmComplete())) {
        activeMode = "reflection";
      } else if (activeMode === "rhythm") {
        state.rhythmStep = "reflection";
      }
    }
    saveState();
    return activeMode;
  }

  function resetAllProgress() {
    state.completedChallenges = {};
    state.deferredChallenges = {};
    state.history = [];
    state.drafts = {};
    state.challengeQueue = buildFreshChallengeQueue(
      getCardsByCategory("challenge"),
      state.completedChallenges
    );
    state.rhythmStep = "challenge";
    state.dailyRhythm = createEmptyDailyRhythm();
    state.reflectionBag = [];
    pickNextReflection(false);
    saveState();
  }

  function restartChallengeRound() {
    state.completedChallenges = {};
    state.deferredChallenges = {};
    state.dailyRhythm = createEmptyDailyRhythm();
    state.challengeQueue = buildFreshChallengeQueue(
      getCardsByCategory("challenge"),
      state.completedChallenges
    );
    state.rhythmStep = "challenge";
    saveState();
  }

  function setUndoSnapshot(snapshot) {
    lastUndoSnapshot = snapshot;
  }

  function getUndoSnapshot() {
    return lastUndoSnapshot;
  }

  function clearUndoSnapshot() {
    lastUndoSnapshot = null;
  }

  function restoreUndoSnapshot() {
    if (!lastUndoSnapshot) return null;
    const restored = {
      state: cloneDeep(lastUndoSnapshot.state),
      activeMode: lastUndoSnapshot.activeMode
    };
    state = restored.state;
    activeMode = restored.activeMode;
    lastUndoSnapshot = null;
    nextReflectionId = null;
    saveState();
    return restored;
  }

  function reloadFromStorageString(rawJson) {
    try {
      const incoming = normalizeState(JSON.parse(rawJson));
      syncDefaultCards(incoming);
      state = incoming;
      nextReflectionId = null;
      return true;
    } catch {
      return false;
    }
  }

  ns.store = {
    getState,
    setState,
    getPrefs,
    setPref,
    getActiveMode,
    setActiveMode,
    normalizeState,
    syncDefaultCards,
    serializeState,
    mergeStates,
    isFreshLocalState,
    saveState,
    flushPendingSave,
    getCardById,
    getCardsByCategory,
    getEffectiveChallengeQueue,
    getActiveCategoryToShow,
    getActiveCard,
    ensureTodayRhythm,
    getDailyRhythm,
    isDailyRhythmComplete,
    canSkipCurrentCard,
    enableDailyOverride,
    getNextCardPreview,
    getNextChallengeAfterSkip,
    formatChallengeStepHint,
    formatReflectionStepHint,
    promoteDueDeferredChallenges,
    updateDraft,
    completeCurrentCard,
    skipCurrentCard,
    addCard,
    updateCardText,
    deleteCard,
    showCardNow,
    resetAllProgress,
    restartChallengeRound,
    setUndoSnapshot,
    getUndoSnapshot,
    clearUndoSnapshot,
    restoreUndoSnapshot,
    reloadFromStorageString
  };
})();
