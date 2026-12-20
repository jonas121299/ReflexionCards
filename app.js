(function () {
  "use strict";

  const STORAGE_KEY = "impulskarten_state_v1";
  const THEME_KEY = "impulskarten_theme";
  const SYNC_HASH_PREFIX = "#sync=";
  const MAX_SYNC_URL_LENGTH = 8000;

  const THEME_COLORS = {
    light: "#f5f3ee",
    dark: "#191816"
  };

  const CATEGORY_LABELS = {
    challenge: "Alltags-Challenge",
    reflection: "Abend-Reflexion"
  };

  const STATUS_LABELS = {
    leicht: "Leicht",
    ungewohnt: "Ungewohnt",
    spaeter: "Später"
  };

  let state = loadState();
  let activeFilter = "all";
  let currentCardId = null;
  let noteFeedbackTimer = null;
  let pendingSyncState = null;

  // DOM elements
  const themeColorMeta = document.getElementById("theme-color-meta");
  const filterButtons = document.querySelectorAll(".filter-btn");
  const themeToggleBtn = document.getElementById("theme-toggle-btn");
  const openManagerBtn = document.getElementById("open-manager-btn");
  const closeManagerBtn = document.getElementById("close-manager-btn");
  const managerBackdrop = document.getElementById("manager-backdrop");
  const managerPanel = document.getElementById("manager-panel");

  const cardDisplay = document.getElementById("card-display");
  const cardCategoryEl = document.getElementById("card-category");
  const cardTextEl = document.getElementById("card-text");
  const interactionArea = document.getElementById("interaction-area");
  const statusButtons = document.querySelectorAll(".status-btn");
  const cardNoteInput = document.getElementById("card-note");
  const noteFeedbackEl = document.getElementById("note-feedback");
  const nextCardBtn = document.getElementById("next-card-btn");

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

    return {
      version: 2,
      cards: baseCards,
      entries: {},
      deleted: {}
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return createDefaultState();
      }
      const parsed = JSON.parse(raw);
      return normalizeState(parsed);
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

    const entries = {};
    if (raw.entries && typeof raw.entries === "object") {
      Object.keys(raw.entries).forEach(function (cardId) {
        if (!seenIds.has(cardId)) {
          return;
        }
        const entry = raw.entries[cardId];
        if (!entry || typeof entry !== "object") {
          return;
        }
        const validStatus =
          entry.status && Object.prototype.hasOwnProperty.call(STATUS_LABELS, entry.status)
            ? entry.status
            : null;
        const note = typeof entry.note === "string" ? entry.note : "";
        if (validStatus || note.trim()) {
          entries[cardId] = {
            status: validStatus,
            note: note,
            updatedAt:
              typeof entry.updatedAt === "string"
                ? entry.updatedAt
                : new Date().toISOString()
          };
        }
      });
    }

    const deleted = {};
    if (raw.deleted && typeof raw.deleted === "object") {
      Object.keys(raw.deleted).forEach(function (cardId) {
        if (typeof raw.deleted[cardId] === "string") {
          deleted[cardId] = raw.deleted[cardId];
        }
      });
    }

    return {
      version: 2,
      cards: cards,
      entries: entries,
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

    const mergedEntries = {};
    let updatedEntries = 0;

    survivingIds.forEach(function (cardId) {
      const localEntry = localState.entries[cardId];
      const incomingEntry = incomingState.entries[cardId];

      if (localEntry && incomingEntry) {
        if (toTimestamp(incomingEntry.updatedAt) > toTimestamp(localEntry.updatedAt)) {
          mergedEntries[cardId] = incomingEntry;
          updatedEntries += 1;
        } else {
          mergedEntries[cardId] = localEntry;
        }
      } else if (incomingEntry) {
        mergedEntries[cardId] = incomingEntry;
        updatedEntries += 1;
      } else if (localEntry) {
        mergedEntries[cardId] = localEntry;
      }
    });

    return {
      state: {
        version: 2,
        cards: mergedCards,
        entries: mergedEntries,
        deleted: mergedDeleted
      },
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
      // Ignore storage quota errors silently in local mode
    }
  }

  function getFilteredCards(filter) {
    if (filter === "all") {
      return state.cards;
    }
    return state.cards.filter(function (card) {
      return card.category === filter;
    });
  }

  function getCurrentCard() {
    if (!currentCardId) {
      return null;
    }
    return (
      state.cards.find(function (card) {
        return card.id === currentCardId;
      }) || null
    );
  }

  function pickNextCard(excludeCurrent) {
    const pool = getFilteredCards(activeFilter);
    if (pool.length === 0) {
      currentCardId = null;
      renderCard(false);
      return;
    }

    let candidates = pool;
    if (excludeCurrent && currentCardId && pool.length > 1) {
      candidates = pool.filter(function (card) {
        return card.id !== currentCardId;
      });
    }

    const randomIndex = Math.floor(Math.random() * candidates.length);
    currentCardId = candidates[randomIndex].id;
    renderCard(true);
  }

  function renderCard(animate) {
    const card = getCurrentCard();
    const filtered = getFilteredCards(activeFilter);

    const updateContent = function () {
      if (!card) {
        cardCategoryEl.textContent =
          activeFilter === "all" ? "Keine Karten" : CATEGORY_LABELS[activeFilter];
        cardTextEl.textContent = "In dieser Kategorie sind derzeit keine Karten vorhanden.";
        cardTextEl.classList.add("card-empty");
        interactionArea.style.visibility = "hidden";
        nextCardBtn.disabled = true;
        return;
      }

      cardTextEl.classList.remove("card-empty");
      interactionArea.style.visibility = "visible";
      cardCategoryEl.textContent = CATEGORY_LABELS[card.category] || "";
      cardTextEl.textContent = card.text;

      const entry = state.entries[card.id] || { status: null, note: "" };

      statusButtons.forEach(function (btn) {
        const isSelected = btn.dataset.status === entry.status;
        btn.classList.toggle("is-selected", isSelected);
        btn.setAttribute("aria-pressed", isSelected ? "true" : "false");
      });

      cardNoteInput.value = entry.note || "";
      noteFeedbackEl.textContent = "";
      nextCardBtn.disabled = filtered.length <= 1;
    };

    if (!animate) {
      updateContent();
      return;
    }

    cardDisplay.classList.add("is-transitioning");
    window.setTimeout(function () {
      updateContent();
      cardDisplay.classList.remove("is-transitioning");
    }, 120);
  }

  function updateEntry(cardId, patch) {
    if (!cardId) {
      return;
    }
    const existing = state.entries[cardId] || { status: null, note: "" };
    const nextStatus = patch.status !== undefined ? patch.status : existing.status;
    const nextNote = patch.note !== undefined ? patch.note : existing.note;

    if (!nextStatus && !nextNote.trim()) {
      delete state.entries[cardId];
    } else {
      state.entries[cardId] = {
        status: nextStatus,
        note: nextNote,
        updatedAt: new Date().toISOString()
      };
    }

    saveState();
  }

  // Theme management
  function initTheme() {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === "dark" || saved === "light") {
      applyTheme(saved);
      return;
    }
    const prefersDark =
      window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    applyTheme(prefersDark ? "dark" : "light");
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    themeToggleBtn.textContent = theme === "dark" ? "Hell" : "Dunkel";
    if (themeColorMeta) {
      themeColorMeta.setAttribute("content", THEME_COLORS[theme] || THEME_COLORS.light);
    }
  }

  function toggleTheme() {
    const current = document.documentElement.getAttribute("data-theme");
    const next = current === "dark" ? "light" : "dark";
    localStorage.setItem(THEME_KEY, next);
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
    const cards = getFilteredCards(listFilter);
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
      const entry = state.entries[card.id];
      const li = document.createElement("li");
      li.className = "card-item";

      const meta = document.createElement("div");
      meta.className = "card-item-meta";

      const catSpan = document.createElement("span");
      catSpan.textContent = CATEGORY_LABELS[card.category] || "";
      meta.appendChild(catSpan);

      const statusSpan = document.createElement("span");
      statusSpan.className = "card-item-status";
      statusSpan.textContent =
        entry && entry.status ? STATUS_LABELS[entry.status] : "Offen";
      meta.appendChild(statusSpan);

      const textP = document.createElement("p");
      textP.className = "card-item-text";
      textP.textContent = card.text;

      li.appendChild(meta);
      li.appendChild(textP);

      if (entry && entry.note && entry.note.trim()) {
        const noteP = document.createElement("p");
        noteP.className = "card-item-note";
        noteP.textContent = entry.note.trim();
        li.appendChild(noteP);
      }

      const actions = document.createElement("div");
      actions.className = "card-item-actions";

      const showBtn = document.createElement("button");
      showBtn.type = "button";
      showBtn.className = "item-action-btn";
      showBtn.textContent = "Anzeigen";
      showBtn.addEventListener("click", function () {
        if (activeFilter !== "all" && activeFilter !== card.category) {
          setActiveFilter("all", false);
        }
        currentCardId = card.id;
        renderCard(false);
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
    delete state.entries[cardId];
    state.deleted[cardId] = new Date().toISOString();
    saveState();

    if (currentCardId === cardId) {
      pickNextCard(false);
    } else {
      renderCard(false);
    }
    renderManagerList();
  }

  function setActiveFilter(filter, shouldPickNew) {
    activeFilter = filter;
    filterButtons.forEach(function (btn) {
      const isActive = btn.dataset.filter === filter;
      btn.classList.toggle("is-active", isActive);
      btn.setAttribute("aria-pressed", isActive ? "true" : "false");
    });

    if (shouldPickNew) {
      const current = getCurrentCard();
      const matchesFilter =
        current && (activeFilter === "all" || current.category === activeFilter);
      if (!matchesFilter) {
        pickNextCard(false);
      } else {
        renderCard(false);
      }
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

  async function encodeSyncPayload(stateObj) {
    const json = JSON.stringify({
      version: 2,
      cards: stateObj.cards,
      entries: stateObj.entries,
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

  function buildExportPayload() {
    return {
      version: 2,
      exportedAt: new Date().toISOString(),
      cards: state.cards,
      entries: state.entries,
      deleted: state.deleted
    };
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

      // Fallback: share JSON file natively if supported, otherwise download JSON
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
          (stats.updatedEntries === 1 ? " aktualisierte Notiz/Bewertung" : " aktualisierte Notizen/Bewertungen")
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
    const entryCount = Object.keys(incomingState.entries).length;
    syncDialogSummary.textContent =
      "Der geteilte Link enthält " +
      cardCount +
      (cardCount === 1 ? " Karte" : " Karten") +
      " und " +
      entryCount +
      (entryCount === 1 ? " Bewertung/Notiz" : " Bewertungen/Notizen") +
      ". Bestehende Daten bleiben erhalten; bei Überschneidungen gilt die jeweils neuere Änderung.";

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

    if (!getCurrentCard()) {
      pickNextCard(false);
    } else {
      renderCard(false);
    }
    renderManagerList();
    backupFeedbackEl.textContent = formatMergeFeedback(result.stats);
  }

  async function checkIncomingSyncHash() {
    const hash = window.location.hash || "";
    if (!hash.startsWith(SYNC_HASH_PREFIX)) {
      return;
    }

    const encoded = hash.slice(SYNC_HASH_PREFIX.length).trim();
    // Clean URL immediately so reloads do not re-trigger the dialog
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
        if (!getCurrentCard()) {
          pickNextCard(false);
        } else {
          renderCard(false);
        }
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
      setActiveFilter(btn.dataset.filter, true);
    });
  });

  themeToggleBtn.addEventListener("click", toggleTheme);

  nextCardBtn.addEventListener("click", function () {
    pickNextCard(true);
  });

  statusButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      if (!currentCardId) {
        return;
      }
      const clickedStatus = btn.dataset.status;
      const existing = state.entries[currentCardId];
      const nextStatus =
        existing && existing.status === clickedStatus ? null : clickedStatus;

      updateEntry(currentCardId, { status: nextStatus });

      statusButtons.forEach(function (b) {
        const isSelected = b.dataset.status === nextStatus;
        b.classList.toggle("is-selected", isSelected);
        b.setAttribute("aria-pressed", isSelected ? "true" : "false");
      });
    });
  });

  cardNoteInput.addEventListener("input", function () {
    if (!currentCardId) {
      return;
    }
    updateEntry(currentCardId, { note: cardNoteInput.value });
    noteFeedbackEl.textContent = "Gespeichert";
    window.clearTimeout(noteFeedbackTimer);
    noteFeedbackTimer = window.setTimeout(function () {
      noteFeedbackEl.textContent = "";
    }, 1400);
  });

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
      } else if (!managerPanel.hidden) {
        closeManager();
      }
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
    saveState();

    newCardTextInput.value = "";
    renderManagerList();

    if (!currentCardId) {
      pickNextCard(false);
    } else {
      renderCard(false);
    }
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
  pickNextCard(false);
  registerServiceWorker();
  checkIncomingSyncHash();
})();
