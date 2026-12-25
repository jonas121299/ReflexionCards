(function () {
  "use strict";

  const ns = (window.Impulskarten = window.Impulskarten || {});
  const CONFIG = ns.CONFIG;
  const { hasOwn } = ns.utils;

  let pendingSyncState = null;
  let isGistSyncing = false;
  let gistSyncQueued = false;
  let gistPendingPush = false;
  let gistSyncTimer = null;

  function setBackupFeedback(message, onFeedback) {
    if (typeof onFeedback === "function") {
      onFeedback(message);
      return;
    }
    if (ns.ui && ns.ui.dom && ns.ui.dom.backupFeedback) {
      ns.ui.dom.backupFeedback.textContent = message;
    }
  }

  function notifyGistUI(customMessage) {
    if (ns.ui && typeof ns.ui.renderGistSyncUI === "function") {
      ns.ui.renderGistSyncUI(customMessage);
    }
  }

  // =========================================================================
  // Sync Encoding / Decoding (Base64URL + CompressionStream)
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
    const payload = ns.store.serializeState(stateObj || ns.store.getState(), false);
    const json = JSON.stringify(payload);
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
    return ns.store.normalizeState(JSON.parse(json));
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

  // =========================================================================
  // JSON Export / Import & Share Link
  // =========================================================================
  function exportStateAsJson() {
    const payload = ns.store.serializeState(ns.store.getState(), true);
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
    const message = "Stand wurde als JSON exportiert.";
    setBackupFeedback(message);
    return message;
  }

  function importFromFile(file, onFeedback) {
    if (!file) return;

    if (file.size > CONFIG.MAX_IMPORT_BYTES) {
      setBackupFeedback("Import fehlgeschlagen: Datei ist zu groß (max. 2 MB).", onFeedback);
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const normalized = ns.store.normalizeState(JSON.parse(String(reader.result)));
        if (ns.swipe && typeof ns.swipe.cancelPendingSwipe === "function") {
          ns.swipe.cancelPendingSwipe();
        }
        if (ns.ui && typeof ns.ui.hideUndoBar === "function") {
          ns.ui.hideUndoBar();
        }
        const result = ns.store.mergeStates(ns.store.getState(), normalized);
        ns.store.setState(result.state);
        ns.store.saveState();
        if (ns.ui && typeof ns.ui.renderMainCard === "function") {
          ns.ui.renderMainCard(false);
        }
        if (ns.ui && typeof ns.ui.renderManagerList === "function") {
          ns.ui.renderManagerList();
        }
        setBackupFeedback(formatMergeFeedback(result.stats), onFeedback);
      } catch {
        setBackupFeedback(
          "Import fehlgeschlagen: Bitte eine gültige JSON-Datei wählen.",
          onFeedback
        );
      }
    };
    reader.onerror = () => {
      setBackupFeedback("Datei konnte nicht gelesen werden.", onFeedback);
    };
    reader.readAsText(file);
  }

  async function shareCurrentState(onFeedback) {
    setBackupFeedback("", onFeedback);
    const state = ns.store.getState();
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
              setBackupFeedback("Sync-Link geteilt.", onFeedback);
              return;
            } catch (shareErr) {
              if (shareErr && shareErr.name === "AbortError") return;
            }
          }

          if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(shareUrl);
            setBackupFeedback(
              "Sync-Link in die Zwischenablage kopiert. Auf dem anderen Gerät einfach öffnen.",
              onFeedback
            );
            return;
          }
        }
      }

      const jsonText = JSON.stringify(ns.store.serializeState(state, true), null, 2);
      const fileName = `impulskarten-stand-${new Date().toISOString().slice(0, 10)}.json`;

      if (typeof File === "function" && navigator.canShare && navigator.share) {
        const file = new File([jsonText], fileName, { type: "application/json" });
        if (navigator.canShare({ files: [file] })) {
          try {
            await navigator.share({ title: "Impulskarten-Stand", files: [file] });
            setBackupFeedback("Stand als JSON-Datei geteilt.", onFeedback);
            return;
          } catch (fileShareErr) {
            if (fileShareErr && fileShareErr.name === "AbortError") return;
          }
        }
      }

      const exportedMsg = exportStateAsJson();
      if (typeof onFeedback === "function") {
        onFeedback(exportedMsg);
      }
    } catch {
      setBackupFeedback(
        "Teilen nicht möglich – bitte stattdessen „JSON exportieren“ nutzen.",
        onFeedback
      );
    }
  }

  function getPendingSyncState() {
    return pendingSyncState;
  }

  function clearPendingSyncState() {
    pendingSyncState = null;
  }

  function confirmSyncMerge() {
    if (!pendingSyncState) {
      if (ns.ui && typeof ns.ui.closeSyncDialog === "function") {
        ns.ui.closeSyncDialog();
      }
      return null;
    }

    if (ns.swipe && typeof ns.swipe.cancelPendingSwipe === "function") {
      ns.swipe.cancelPendingSwipe();
    }
    if (ns.ui && typeof ns.ui.hideUndoBar === "function") {
      ns.ui.hideUndoBar();
    }

    const result = ns.store.mergeStates(ns.store.getState(), pendingSyncState);
    ns.store.setState(result.state);
    ns.store.saveState();
    pendingSyncState = null;

    if (ns.ui && typeof ns.ui.closeSyncDialog === "function") {
      ns.ui.closeSyncDialog();
    }
    if (ns.ui && typeof ns.ui.renderMainCard === "function") {
      ns.ui.renderMainCard(false);
    }
    if (
      ns.ui &&
      ns.ui.dom &&
      ns.ui.dom.managerPanel &&
      !ns.ui.dom.managerPanel.hidden &&
      typeof ns.ui.renderManagerList === "function"
    ) {
      ns.ui.renderManagerList();
    }

    const feedback = formatMergeFeedback(result.stats);
    setBackupFeedback(feedback);
    if (ns.ui && typeof ns.ui.showAppNotice === "function") {
      ns.ui.showAppNotice(feedback, { autoDismissMs: CONFIG.NOTICE_TIMEOUT_MS });
    }
    return { stats: result.stats, feedback };
  }

  async function checkIncomingSyncHash() {
    const hash = window.location.hash || "";
    if (!hash.startsWith(CONFIG.SYNC_HASH_PREFIX)) return null;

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
    if (!encoded) return null;

    try {
      const incoming = await decodeSyncPayload(encoded);
      pendingSyncState = incoming;
      if (ns.ui && typeof ns.ui.openSyncDialog === "function") {
        ns.ui.openSyncDialog(incoming);
      }
      return incoming;
    } catch {
      if (ns.ui && typeof ns.ui.openManager === "function") {
        ns.ui.openManager();
      }
      setBackupFeedback(
        "Der Sync-Link konnte nicht gelesen werden (ungültiges oder unvollständiges Format)."
      );
      return null;
    }
  }

  // =========================================================================
  // GitHub Gist Auto-Sync & Storage Persistence
  // =========================================================================
  function loadGistConfig() {
    try {
      const raw = localStorage.getItem(CONFIG.GIST_CONFIG_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed.token !== "string" || !parsed.token.trim()) return null;
      return {
        token: parsed.token.trim(),
        gistId:
          typeof parsed.gistId === "string" && parsed.gistId.trim()
            ? parsed.gistId.trim()
            : null,
        remoteUpdatedAt:
          typeof parsed.remoteUpdatedAt === "string" ? parsed.remoteUpdatedAt : null,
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

  function getGistStatus() {
    const cfg = loadGistConfig();
    return {
      connected: Boolean(cfg),
      syncing: isGistSyncing,
      pendingPush: gistPendingPush,
      lastSyncedAt: cfg ? cfg.lastSyncedAt : null
    };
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

  async function readGistState(gistObj) {
    const file = gistObj && gistObj.files && gistObj.files[CONFIG.GIST_FILENAME];
    if (!file) return null;

    let rawContent = typeof file.content === "string" ? file.content : "";
    if (file.truncated && file.raw_url) {
      const rawResp = await fetch(file.raw_url, { cache: "no-store" });
      if (rawResp.ok) rawContent = await rawResp.text();
    }
    if (!rawContent.trim()) return null;
    return ns.store.normalizeState(JSON.parse(rawContent));
  }

  async function findExistingImpulskartenGist(token) {
    const list = await githubApiRequest("/gists?per_page=100", token);
    if (!Array.isArray(list)) return null;
    const match = list.find((g) => g && g.files && hasOwn(g.files, CONFIG.GIST_FILENAME));
    return match ? match.id : null;
  }

  async function syncWithGist(opts) {
    const options = opts || {};
    const cfg = loadGistConfig();
    if (!cfg) return;

    if (!navigator.onLine) {
      if (options.pushLocal) gistPendingPush = true;
      notifyGistUI(
        options.silent
          ? null
          : "Offline – Synchronisation wird nachgeholt, sobald Verbindung besteht."
      );
      return;
    }

    if (isGistSyncing) {
      gistSyncQueued = true;
      if (options.pushLocal) gistPendingPush = true;
      return;
    }

    isGistSyncing = true;
    if (!options.silent) {
      notifyGistUI("Synchronisiere mit GitHub …");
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
              gistObj = await githubApiRequest(
                `/gists/${encodeURIComponent(gistId)}`,
                cfg.token
              );
            }
          } else {
            throw fetchErr;
          }
        }
      }

      // Create new private Gist if none exists yet
      if (!gistObj) {
        const content = JSON.stringify(ns.store.serializeState(ns.store.getState(), true), null, 2);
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
        isGistSyncing = false;
        saveGistConfig({
          token: cfg.token,
          gistId: created.id,
          remoteUpdatedAt: created.updated_at || new Date().toISOString(),
          lastSyncedAt: new Date().toISOString()
        });
        notifyGistUI();
        if (options.announceOnMain && ns.ui && typeof ns.ui.showAppNotice === "function") {
          ns.ui.showAppNotice("Privater GitHub Gist angelegt und Stand gesichert.", {
            autoDismissMs: CONFIG.NOTICE_TIMEOUT_MS
          });
        }
        return;
      }

      const remoteUpdatedAt = gistObj.updated_at || null;
      const remoteChanged = !cfg.remoteUpdatedAt || remoteUpdatedAt !== cfg.remoteUpdatedAt;
      let needPush = Boolean(options.pushLocal || gistPendingPush);
      let restoredFromCloud = false;

      if (remoteChanged) {
        const remoteState = await readGistState(gistObj);
        if (remoteState) {
          const currentLocal = ns.store.getState();
          if (ns.store.isFreshLocalState(currentLocal)) {
            const synced = ns.store.syncDefaultCards(remoteState);
            ns.store.setState(remoteState);
            restoredFromCloud = true;
            if (synced) needPush = true;
          } else {
            const merged = ns.store.mergeStates(currentLocal, remoteState);
            ns.store.syncDefaultCards(merged.state);
            ns.store.setState(merged.state);
            if (
              merged.stats.addedCards > 0 ||
              merged.stats.removedCards > 0 ||
              merged.stats.updatedEntries > 0
            ) {
              restoredFromCloud = true;
            }
            needPush = true;
          }

          ns.store.saveState({ skipGist: true });
          if (ns.swipe && typeof ns.swipe.cancelPendingSwipe === "function") {
            ns.swipe.cancelPendingSwipe();
          }
          if (ns.ui && typeof ns.ui.hideUndoBar === "function") {
            ns.ui.hideUndoBar();
          }
          if (ns.ui && typeof ns.ui.renderMainCard === "function") {
            ns.ui.renderMainCard(false);
          }
          if (
            ns.ui &&
            ns.ui.dom &&
            ns.ui.dom.progressPanel &&
            !ns.ui.dom.progressPanel.hidden &&
            typeof ns.ui.renderProgressPanel === "function"
          ) {
            ns.ui.renderProgressPanel();
          }
          if (
            ns.ui &&
            ns.ui.dom &&
            ns.ui.dom.managerPanel &&
            !ns.ui.dom.managerPanel.hidden &&
            typeof ns.ui.renderManagerList === "function"
          ) {
            ns.ui.renderManagerList();
          }
        }
      }

      let finalRemoteUpdatedAt = remoteUpdatedAt;
      if (needPush) {
        const content = JSON.stringify(ns.store.serializeState(ns.store.getState(), true), null, 2);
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
      isGistSyncing = false;
      saveGistConfig({
        token: cfg.token,
        gistId: gistObj.id,
        remoteUpdatedAt: finalRemoteUpdatedAt,
        lastSyncedAt: new Date().toISOString()
      });
      notifyGistUI();

      if (options.announceOnMain && ns.ui && typeof ns.ui.showAppNotice === "function") {
        ns.ui.showAppNotice(
          restoredFromCloud
            ? "Stand aus deinem privaten GitHub Gist wiederhergestellt."
            : "Mit GitHub Gist synchronisiert.",
          { autoDismissMs: CONFIG.NOTICE_TIMEOUT_MS }
        );
      }
    } catch (err) {
      if (options.pushLocal) gistPendingPush = true;
      isGistSyncing = false;
      const status = err && err.status;
      if (status === 401 || status === 403) {
        notifyGistUI(
          "Token ungültig oder fehlende „gist“-Berechtigung. Bitte neu verbinden."
        );
        if (!options.silent) {
          saveGistConfig(null);
          notifyGistUI("Token abgelehnt (401/403). Bitte prüfe den Scope „gist“.");
        }
      } else {
        notifyGistUI("Synchronisation fehlgeschlagen – wird automatisch erneut versucht.");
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
    window.clearTimeout(gistSyncTimer);
    gistSyncTimer = window.setTimeout(() => {
      gistSyncTimer = null;
      syncWithGist({ pushLocal: true, silent: true });
    }, CONFIG.GIST_SYNC_DEBOUNCE_MS);
  }

  async function connectGist(token) {
    const cleanToken = String(token || "").trim();
    if (!cleanToken) return false;

    saveGistConfig({
      token: cleanToken,
      gistId: null,
      remoteUpdatedAt: null,
      lastSyncedAt: null
    });

    await syncWithGist({ pushLocal: true, silent: false, announceOnMain: true });
    return Boolean(loadGistConfig());
  }

  function disconnectGist() {
    window.clearTimeout(gistSyncTimer);
    gistSyncTimer = null;
    gistPendingPush = false;
    gistSyncQueued = false;
    saveGistConfig(null);
    notifyGistUI("GitHub Cloud-Sync getrennt. Deine lokalen Daten bleiben erhalten.");
  }

  function requestPersistentStorage() {
    if (navigator.storage && typeof navigator.storage.persist === "function") {
      navigator.storage.persist().catch(() => {});
    }
  }

  ns.sync = {
    encodeSyncPayload,
    decodeSyncPayload,
    formatMergeFeedback,
    exportStateAsJson,
    importFromFile,
    shareCurrentState,
    checkIncomingSyncHash,
    getPendingSyncState,
    clearPendingSyncState,
    confirmSyncMerge,
    loadGistConfig,
    saveGistConfig,
    getGistStatus,
    syncWithGist,
    scheduleGistSync,
    connectGist,
    disconnectGist,
    requestPersistentStorage
  };
})();
