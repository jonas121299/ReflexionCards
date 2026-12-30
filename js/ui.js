(function () {
  "use strict";

  const IK = (window.Impulskarten = window.Impulskarten || {});

  let cardFlipped = false;
  let lastPreviewKey = "";
  let appNoticeActionHandler = null;
  let syncDialogPreviousFocus = null;

  const timers = {
    noteFeedback: null,
    undo: null,
    cardTransition: null,
    appNotice: null,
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
    dailyDoneArea: document.getElementById("daily-done-area"),
    dailyOverrideBtn: document.getElementById("daily-override-btn"),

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

  // =========================================================================
  // Notices, Undo Bar & Modal Accessibility
  // =========================================================================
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

  function triggerAppNoticeAction() {
    if (typeof appNoticeActionHandler === "function") {
      appNoticeActionHandler();
    }
  }

  function showStorageWarning() {
    showAppNotice(
      "Speicher voll oder blockiert – Änderungen können nicht lokal gesichert werden.",
      { autoDismissMs: 0 }
    );
  }

  function showNoteFeedback(saved) {
    if (!dom.noteFeedback) return;
    dom.noteFeedback.textContent = saved ? "Gespeichert" : "Nicht lokal gespeichert";
    window.clearTimeout(timers.noteFeedback);
    timers.noteFeedback = window.setTimeout(() => {
      if (dom.noteFeedback) dom.noteFeedback.textContent = "";
    }, 1300);
  }

  function showUndoBar(message, snapshot) {
    if (IK.store && typeof IK.store.setUndoSnapshot === "function") {
      IK.store.setUndoSnapshot(snapshot);
    }
    if (dom.undoText) dom.undoText.textContent = message;
    if (dom.undoBar) dom.undoBar.hidden = false;
    window.clearTimeout(timers.undo);
    timers.undo = window.setTimeout(hideUndoBar, IK.CONFIG.UNDO_TIMEOUT_MS);
  }

  function hideUndoBar() {
    window.clearTimeout(timers.undo);
    timers.undo = null;
    if (IK.store && typeof IK.store.clearUndoSnapshot === "function") {
      IK.store.clearUndoSnapshot();
    }
    if (dom.undoBar) dom.undoBar.hidden = true;
  }

  function syncModalScrollLock() {
    const progressOpen = Boolean(dom.progressPanel && !dom.progressPanel.hidden);
    const managerOpen = Boolean(dom.managerPanel && !dom.managerPanel.hidden);
    const syncOpen = Boolean(dom.syncDialog && !dom.syncDialog.hidden);
    const anyOpen = progressOpen || managerOpen || syncOpen;
    document.body.classList.toggle("has-modal-open", anyOpen);

    if (dom.appRoot) dom.appRoot.inert = anyOpen;
    if (dom.progressPanel) dom.progressPanel.inert = syncOpen;
    if (dom.managerPanel) dom.managerPanel.inert = syncOpen;
  }

  // =========================================================================
  // 3D Note Flip & Deck Visuals
  // =========================================================================
  function isCardFlipped() {
    return cardFlipped;
  }

  function updateNoteDot() {
    if (!dom.noteHasDot || !dom.cardNoteInput) return;
    const hasText = dom.cardNoteInput.value.trim().length > 0;
    dom.noteHasDot.hidden = !hasText;
  }

  function setNoteExpanded(expanded, withFeedback) {
    cardFlipped = Boolean(expanded);
    if (dom.cardDisplay) {
      dom.cardDisplay.classList.toggle("is-flipped", cardFlipped);
    }
    if (dom.toggleNoteBtn) {
      dom.toggleNoteBtn.setAttribute("aria-expanded", String(cardFlipped));
    }
    updateNoteDot();
    if (withFeedback) {
      IK.utils.triggerHaptic(10);
      if (IK.audio) IK.audio.playCardFlip();
    }
    if (cardFlipped) {
      window.setTimeout(() => {
        if (cardFlipped && dom.cardNoteInput) {
          dom.cardNoteInput.focus({ preventScroll: true });
        }
      }, IK.utils.prefersReducedMotion() ? 0 : 220);
    } else if (IK.store) {
      IK.store.flushPendingSave(false);
    }
  }

  function updateStackThickness(remainingCount) {
    const thresholds = [2, 10, 35, 65];
    dom.cardStackLips.forEach((lip, idx) => {
      if (lip) lip.hidden = remainingCount < thresholds[idx];
    });
  }

  function syncModeButtons(mode) {
    dom.filterButtons.forEach((btn) => {
      const isActive = btn.dataset.filter === mode;
      btn.classList.toggle("is-active", isActive);
      btn.setAttribute("aria-pressed", String(isActive));
    });
  }

  function syncPrefsUI() {
    const prefs = IK.store.getPrefs();
    if (dom.prefLowEnergy) {
      dom.prefLowEnergy.checked = Boolean(prefs.lowEnergyMode);
    }
    if (dom.prefSound) {
      dom.prefSound.checked = Boolean(prefs.soundEnabled);
    }
    if (dom.lowEnergyIndicator) {
      dom.lowEnergyIndicator.hidden = !prefs.lowEnergyMode;
    }
  }

  // =========================================================================
  // Intro, Settle & Card Rendering
  // =========================================================================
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
    if (!dom.cardStackInner || IK.utils.prefersReducedMotion()) return;
    window.clearTimeout(timers.introCleanup);
    dom.cardStackInner.classList.remove("is-deck-settling");
    void dom.cardStackInner.offsetWidth;
    dom.cardStackInner.classList.add("is-deck-settling");
    timers.introCleanup = window.setTimeout(clearIntroAnimation, 390);
  }

  function playIntroAnimationOnce() {
    if (!dom.appRoot) return;
    if (IK.utils.prefersReducedMotion()) {
      dom.appRoot.classList.add("is-intro-reduced");
      timers.introCleanup = window.setTimeout(clearIntroAnimation, 240);
      return;
    }

    dom.appRoot.classList.add("is-intro-animating");
    timers.introCleanup = window.setTimeout(clearIntroAnimation, 440);
  }

  function triggerCardEnterAnimation(mode) {
    if (!dom.cardDisplay) return;
    dom.cardDisplay.classList.remove("is-undo-entering");
    if (mode === "undo") {
      void dom.cardDisplay.offsetWidth;
      dom.cardDisplay.classList.add("is-undo-entering");
    }
  }

  function cancelCardTransition() {
    window.clearTimeout(timers.cardTransition);
    timers.cardTransition = null;
    if (dom.cardDisplay) dom.cardDisplay.classList.remove("is-transitioning");
    if (dom.cardNext) dom.cardNext.style.visibility = "";
  }

  function renderNextCard(direction, force) {
    if (!dom.cardNext) return;
    const preview = IK.store.getNextCardPreview(direction);
    const key = preview
      ? preview.type === "card"
        ? `card:${preview.card.id}:${preview.stepHint}`
        : `${preview.type}:${preview.categoryLabel}`
      : "none";

    if (!force && key === lastPreviewKey) return;
    lastPreviewKey = key;

    if (!preview) {
      dom.cardNext.hidden = true;
      return;
    }

    dom.cardNext.hidden = false;
    if (preview.type === "complete" || preview.type === "daily-done") {
      dom.cardNextCategory.textContent = preview.categoryLabel;
      dom.cardNextStepHint.textContent = preview.stepHint || "";
      dom.cardNextText.textContent = preview.text;
      dom.cardNextText.classList.add("card-empty");
    } else {
      dom.cardNextCategory.textContent = preview.categoryLabel;
      dom.cardNextStepHint.textContent = preview.stepHint;
      dom.cardNextText.textContent = preview.card.text;
      dom.cardNextText.classList.remove("card-empty");
    }
  }

  function renderMainCard(animate, enterMode) {
    window.clearTimeout(timers.cardTransition);
    timers.cardTransition = null;

    const store = IK.store;
    const state = store.getState();
    const prefs = store.getPrefs();
    const activeMode = store.getActiveMode();
    const categoryToShow = store.getActiveCategoryToShow();
    const card = store.getActiveCard();
    const totalChallenges = store.getCardsByCategory("challenge").length;

    const applyUpdate = () => {
      if (IK.swipe && typeof IK.swipe.resetSwipeVisuals === "function") {
        IK.swipe.resetSwipeVisuals(true);
      }
      if (dom.cardDisplay) {
        dom.cardDisplay.style.transform = "";
        dom.cardDisplay.style.opacity = "";
        dom.cardDisplay.style.transition = "";
        dom.cardDisplay.style.visibility = "";
        dom.cardDisplay.style.pointerEvents = "";
        dom.cardDisplay.classList.remove(
          "is-dragging",
          "is-flying",
          "is-tilting-left",
          "is-tilting-right",
          "is-transitioning",
          "no-transition",
          "is-undo-entering"
        );
      }
      if (dom.cardNext) {
        dom.cardNext.style.transform = "";
        dom.cardNext.style.opacity = "";
        dom.cardNext.style.transition = "";
        dom.cardNext.style.visibility = "";
        dom.cardNext.style.pointerEvents = "";
        dom.cardNext.classList.remove("is-dragging", "is-promoting", "no-transition");
      }
      if (dom.lowEnergyIndicator) {
        dom.lowEnergyIndicator.hidden = !prefs.lowEnergyMode;
      }

      if (!card) {
        const isDailyDone = store.isDailyRhythmComplete();
        document.body.dataset.cardKind = "challenge";
        setNoteExpanded(false, false);
        dom.cardDisplay.classList.remove("is-swipeable");
        updateStackThickness(isDailyDone ? store.getEffectiveChallengeQueue().length : 0);
        renderNextCard("right", true);
        if (dom.cardFooterRow) dom.cardFooterRow.hidden = true;
        dom.interactionArea.hidden = true;
        dom.cardText.classList.add("card-empty");
        dom.cardStepHint.textContent = isDailyDone ? "Für heute Ruhe" : "";
        if (dom.cardTodayContext) {
          dom.cardTodayContext.textContent = "";
          dom.cardTodayContext.hidden = true;
        }

        if (isDailyDone) {
          dom.cardCategory.textContent = "Tages-Rhythmus · Erledigt";
          dom.cardText.textContent =
            "Du hast deine Challenge und Abend-Reflexion für heute abgeschlossen. Morgen wartet dein nächster Impuls.";
          dom.deckCompleteArea.hidden = true;
          if (dom.dailyDoneArea) dom.dailyDoneArea.hidden = false;
        } else if (categoryToShow === "challenge" && prefs.lowEnergyMode && state.challengeQueue.length > 0) {
          dom.cardCategory.textContent = "Alle leichten Challenges geschafft";
          dom.cardText.textContent =
            "Alle leichten Alltags-Challenges sind erledigt. Deaktiviere oben den Wenig-Energie-Modus, um mit den übrigen Karten weiterzumachen.";
          dom.deckCompleteArea.hidden = true;
          if (dom.dailyDoneArea) dom.dailyDoneArea.hidden = true;
        } else if (categoryToShow === "challenge" && totalChallenges > 0) {
          dom.cardCategory.textContent = "Alle Challenges gemeistert";
          dom.cardText.textContent = `Du hast alle ${totalChallenges} Alltags-Challenges dieser Runde umgesetzt. Schau in deinen Fortschritt oder starte eine neue Runde.`;
          dom.deckCompleteArea.hidden = false;
          if (dom.dailyDoneArea) dom.dailyDoneArea.hidden = true;
        } else {
          dom.cardCategory.textContent = IK.CATEGORY_LABELS[categoryToShow] || "Keine Karten";
          dom.cardText.textContent =
            "In dieser Kategorie sind derzeit keine Karten vorhanden. Du kannst unter „Verwalten“ neue anlegen.";
          dom.deckCompleteArea.hidden = true;
          if (dom.dailyDoneArea) dom.dailyDoneArea.hidden = true;
        }
        if (dom.cardLiveStatus) {
          dom.cardLiveStatus.textContent = dom.cardCategory.textContent;
        }
        return;
      }

      document.body.dataset.cardKind = card.category;
      dom.deckCompleteArea.hidden = true;
      if (dom.dailyDoneArea) dom.dailyDoneArea.hidden = true;
      if (dom.cardFooterRow) dom.cardFooterRow.hidden = false;
      dom.interactionArea.hidden = false;
      dom.cardDisplay.classList.add("is-swipeable");
      dom.cardText.classList.remove("card-empty");

      dom.cardCategory.textContent = IK.CATEGORY_LABELS[card.category] || "";
      dom.cardText.textContent = card.text;

      const draft = state.drafts[card.id] || { difficulty: null, note: "" };
      const canSkip = store.canSkipCurrentCard();
      const daily = store.getDailyRhythm();

      if (dom.swipeCueLeftBtn) {
        dom.swipeCueLeftBtn.disabled = !canSkip;
        dom.swipeCueLeftBtn.classList.toggle("is-locked", !canSkip);
      }

      if (card.category === "challenge") {
        dom.cardStepHint.textContent = store.formatChallengeStepHint(
          store.getEffectiveChallengeQueue().length,
          card
        );
        dom.difficultySection.hidden = false;
        dom.swipeBadgeLeft.textContent = "Später nochmal";
        dom.swipeBadgeRight.textContent = "Gemacht";
        if (!canSkip) {
          dom.swipeCueLeft.textContent = "2. Karte · fix";
        } else if (activeMode === "rhythm" && !daily.overrideActive) {
          dom.swipeCueLeft.textContent = "Später (1×)";
        } else {
          dom.swipeCueLeft.textContent = "Später";
        }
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
        dom.cardStepHint.textContent = store.formatReflectionStepHint(card);
        dom.difficultySection.hidden = true;
        dom.swipeBadgeLeft.textContent = "Andere Frage";
        dom.swipeBadgeRight.textContent = "Reflektiert";
        dom.swipeCueLeft.textContent = !canSkip ? "Fix für heute" : "Andere Frage";
        dom.swipeCueRight.textContent = "Reflektiert";
        dom.cardNoteInput.placeholder = "Optional: Kurzer Gedanke zu dieser Frage";

        if (dom.cardTodayContext) {
          let todayChallenge = null;
          if (activeMode === "rhythm") {
            const todayKey = IK.utils.getLocalDateKey(new Date());
            todayChallenge = state.history.find(
              (h) =>
                h.category === "challenge" &&
                IK.utils.getLocalDateKey(h.completedAt) === todayKey
            );
          }
          if (todayChallenge) {
            dom.cardTodayContext.textContent =
              "Heute umgesetzt: " + IK.utils.truncateText(todayChallenge.text, 110);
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
          ? store.getCardsByCategory("reflection").length
          : store.getEffectiveChallengeQueue().length;
      updateStackThickness(stableDeckSize);
      renderNextCard("right", true);

      if (dom.cardLiveStatus) {
        dom.cardLiveStatus.textContent = `${IK.CATEGORY_LABELS[card.category] || ""}: ${card.text}`;
      }
    };

    if (!animate || IK.utils.prefersReducedMotion()) {
      applyUpdate();
      triggerCardEnterAnimation(enterMode);
      return;
    }

    dom.cardNext.style.visibility = "hidden";
    dom.cardDisplay.classList.add("is-transitioning");
    timers.cardTransition = window.setTimeout(() => {
      timers.cardTransition = null;
      applyUpdate();
      dom.cardDisplay.classList.remove("is-transitioning");
      triggerCardEnterAnimation(enterMode);
    }, 150);
  }

  // =========================================================================
  // Progress Panel (90-Box Analog Stamp Grid, Stats & History)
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

  function renderProgressPanel() {
    const store = IK.store;
    const state = store.getState();
    const { createEl, formatDate, toTimestamp } = IK.utils;
    const totalChallenges = store.getCardsByCategory("challenge").length;
    const doneChallenges = Object.keys(state.completedChallenges).length;

    dom.progressFraction.textContent = `${doneChallenges} / ${totalChallenges}`;

    // Render analog 90-box stamp card grid
    if (dom.stampGrid) {
      const completedEntries = Object.entries(state.completedChallenges)
        .map(([cardId, info]) => {
          const card = store.getCardById(cardId);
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
        const isMonthEnd = slotCount >= 120 && (i === 29 || i === 59 || i === 89);
        if (entry) {
          const cell = createEl("button", isMonthEnd ? "stamp-cell is-done is-month-end" : "stamp-cell is-done");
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
              if (entry.difficulty && IK.DIFFICULTY_LABELS[entry.difficulty]) {
                parts.push(IK.DIFFICULTY_LABELS[entry.difficulty]);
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
          const emptyCell = createEl("span", isMonthEnd ? "stamp-cell is-month-end" : "stamp-cell");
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
      meta.appendChild(createEl("span", "", `${IK.CATEGORY_LABELS[item.category] || ""}${dateStr}`));

      const badges = createEl("div", "card-item-badges");
      if (item.difficulty && IK.DIFFICULTY_LABELS[item.difficulty]) {
        badges.appendChild(createEl("span", "card-item-status", IK.DIFFICULTY_LABELS[item.difficulty]));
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
  // Management Panel (Search, Inline Edit, 2-Click Delete)
  // =========================================================================
  function openManager() {
    dom.backupFeedback.textContent = "";
    syncPrefsUI();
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
    const store = IK.store;
    const state = store.getState();
    const { createEl } = IK.utils;

    const query = dom.managerSearch ? dom.managerSearch.value.trim().toLowerCase() : "";
    const allInCategory = store.getCardsByCategory(dom.managerFilter.value);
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
      meta.appendChild(createEl("span", "", IK.CATEGORY_LABELS[card.category] || ""));

      const statusSpan = createEl("span", "card-item-status");
      if (card.category === "challenge") {
        if (completed) {
          statusSpan.classList.add("is-done");
          statusSpan.textContent = completed.difficulty
            ? `Gemacht · ${IK.DIFFICULTY_LABELS[completed.difficulty]}`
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
        store.showCardNow(card);
        syncModeButtons(store.getActiveMode());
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
          store.updateCardText(card.id, updatedText);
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
          if (IK.swipe && typeof IK.swipe.cancelPendingSwipe === "function") {
            IK.swipe.cancelPendingSwipe();
          }
          cancelCardTransition();
          hideUndoBar();
          store.deleteCard(card.id);
          renderMainCard(false);
          renderManagerList();
          return;
        }
        deleteBtn.classList.add("is-confirming");
        deleteBtn.textContent = "Wirklich löschen?";
        confirmDeleteTimer = window.setTimeout(() => {
          deleteBtn.classList.remove("is-confirming");
          deleteBtn.textContent = "Löschen";
        }, IK.CONFIG.DELETE_CONFIRM_TIMEOUT_MS);
      });

      actions.append(showBtn, editBtn, deleteBtn);
      li.appendChild(actions);
      fragment.appendChild(li);
    });

    dom.cardsList.replaceChildren(fragment);
  }

  // =========================================================================
  // GitHub Gist Sync UI & Sync Link Confirmation Dialog
  // =========================================================================
  function renderGistSyncUI(customMessage) {
    if (!dom.gistStatusText || !dom.gistConnectForm || !dom.gistConnectedActions) return;
    const syncMod = IK.sync;
    const status =
      syncMod && typeof syncMod.getGistStatus === "function"
        ? syncMod.getGistStatus()
        : { connected: false, syncing: false, pendingPush: false, lastSyncedAt: null };

    if (dom.syncStatusDot) {
      dom.syncStatusDot.hidden = !status.connected;
      dom.syncStatusDot.classList.toggle("is-syncing", Boolean(status.connected && status.syncing));
      dom.syncStatusDot.classList.toggle(
        "is-pending",
        Boolean(status.connected && !status.syncing && status.pendingPush)
      );
    }

    if (!status.connected) {
      dom.gistConnectForm.hidden = false;
      dom.gistConnectedActions.hidden = true;
      dom.gistStatusText.classList.remove("is-connected");
      dom.gistStatusText.textContent =
        customMessage || "Nicht verbunden – dein Stand liegt aktuell nur im Browser.";
      return;
    }

    dom.gistConnectForm.hidden = true;
    dom.gistConnectedActions.hidden = false;
    dom.gistStatusText.classList.toggle("is-connected", !customMessage && !status.pendingPush);

    if (customMessage) {
      dom.gistStatusText.textContent = customMessage;
    } else if (status.pendingPush) {
      dom.gistStatusText.textContent =
        "Verbunden · Offline – Änderungen werden synchronisiert, sobald wieder Verbindung besteht.";
    } else if (status.lastSyncedAt) {
      dom.gistStatusText.textContent = `Verbunden · Zuletzt gesichert: ${IK.utils.formatSyncTime(status.lastSyncedAt)}`;
    } else {
      dom.gistStatusText.textContent = "Verbunden mit privatem GitHub Gist.";
    }
  }

  function openSyncDialog(incomingState) {
    if (dom.syncDialog.hidden) {
      syncDialogPreviousFocus = document.activeElement;
    }
    const cardCount = incomingState.cards.length;
    const historyCount = incomingState.history.length;
    dom.syncDialogSummary.textContent = `Der geteilte Link enthält ${cardCount} ${cardCount === 1 ? "Karte" : "Karten"} und ${historyCount} ${historyCount === 1 ? "absolvierten Eintrag" : "absolvierte Einträge"}. Bestehende Daten bleiben erhalten; neuere Änderungen werden ergänzt.`;
    dom.syncBackdrop.hidden = false;
    dom.syncDialog.hidden = false;
    syncModalScrollLock();
    dom.confirmSyncBtn.focus();
  }

  function closeSyncDialog() {
    if (IK.sync && typeof IK.sync.clearPendingSyncState === "function") {
      IK.sync.clearPendingSyncState();
    }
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

  // =========================================================================
  // Theme & Service Worker Registration
  // =========================================================================
  const colorSchemeMedia = window.matchMedia
    ? window.matchMedia("(prefers-color-scheme: dark)")
    : null;

  function getSystemTheme() {
    return colorSchemeMedia && colorSchemeMedia.matches ? "dark" : "light";
  }

  function applyTheme(theme) {
    const isDark = theme === "dark";
    document.documentElement.setAttribute("data-theme", theme);
    if (dom.themeToggleLabel) {
      dom.themeToggleLabel.textContent = isDark ? "Hell" : "Dunkel";
    }
    if (dom.themeToggleBtn) {
      dom.themeToggleBtn.setAttribute(
        "aria-label",
        isDark ? "Hellen Modus aktivieren" : "Dunklen Modus aktivieren"
      );
      dom.themeToggleBtn.setAttribute("title", isDark ? "Heller Modus" : "Dunkler Modus");
    }
    if (dom.themeColorMeta) {
      dom.themeColorMeta.setAttribute(
        "content",
        IK.THEME_COLORS[theme] || IK.THEME_COLORS.light
      );
    }
  }

  function initTheme() {
    let saved = null;
    try {
      saved = localStorage.getItem(IK.CONFIG.THEME_KEY);
    } catch {
      saved = null;
    }
    applyTheme(saved === "dark" || saved === "light" ? saved : getSystemTheme());

    if (colorSchemeMedia) {
      const onSystemChange = (event) => {
        try {
          localStorage.removeItem(IK.CONFIG.THEME_KEY);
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
        localStorage.removeItem(IK.CONFIG.THEME_KEY);
      } else {
        localStorage.setItem(IK.CONFIG.THEME_KEY, next);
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
      const doRegister = () => {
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
      };

      if (document.readyState === "complete") {
        doRegister();
      } else {
        window.addEventListener("load", doRegister);
      }
    }
  }

  IK.ui = {
    dom,
    showAppNotice,
    hideAppNotice,
    triggerAppNoticeAction,
    showStorageWarning,
    showNoteFeedback,
    showUndoBar,
    hideUndoBar,
    syncModalScrollLock,
    updateNoteDot,
    setNoteExpanded,
    isCardFlipped,
    updateStackThickness,
    renderNextCard,
    renderMainCard,
    cancelCardTransition,
    clearIntroAnimation,
    playIntroAnimationOnce,
    playDeckSettleAnimation,
    triggerCardEnterAnimation,
    openProgress,
    closeProgress,
    renderProgressPanel,
    openManager,
    closeManager,
    renderManagerList,
    renderGistSyncUI,
    openSyncDialog,
    closeSyncDialog,
    applyTheme,
    getSystemTheme,
    initTheme,
    toggleTheme,
    syncPrefsUI,
    syncModeButtons,
    registerServiceWorker
  };
})();
