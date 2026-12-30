/* ==========================================================================
   Impulskarten — Mobile-First 60/120fps Swipe Gesture Engine
   Classic script IIFE (works on file:// & GitHub Pages PWA, zero ES modules)
   ========================================================================== */

(function () {
  "use strict";

  const NS = (window.Impulskarten = window.Impulskarten || {});

  function readConfigNumber(key, fallback) {
    const cfg = NS.CONFIG;
    return cfg && Number.isFinite(cfg[key]) ? cfg[key] : fallback;
  }

  let dom = null;
  let callbacks = {};
  let initialized = false;
  let isAnimatingSwipe = false;
  let windowListenersAttached = false;

  const timers = {
    stampHold: null,
    swipeComplete: null
  };

  // Active gesture state
  let dragging = false;
  let pointerId = null;
  let hasPointerCapture = false;
  let axisLocked = null;
  let startX = 0;
  let startY = 0;
  let startTime = 0;
  let latestDx = 0;
  let currentX = 0;
  let cachedCardWidth = readConfigNumber("DEFAULT_CARD_WIDTH", 340);
  let activeThreshold = computeAdaptiveThreshold(cachedCardWidth);
  let crossedThreshold = false;
  let lastPreviewDirection = null;
  let lastTiltState = 0; // -1 left, 0 neutral, 1 right
  let rafId = 0;

  // Rolling velocity sample buffer ({ x, t } over last 100ms)
  const velocitySamples = [];

  function resolveDom() {
    if (dom && dom.cardDisplay && dom.cardNext) return dom;
    dom = {
      cardDisplay: document.getElementById("card-display"),
      cardNext: document.getElementById("card-next"),
      cardStamp: document.getElementById("card-stamp"),
      swipeBadgeLeft: document.getElementById("swipe-badge-left"),
      swipeBadgeRight: document.getElementById("swipe-badge-right")
    };
    return dom;
  }

  function prefersReducedMotion() {
    if (NS.utils && typeof NS.utils.prefersReducedMotion === "function") {
      return NS.utils.prefersReducedMotion();
    }
    return Boolean(
      window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches
    );
  }

  function triggerHaptic(ms) {
    if (NS.utils && typeof NS.utils.triggerHaptic === "function") {
      NS.utils.triggerHaptic(ms);
    }
  }

  function cloneDeep(value) {
    if (NS.utils && typeof NS.utils.cloneDeep === "function") {
      return NS.utils.cloneDeep(value);
    }
    return JSON.parse(JSON.stringify(value));
  }

  function playStampThud() {
    if (NS.audio && typeof NS.audio.playStampThud === "function") {
      NS.audio.playStampThud();
    }
  }

  function playPaperSlide() {
    if (NS.audio && typeof NS.audio.playPaperSlide === "function") {
      NS.audio.playPaperSlide();
    }
  }

  function getActiveCard() {
    if (NS.store && typeof NS.store.getActiveCard === "function") {
      return NS.store.getActiveCard();
    }
    return null;
  }

  function canSkipCurrentCard() {
    if (NS.store && typeof NS.store.canSkipCurrentCard === "function") {
      return Boolean(NS.store.canSkipCurrentCard());
    }
    return true;
  }

  function isCardFlipped() {
    return typeof callbacks.isCardFlipped === "function"
      ? Boolean(callbacks.isCardFlipped())
      : false;
  }

  function computeAdaptiveThreshold(width) {
    const defaultCardWidth = readConfigNumber("DEFAULT_CARD_WIDTH", 340);
    const minThreshold = readConfigNumber("SWIPE_THRESHOLD_MIN", 54);
    const maxThreshold = readConfigNumber("SWIPE_THRESHOLD_MAX", 76);
    const ratio = readConfigNumber("SWIPE_THRESHOLD_RATIO", 0.22);
    const safeWidth = width > 0 ? width : defaultCardWidth;
    return Math.min(maxThreshold, Math.max(minThreshold, safeWidth * ratio));
  }

  function attachWindowListeners() {
    if (windowListenersAttached) return;
    windowListenersAttached = true;
    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
    window.addEventListener("pointercancel", handlePointerCancel);
  }

  function detachWindowListeners() {
    if (!windowListenersAttached) return;
    windowListenersAttached = false;
    window.removeEventListener("pointermove", handlePointerMove);
    window.removeEventListener("pointerup", handlePointerUp);
    window.removeEventListener("pointercancel", handlePointerCancel);
  }

  function cancelDragRaf() {
    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  function releaseCaptureIfHeld() {
    if (!hasPointerCapture || pointerId === null) return;
    hasPointerCapture = false;
    const els = resolveDom();
    if (!els.cardDisplay) return;
    try {
      els.cardDisplay.releasePointerCapture(pointerId);
    } catch {
      // Ignore if pointer capture was already released
    }
  }

  function resetDragTracking() {
    cancelDragRaf();
    releaseCaptureIfHeld();
    detachWindowListeners();
    dragging = false;
    pointerId = null;
    axisLocked = null;
    latestDx = 0;
    currentX = 0;
    crossedThreshold = false;
    lastPreviewDirection = null;
    lastTiltState = 0;
    velocitySamples.length = 0;
  }

  function pushVelocitySample(x, t) {
    const velocityWindowMs = readConfigNumber("VELOCITY_WINDOW_MS", 100);
    velocitySamples.push({ x, t });
    const cutoff = t - velocityWindowMs;
    while (velocitySamples.length > 2 && velocitySamples[0].t < cutoff) {
      velocitySamples.shift();
    }
  }

  function computeRollingVelocity(now) {
    if (velocitySamples.length === 0) {
      return { velocity: 0, sampleAge: Infinity };
    }

    const velocityWindowMs = readConfigNumber("VELOCITY_WINDOW_MS", 100);
    const newest = velocitySamples[velocitySamples.length - 1];
    const sampleAge = now - newest.t;

    // Pick the oldest sample still inside the rolling window
    const cutoff = now - velocityWindowMs;
    let oldest = velocitySamples[0];
    for (let i = 0; i < velocitySamples.length; i += 1) {
      if (velocitySamples[i].t >= cutoff) {
        oldest = velocitySamples[i];
        break;
      }
    }

    const dt = newest.t - oldest.t;
    if (dt >= 8) {
      return {
        velocity: (newest.x - oldest.x) / dt,
        sampleAge
      };
    }

    // Fallback over total gesture duration if all samples arrived in < 8ms
    const totalDt = now - startTime;
    if (totalDt >= 8) {
      return {
        velocity: currentX / totalDt,
        sampleAge
      };
    }

    return { velocity: 0, sampleAge };
  }

  function resetSwipeVisuals(instant) {
    const els = resolveDom();
    if (!els.cardDisplay || !els.cardNext) return;

    if (instant) {
      els.cardDisplay.classList.add("no-transition");
      els.cardNext.classList.add("no-transition");
    }

    els.cardDisplay.style.transform = "";
    els.cardDisplay.style.opacity = "";
    els.cardDisplay.classList.remove(
      "is-flying",
      "is-dragging",
      "is-tilting-left",
      "is-tilting-right"
    );

    if (els.cardStamp) {
      els.cardStamp.classList.remove("is-stamped");
    }

    if (instant) {
      // Atomic handoff: force #card-display back on top BEFORE resetting #card-next underneath
      void els.cardDisplay.offsetWidth;
      els.cardNext.style.transform = "";
      els.cardNext.style.opacity = "";
      els.cardNext.classList.remove("is-dragging", "is-promoting");
      void els.cardNext.offsetWidth;
      els.cardDisplay.classList.remove("no-transition");
      els.cardNext.classList.remove("no-transition");
    } else {
      els.cardNext.style.transform = "";
      els.cardNext.style.opacity = "";
      els.cardNext.classList.remove("is-dragging", "is-promoting");
    }

    if (els.swipeBadgeLeft) {
      els.swipeBadgeLeft.style.opacity = "0";
      els.swipeBadgeLeft.style.transform = "scale(0.92)";
    }
    if (els.swipeBadgeRight) {
      els.swipeBadgeRight.style.opacity = "0";
      els.swipeBadgeRight.style.transform = "scale(0.92)";
    }

    lastTiltState = 0;
  }

  function cancelPendingSwipe() {
    window.clearTimeout(timers.stampHold);
    timers.stampHold = null;
    window.clearTimeout(timers.swipeComplete);
    timers.swipeComplete = null;
    resetDragTracking();
    isAnimatingSwipe = false;

    const els = resolveDom();
    if (els.cardDisplay) {
      els.cardDisplay.classList.remove("is-transitioning");
    }
    if (els.cardNext) {
      els.cardNext.style.visibility = "";
    }
    resetSwipeVisuals(true);
  }

  function isAnimating() {
    return isAnimatingSwipe;
  }

  function animateCardAction(direction) {
    const activeCard = getActiveCard();
    if (isAnimatingSwipe || isCardFlipped() || !activeCard) return;
    if (direction === "left" && !canSkipCurrentCard()) return;

    const els = resolveDom();
    if (!els.cardDisplay || !els.cardNext) return;

    resetDragTracking();
    isAnimatingSwipe = true;

    if (typeof callbacks.onBeforeSwipe === "function") {
      callbacks.onBeforeSwipe(direction);
    }

    els.cardDisplay.classList.remove("is-transitioning");
    els.cardNext.style.visibility = "";

    const undoSnapshot = {
      state: cloneDeep(NS.store.getState()),
      activeMode: NS.store.getActiveMode()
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
    if (typeof callbacks.renderNextCard === "function") {
      callbacks.renderNextCard(direction);
    }

    els.cardDisplay.classList.remove("is-undo-entering", "is-dragging");
    els.cardNext.classList.remove("is-dragging");

    const finalizeSwipe = () => {
      try {
        if (typeof callbacks.onCompleteSwipe === "function") {
          callbacks.onCompleteSwipe(direction, undoMessage, undoSnapshot);
        }
      } finally {
        isAnimatingSwipe = false;
      }
    };

    if (prefersReducedMotion()) {
      finalizeSwipe();
      return;
    }

    const startFlyOut = () => {
      window.requestAnimationFrame(() => {
        if (!isAnimatingSwipe) return;

        const flyDistance = Math.max(window.innerWidth * 0.72, 420);
        const sign = direction === "right" ? 1 : -1;

        els.cardDisplay.classList.add("is-flying");
        els.cardDisplay.style.transform = `translate3d(${Math.round(sign * flyDistance)}px, 24px, 0) rotate(${sign * 20}deg)`;
        els.cardDisplay.style.opacity = "0";

        els.cardNext.style.transform = "";
        els.cardNext.style.opacity = "";
        els.cardNext.classList.add("is-promoting");

        const activeBadge =
          direction === "right" ? els.swipeBadgeRight : els.swipeBadgeLeft;
        const inactiveBadge =
          direction === "right" ? els.swipeBadgeLeft : els.swipeBadgeRight;

        if (activeBadge) {
          activeBadge.style.opacity = "1";
          activeBadge.style.transform = "scale(1)";
        }
        if (inactiveBadge) {
          inactiveBadge.style.opacity = "0";
        }

        const flyOutMs = readConfigNumber("FLY_OUT_MS", 240);
        timers.swipeComplete = window.setTimeout(() => {
          timers.swipeComplete = null;
          finalizeSwipe();
        }, flyOutMs);
      });
    };

    if (direction === "right" && els.cardStamp) {
      playStampThud();
      els.cardStamp.textContent =
        activeCard.category === "challenge" ? "Gemacht" : "Reflektiert";
      els.cardStamp.classList.add("is-stamped");
      const stampHoldMs = readConfigNumber("STAMP_HOLD_MS", 165);
      timers.stampHold = window.setTimeout(() => {
        timers.stampHold = null;
        playPaperSlide();
        startFlyOut();
      }, stampHoldMs);
    } else {
      playPaperSlide();
      startFlyOut();
    }
  }

  function renderDragFrame() {
    rafId = 0;
    if (!dragging || axisLocked !== "x") return;

    const els = resolveDom();
    if (!els.cardDisplay || !els.cardNext) return;

    const rawDx = latestDx;
    const allowLeft = canSkipCurrentCard();

    // Gentle tactile rubber-band resistance when left-skip is locked for today
    if (rawDx < 0 && !allowLeft) {
      const clampedDx = Math.max(-24, rawDx * 0.18);
      const rotation = clampedDx * 0.08;
      els.cardDisplay.style.transform = `translate3d(${clampedDx.toFixed(1)}px, 0px, 0) rotate(${rotation.toFixed(2)}deg)`;
      els.cardNext.style.transform = "";
      els.cardNext.style.opacity = "";
      if (lastTiltState !== 0) {
        lastTiltState = 0;
        els.cardDisplay.classList.remove("is-tilting-left", "is-tilting-right");
      }
      if (els.swipeBadgeLeft) els.swipeBadgeLeft.style.opacity = "0";
      if (els.swipeBadgeRight) els.swipeBadgeRight.style.opacity = "0";
      return;
    }

    const dx = rawDx;
    const dir = dx < 0 ? "left" : "right";
    if (dir !== lastPreviewDirection) {
      lastPreviewDirection = dir;
      if (typeof callbacks.renderNextCard === "function") {
        callbacks.renderNextCard(dir);
      }
    }

    const ratio = Math.min(1, Math.abs(dx) / activeThreshold);

    if (ratio >= 1 && !crossedThreshold) {
      crossedThreshold = true;
      triggerHaptic(8);
    } else if (ratio < 0.85 && crossedThreshold) {
      crossedThreshold = false;
    }

    const rotation = Math.max(-20, Math.min(20, dx * 0.11));
    const arcY = Math.min(16, Math.abs(dx) * 0.055);
    els.cardDisplay.style.transform = `translate3d(${dx.toFixed(1)}px, ${arcY.toFixed(1)}px, 0) rotate(${rotation.toFixed(2)}deg)`;

    const nextY = 3 * (1 - ratio);
    const nextScale = 0.99 + ratio * 0.01;
    const nextOpacity = 0.96 + ratio * 0.04;
    els.cardNext.style.transform = `translate3d(0, ${nextY.toFixed(2)}px, 0) scale(${nextScale.toFixed(4)})`;
    els.cardNext.style.opacity = nextOpacity.toFixed(3);

    const badgeScale = (0.92 + ratio * 0.08).toFixed(3);
    if (dx > 14) {
      if (lastTiltState !== 1) {
        lastTiltState = 1;
        els.cardDisplay.classList.add("is-tilting-right");
        els.cardDisplay.classList.remove("is-tilting-left");
        if (els.swipeBadgeLeft) els.swipeBadgeLeft.style.opacity = "0";
      }
      if (els.swipeBadgeRight) {
        els.swipeBadgeRight.style.opacity = ratio.toFixed(3);
        els.swipeBadgeRight.style.transform = `scale(${badgeScale})`;
      }
    } else if (dx < -14) {
      if (lastTiltState !== -1) {
        lastTiltState = -1;
        els.cardDisplay.classList.add("is-tilting-left");
        els.cardDisplay.classList.remove("is-tilting-right");
        if (els.swipeBadgeRight) els.swipeBadgeRight.style.opacity = "0";
      }
      if (els.swipeBadgeLeft) {
        els.swipeBadgeLeft.style.opacity = ratio.toFixed(3);
        els.swipeBadgeLeft.style.transform = `scale(${badgeScale})`;
      }
    } else if (lastTiltState !== 0) {
      lastTiltState = 0;
      els.cardDisplay.classList.remove("is-tilting-left", "is-tilting-right");
      if (els.swipeBadgeLeft) els.swipeBadgeLeft.style.opacity = "0";
      if (els.swipeBadgeRight) els.swipeBadgeRight.style.opacity = "0";
    }
  }

  function handlePointerDown(event) {
    if (typeof callbacks.clearIntroAnimation === "function") {
      callbacks.clearIntroAnimation();
    }

    // Ignore non-primary touches (multi-touch safety) & secondary mouse buttons
    if (event.isPrimary === false) return;
    if (event.button && event.button !== 0) return;
    if (isAnimatingSwipe || isCardFlipped() || !getActiveCard()) return;

    // Ignore touches starting on interactive controls
    if (
      event.target &&
      typeof event.target.closest === "function" &&
      event.target.closest("button, textarea, input, select")
    ) {
      return;
    }

    const els = resolveDom();
    if (!els.cardDisplay) return;

    if (dragging) {
      resetDragTracking();
      resetSwipeVisuals(true);
    }

    // Cache cardWidth once on pointerdown -> ZERO layout reads in pointermove
    const defaultCardWidth = readConfigNumber("DEFAULT_CARD_WIDTH", 340);
    const measuredWidth = els.cardDisplay.offsetWidth;
    cachedCardWidth = measuredWidth > 0 ? measuredWidth : defaultCardWidth;
    activeThreshold = computeAdaptiveThreshold(cachedCardWidth);

    startX = event.clientX;
    startY = event.clientY;
    startTime = performance.now();
    latestDx = 0;
    currentX = 0;
    dragging = true;
    crossedThreshold = false;
    axisLocked = null;
    lastPreviewDirection = null;
    lastTiltState = 0;
    pointerId = event.pointerId;
    hasPointerCapture = false;

    velocitySamples.length = 0;
    velocitySamples.push({ x: startX, t: startTime });

    els.cardDisplay.classList.remove("is-undo-entering");
    attachWindowListeners();
  }

  function handleTouchMove(event) {
    if (dragging && axisLocked === "x" && !isCardFlipped() && event.cancelable) {
      event.preventDefault();
    }
  }

  function handlePointerMove(event) {
    if (!dragging || event.pointerId !== pointerId) return;

    const now = performance.now();
    const dx = event.clientX - startX;
    const dy = event.clientY - startY;
    const absDx = Math.abs(dx);
    const absDy = Math.abs(dy);

    if (!axisLocked) {
      const axisLockPx = readConfigNumber("AXIS_LOCK_PX", 5);
      const diagonalRatio = readConfigNumber("DIAGONAL_RATIO", 0.6);
      const verticalAbortPx = readConfigNumber("VERTICAL_ABORT_PX", 28);
      const verticalAbortRatio = readConfigNumber("VERTICAL_ABORT_RATIO", 2.2);

      if (absDx >= axisLockPx && absDx >= absDy * diagonalRatio) {
        axisLocked = "x";
        const els = resolveDom();
        if (els.cardDisplay) {
          els.cardDisplay.classList.add("is-dragging");
          try {
            els.cardDisplay.setPointerCapture(pointerId);
            hasPointerCapture = true;
          } catch {
            hasPointerCapture = false;
          }
        }
        if (els.cardNext) {
          els.cardNext.classList.add("is-dragging");
        }
      } else if (absDy >= verticalAbortPx && absDy > absDx * verticalAbortRatio) {
        resetDragTracking();
        return;
      } else {
        return;
      }
    }

    pushVelocitySample(event.clientX, now);
    latestDx = dx;
    currentX = dx;

    if (!rafId) {
      rafId = window.requestAnimationFrame(renderDragFrame);
    }
  }

  function finishActiveGesture(event) {
    if (!dragging || event.pointerId !== pointerId) return;

    const wasHorizontal = axisLocked === "x";
    const finalDx = currentX;
    const now = performance.now();
    const { velocity, sampleAge } = computeRollingVelocity(now);

    resetDragTracking();

    if (!wasHorizontal) {
      resetSwipeVisuals(false);
      return;
    }

    const flickMaxAgeMs = readConfigNumber("FLICK_MAX_AGE_MS", 120);
    const flickMinDistance = readConfigNumber("FLICK_MIN_DISTANCE", 28);
    const flickMinVelocity = readConfigNumber("FLICK_MIN_VELOCITY", 0.32);

    const isRecentMove = sampleAge < flickMaxAgeMs;
    const isFlickRight =
      isRecentMove &&
      finalDx >= flickMinDistance &&
      velocity >= flickMinVelocity;
    const isFlickLeft =
      isRecentMove &&
      finalDx <= -flickMinDistance &&
      velocity <= -flickMinVelocity;

    if (finalDx >= activeThreshold || isFlickRight) {
      animateCardAction("right");
    } else if (canSkipCurrentCard() && (finalDx <= -activeThreshold || isFlickLeft)) {
      animateCardAction("left");
    } else {
      resetSwipeVisuals(false);
    }
  }

  function handlePointerCancel(event) {
    finishActiveGesture(event);
  }

  function handlePointerUp(event) {
    finishActiveGesture(event);
  }

  function init(cbs) {
    callbacks = cbs || {};
    const els = resolveDom();
    if (!els.cardDisplay || initialized) return;

    initialized = true;
    els.cardDisplay.addEventListener("pointerdown", handlePointerDown);
    els.cardDisplay.addEventListener("touchmove", handleTouchMove, { passive: false });
  }

  NS.swipe = {
    init,
    animateCardAction,
    resetSwipeVisuals,
    cancelPendingSwipe,
    isAnimating
  };
})();
