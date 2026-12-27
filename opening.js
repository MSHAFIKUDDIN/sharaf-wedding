/* ==========================================================================
   OPENING INVITATION CONTROLLER
   Hydrates cover, invitation card & footer text; opens doors & starts music.
   ========================================================================== */

window.WeddingApp = window.WeddingApp || {};

window.WeddingApp.opening = (function () {
  let screen = null;
  let stage = null;
  let openBtn = null;
  let sealBtn = null;
  let replayBtn = null;
  let isOpened = false;
  let finishTimer = null;

  function setText(id, value) {
    const el = document.getElementById(id);
    if (el && typeof value === 'string') {
      el.textContent = value;
    }
  }

  function hydrateContent() {
    const { couple, opening, invitationCard, footer } = window.WeddingApp.config;

    // Opening Cover
    setText('couple-first', couple.groomName);
    setText('couple-second', couple.brideName);
    setText('opening-monogram', couple.monogram);
    setText('opening-bismillah', opening.bismillah);
    setText('opening-blessing', opening.blessing);
    setText('opening-date-city', opening.dateAndCity);
    setText('open-btn-label', opening.tapPrompt || 'Tap to Open');

    // Invitation Card Slide (Second Page: Wedding Page)
    if (invitationCard) {
      setText('invite-eyebrow', invitationCard.eyebrow);
      setText('invite-title', invitationCard.title);
      setText('invite-prelude', invitationCard.prelude);
    }
    setText('invite-groom-name', couple.groomName);
    setText('invite-groom-parents-label', couple.groomParentsLabel);
    setText('invite-groom-parents', couple.groomParents);
    setText('invite-bride-name', couple.brideName);
    setText('invite-bride-parents-label', couple.brideParentsLabel);
    setText('invite-bride-parents', couple.brideParents);

    // Footer
    if (footer) {
      setText('footer-dua', footer.dua);
      setText('footer-names', `${couple.groomName} & ${couple.brideName}`);
      setText('footer-date', footer.dateLine);
    }

    document.title = `${couple.groomName} & ${couple.brideName} — Nikah & Reception Invitation`;
  }

  function openInvitation() {
    if (isOpened || !screen) return;
    isOpened = true;

    if (window.WeddingApp.particles) {
      window.WeddingApp.particles.burst();
    }

    // Begin Nasheed music immediately upon user tap
    if (window.WeddingApp.audio) {
      window.WeddingApp.audio.play({ userInitiated: false });
    }

    screen.classList.add('is-opening');
    document.body.classList.add('is-stage-active');

    if (stage) {
      stage.classList.add('is-revealed');
      stage.setAttribute('aria-hidden', 'false');
    }

    window.clearTimeout(finishTimer);
    finishTimer = window.setTimeout(() => {
      screen.classList.add('is-opened');
      screen.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('is-invitation-locked');
    }, 1100);
  }

  function replayOpening() {
    if (!screen) return;
    window.clearTimeout(finishTimer);
    isOpened = false;

    document.body.classList.add('is-invitation-locked');
    document.body.classList.remove('is-stage-active');
    window.scrollTo({ top: 0, behavior: 'auto' });

    if (stage) {
      stage.classList.remove('is-revealed');
      stage.setAttribute('aria-hidden', 'true');
    }

    screen.setAttribute('aria-hidden', 'false');
    screen.classList.remove('is-opened');

    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        screen.classList.remove('is-opening');
      });
    });
  }

  function init() {
    hydrateContent();

    screen = document.getElementById('opening-screen');
    stage = document.getElementById('invitation-stage');
    openBtn = document.getElementById('open-invitation-btn');
    const skipBtn = document.getElementById('skip-opening-btn');
    replayBtn = document.getElementById('replay-opening-btn');

    if (openBtn) openBtn.addEventListener('click', openInvitation);
    if (skipBtn) skipBtn.addEventListener('click', openInvitation);
    if (replayBtn) replayBtn.addEventListener('click', replayOpening);

    initAllSlidesMotion();
    initMobile3DMotion();
    init3DScrollTransitions();
    initSlideProgressNav();
  }

  function initSlideProgressNav() {
    const links = document.querySelectorAll('.slide-progress-link');
    if (!links.length || !('IntersectionObserver' in window)) return;

    const setActive = (id) => {
      links.forEach((link) => {
        link.classList.toggle('is-active', link.dataset.slide === id);
      });
    };

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActive(entry.target.id);
          }
        });
      },
      { threshold: 0.45 }
    );

    links.forEach((link) => {
      const target = document.getElementById(link.dataset.slide);
      if (target) observer.observe(target);
    });
  }

  function initMobile3DMotion() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const isTouch =
      window.matchMedia('(hover: none)').matches || 'ontouchstart' in window;
    if (!isTouch) return;

    const cards = Array.from(
      document.querySelectorAll(
        '.royal-invite-arch, .venue-card, .venue-map-card, .scratch-heart-wrap, .celebration-card, .countdown-tile'
      )
    );
    if (!cards.length) return;

    let gyroGamma = 0;
    let gyroBeta = 0;
    let hasGyro = false;
    let ticking = false;

    function applyMobileTilt() {
      ticking = false;
      const vh = window.innerHeight || 800;

      cards.forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.bottom < 0 || rect.top > vh) return;

        // Viewport center offset (-0.5 to 0.5) for smooth scroll-linked 3D depth
        const centerOffset = (rect.top + rect.height / 2) / vh - 0.5;
        const scrollTiltX = -centerOffset * 7;

        const tiltX = hasGyro
          ? Math.max(-7, Math.min(7, (gyroBeta - 45) * 0.16 + scrollTiltX * 0.5))
          : scrollTiltX;
        const tiltY = hasGyro
          ? Math.max(-7, Math.min(7, gyroGamma * 0.22))
          : 0;

        el.style.setProperty('--tilt-x', `${tiltX.toFixed(2)}deg`);
        el.style.setProperty('--tilt-y', `${tiltY.toFixed(2)}deg`);
        el.style.setProperty('--shift-x', `${(tiltY * 0.9).toFixed(1)}px`);
        el.style.setProperty('--shift-y', `${(tiltX * -0.7).toFixed(1)}px`);
      });
    }

    function requestUpdate() {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(applyMobileTilt);
    }

    window.addEventListener(
      'deviceorientation',
      (e) => {
        if (typeof e.gamma === 'number' && typeof e.beta === 'number') {
          hasGyro = true;
          gyroGamma = e.gamma;
          gyroBeta = e.beta;
          requestUpdate();
        }
      },
      { passive: true }
    );

    window.addEventListener('scroll', requestUpdate, { passive: true });
    requestUpdate();
  }

  function init3DScrollTransitions() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (!('IntersectionObserver' in window)) return;

    const cards = document.querySelectorAll(
      '.venue-card, .venue-map-card, .scratch-heart-wrap, .celebration-card, .countdown-tile'
    );
    if (!cards.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-3d-enter');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.16 }
    );

    cards.forEach((card) => observer.observe(card));
  }

  function initAllSlidesMotion() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const objectGroups = [
      { selectors: '.royal-invite-arch', tiltStrength: 9, shiftStrength: 8 },
      { selectors: '.venue-card, .venue-map-card', tiltStrength: 7, shiftStrength: 7 },
      { selectors: '.scratch-heart-wrap', tiltStrength: 8, shiftStrength: 8 },
      { selectors: '.celebration-card', tiltStrength: 7, shiftStrength: 8 },
      { selectors: '.countdown-tile', tiltStrength: 9, shiftStrength: 6 },
    ];

    objectGroups.forEach(({ selectors, tiltStrength, shiftStrength }) => {
      document.querySelectorAll(selectors).forEach((el) => {
        let shakeTimer = null;

        el.addEventListener('pointermove', (e) => {
          if (e.pointerType === 'touch') return;
          const rect = el.getBoundingClientRect();
          const nx = (e.clientX - rect.left) / rect.width - 0.5;
          const ny = (e.clientY - rect.top) / rect.height - 0.5;

          el.style.setProperty('--tilt-x', `${(-ny * tiltStrength).toFixed(2)}deg`);
          el.style.setProperty('--tilt-y', `${(nx * tiltStrength).toFixed(2)}deg`);
          el.style.setProperty('--shift-x', `${(nx * shiftStrength).toFixed(1)}px`);
          el.style.setProperty('--shift-y', `${(ny * shiftStrength).toFixed(1)}px`);
          el.style.setProperty('--glare-x', `${(50 + nx * 36).toFixed(1)}%`);
          el.style.setProperty('--glare-y', `${(20 + ny * 28).toFixed(1)}%`);
          el.classList.add('is-pointer-active');

          window.clearTimeout(shakeTimer);
          shakeTimer = window.setTimeout(() => {
            el.classList.remove('is-pointer-active');
          }, 550);
        });

        el.addEventListener('pointerleave', () => {
          window.clearTimeout(shakeTimer);
          el.style.setProperty('--tilt-x', '0deg');
          el.style.setProperty('--tilt-y', '0deg');
          el.style.setProperty('--shift-x', '0px');
          el.style.setProperty('--shift-y', '0px');
          el.style.setProperty('--glare-x', '50%');
          el.style.setProperty('--glare-y', '16%');
          el.classList.remove('is-pointer-active');
        });
      });
    });
  }

  return { init, openInvitation, replayOpening };
})();
