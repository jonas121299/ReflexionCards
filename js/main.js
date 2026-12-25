(function () {
  "use strict";

  const IK = (window.Impulskarten = window.Impulskarten || {});
  const { CONFIG, store, sync, swipe, ui, audio } = IK;
  const dom = ui.dom;

  function setActiveMode(mode, shouldRender) {
    if (swipe && swipe.isAnimating()) return;
    const modeChanged = store.getActiveMode() !== mode;
    store.setActiveMode(mode);
    ui.syncModeButtons(mode);
    if (shouldRender) {
      ui.renderMainCard(false);
      if (modeChanged) ui.playDeckSettleAnimation();
    }
  }

  function performUndo() {
    if (!store.getUndoSnapshot() || (swipe && swipe.isAnimating())) return;
    store.restoreUndoSnapshot();
    ui.hideUndoBar();
    ui.syncModeButtons(store.getActiveMode());
    ui.renderMainCard(false, "undo");
    if (!dom.managerPanel.hidden) ui.renderManagerList();
  }

  function handleResetProgress() {
    if (swipe) swipe.cancelPendingSwipe();
    ui.cancelCardTransition();
    ui.hideUndoBar();
    store.resetAllProgress();
    dom.resetConfirmBox.hidden = true;
    dom.resetProgressBtn.hidden = false;
    ui.renderProgressPanel();
    dom.progressCaption.textContent =
      "Fortschritt und alle gemachten Karten wurden vollständig zurückgesetzt.";
    ui.renderMainCard(false);
    if (!dom.managerPanel.hidden) ui.renderManagerList();
  }

  function handleRestartChallenges() {
    ui.hideUndoBar();
    store.restartChallengeRound();
    ui.renderMainCard(true);
  }

  async function handleGistConnect(event) {
    event.preventDefault();
    const token = dom.gistTokenInput ? dom.gistTokenInput.value.trim() : "";
    if (!token) return;

    if (dom.gistConnectBtn) dom.gistConnectBtn.disabled = true;
    if (dom.gistTokenInput) dom.gistTokenInput.value = "";
    try {
      await sync.connectGist(token);
    } finally {
      if (dom.gistConnectBtn) dom.gistConnectBtn.disabled = false;
    }
  }

  function bindEvents() {
    dom.cardDisplay.addEventListener("animationend", (event) => {
      if (event.animationName === "cardEnter") {
        dom.cardDisplay.classList.remove("is-undo-entering");
      }
    });

    dom.filterButtons.forEach((btn) => {
      btn.addEventListener("click", () => setActiveMode(btn.dataset.filter, true));
    });

    dom.themeToggleBtn.addEventListener("click", ui.toggleTheme);

    dom.difficultyButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        const card = store.getActiveCard();
        if (!card || card.category !== "challenge") return;
        const clicked = btn.dataset.difficulty;
        const existing = store.getState().drafts[card.id];
        const nextDiff = existing && existing.difficulty === clicked ? null : clicked;
        store.updateDraft(card.id, { difficulty: nextDiff });

        dom.difficultyButtons.forEach((b) => {
          const isSelected = b.dataset.difficulty === nextDiff;
          b.classList.toggle("is-selected", isSelected);
          b.setAttribute("aria-pressed", String(isSelected));
        });
      });
    });

    dom.toggleNoteBtn.addEventListener("click", () => {
      ui.setNoteExpanded(!ui.isCardFlipped(), true);
    });

    if (dom.flipBackBtn) {
      dom.flipBackBtn.addEventListener("click", () => {
        ui.setNoteExpanded(false, true);
      });
    }

    if (dom.lowEnergyIndicator) {
      dom.lowEnergyIndicator.addEventListener("click", () => {
        store.setPref("lowEnergyMode", false);
        ui.syncPrefsUI();
        ui.renderMainCard(false);
      });
    }

    if (dom.prefLowEnergy) {
      dom.prefLowEnergy.addEventListener("change", () => {
        store.setPref("lowEnergyMode", dom.prefLowEnergy.checked);
        ui.syncPrefsUI();
        ui.renderMainCard(false);
      });
    }

    if (dom.prefSound) {
      dom.prefSound.addEventListener("change", () => {
        store.setPref("soundEnabled", dom.prefSound.checked);
        if (dom.prefSound.checked && audio) {
          audio.playCardFlip();
        }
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
      const card = store.getActiveCard();
      if (!card) return;
      store.updateDraft(card.id, { note: dom.cardNoteInput.value }, { debounce: true });
      ui.updateNoteDot();
    });

    dom.cardNoteInput.addEventListener("blur", () => {
      store.flushPendingSave(true);
    });

    window.addEventListener("pagehide", () => {
      store.flushPendingSave(false);
    });

    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") {
        store.flushPendingSave(false);
      } else if (document.visibilityState === "visible") {
        if (store.ensureTodayRhythm()) {
          store.promoteDueDeferredChallenges(false);
          ui.renderMainCard(false);
        }
        if (sync.loadGistConfig()) {
          const gistStatus = sync.getGistStatus();
          sync.syncWithGist({ pushLocal: Boolean(gistStatus.pendingPush), silent: true });
        }
      }
    });

    if (dom.appNoticeAction) {
      dom.appNoticeAction.addEventListener("click", ui.triggerAppNoticeAction);
    }

    if (dom.swipeCueLeftBtn) {
      dom.swipeCueLeftBtn.addEventListener("click", () => swipe.animateCardAction("left"));
    }
    if (dom.swipeCueRightBtn) {
      dom.swipeCueRightBtn.addEventListener("click", () => swipe.animateCardAction("right"));
    }

    dom.restartChallengesBtn.addEventListener("click", handleRestartChallenges);
    if (dom.dailyOverrideBtn) {
      dom.dailyOverrideBtn.addEventListener("click", () => {
        ui.hideUndoBar();
        store.enableDailyOverride();
        ui.renderMainCard(false);
        ui.playDeckSettleAnimation();
      });
    }
    dom.undoBtn.addEventListener("click", performUndo);

    dom.openProgressBtn.addEventListener("click", ui.openProgress);
    dom.closeProgressBtn.addEventListener("click", ui.closeProgress);
    dom.progressBackdrop.addEventListener("click", ui.closeProgress);
    dom.historyFilter.addEventListener("change", ui.renderProgressPanel);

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
    dom.confirmResetBtn.addEventListener("click", handleResetProgress);

    dom.openManagerBtn.addEventListener("click", ui.openManager);
    dom.closeManagerBtn.addEventListener("click", ui.closeManager);
    dom.managerBackdrop.addEventListener("click", ui.closeManager);

    dom.confirmSyncBtn.addEventListener("click", () => {
      ui.cancelCardTransition();
      const result = sync.confirmSyncMerge();
      if (result && !dom.progressPanel.hidden) ui.renderProgressPanel();
    });
    dom.cancelSyncBtn.addEventListener("click", ui.closeSyncDialog);
    dom.syncBackdrop.addEventListener("click", ui.closeSyncDialog);

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        if (!dom.syncDialog.hidden) ui.closeSyncDialog();
        else if (!dom.progressPanel.hidden) ui.closeProgress();
        else if (!dom.managerPanel.hidden) ui.closeManager();
        else if (ui.isCardFlipped()) ui.setNoteExpanded(false, true);
        return;
      }

      const isModalOpen =
        !dom.syncDialog.hidden || !dom.progressPanel.hidden || !dom.managerPanel.hidden;
      const isTyping =
        document.activeElement &&
        /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName);
      if (isModalOpen || isTyping) return;

      if (event.key === "ArrowRight") swipe.animateCardAction("right");
      else if (event.key === "ArrowLeft") swipe.animateCardAction("left");
    });

    dom.addCardForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const text = dom.newCardText.value.trim();
      if (!text) return;

      ui.hideUndoBar();
      const category =
        dom.newCardCategory.value === "reflection" ? "reflection" : "challenge";
      store.addCard(text, category);
      dom.newCardText.value = "";
      ui.renderManagerList();
      ui.renderMainCard(false);
    });

    dom.managerFilter.addEventListener("change", ui.renderManagerList);
    if (dom.managerSearch) {
      dom.managerSearch.addEventListener("input", ui.renderManagerList);
    }

    if (dom.gistConnectForm) {
      dom.gistConnectForm.addEventListener("submit", handleGistConnect);
    }
    if (dom.gistSyncNowBtn) {
      dom.gistSyncNowBtn.addEventListener("click", () => {
        sync.syncWithGist({ pushLocal: true, silent: false, announceOnMain: true });
      });
    }
    if (dom.gistDisconnectBtn) {
      dom.gistDisconnectBtn.addEventListener("click", () => {
        sync.disconnectGist();
      });
    }

    window.addEventListener("online", () => {
      if (sync.loadGistConfig()) {
        const gistStatus = sync.getGistStatus();
        sync.syncWithGist({ pushLocal: Boolean(gistStatus.pendingPush), silent: true });
      }
    });

    dom.shareSyncBtn.addEventListener("click", () => {
      sync.shareCurrentState((msg) => {
        dom.backupFeedback.textContent = msg;
      });
    });

    dom.exportBtn.addEventListener("click", () => {
      sync.exportStateAsJson();
      dom.backupFeedback.textContent = "Stand wurde als JSON exportiert.";
    });

    dom.importBtn.addEventListener("click", () => dom.importFileInput.click());
    dom.importFileInput.addEventListener("change", (event) => {
      const file = event.target.files && event.target.files[0];
      if (!file) return;
      sync.importFromFile(file, (msg) => {
        dom.backupFeedback.textContent = msg;
        dom.importFileInput.value = "";
        if (!dom.progressPanel.hidden) ui.renderProgressPanel();
      });
    });

    window.addEventListener("hashchange", () => {
      sync.checkIncomingSyncHash();
    });

    window.addEventListener("storage", (event) => {
      if (event.key === CONFIG.STORAGE_KEY && typeof event.newValue === "string") {
        if (store.reloadFromStorageString(event.newValue)) {
          if (swipe) swipe.cancelPendingSwipe();
          ui.cancelCardTransition();
          ui.hideUndoBar();
          ui.renderMainCard(false);
          if (!dom.progressPanel.hidden) ui.renderProgressPanel();
          if (!dom.managerPanel.hidden) ui.renderManagerList();
        }
      } else if (event.key === CONFIG.THEME_KEY) {
        const savedTheme = event.newValue;
        ui.applyTheme(
          savedTheme === "dark" || savedTheme === "light" ? savedTheme : ui.getSystemTheme()
        );
      }
    });
  }

  // =========================================================================
  // Bootstrap
  // =========================================================================
  ui.initTheme();
  store.promoteDueDeferredChallenges(false);
  ui.syncPrefsUI();
  bindEvents();

  swipe.init({
    onBeforeSwipe: () => {
      ui.cancelCardTransition();
    },
    onCompleteSwipe: (direction, undoMessage, undoSnapshot) => {
      if (direction === "right") {
        store.completeCurrentCard();
      } else {
        store.skipCurrentCard();
      }
      ui.renderMainCard(false, "none");
      ui.showUndoBar(undoMessage, undoSnapshot);
    },
    isCardFlipped: ui.isCardFlipped,
    renderNextCard: ui.renderNextCard,
    clearIntroAnimation: ui.clearIntroAnimation
  });

  ui.renderMainCard(false);
  ui.playIntroAnimationOnce();
  ui.renderGistSyncUI();
  sync.requestPersistentStorage();
  ui.registerServiceWorker();
  sync.checkIncomingSyncHash();
  if (sync.loadGistConfig()) {
    sync.syncWithGist({ pushLocal: false, silent: true });
  }
})();
