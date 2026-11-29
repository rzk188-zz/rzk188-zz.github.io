(() => {
  const walker = document.querySelector('[data-hero-skin-walker]');
  if (!walker) return;

  const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
  const canvas = walker.querySelector('.hero-skin-walker__canvas');
  const faceRight = Math.PI / 2;
  const faceLeft = -Math.PI / 2;
  let viewer = null;
  let routeAnimation = null;
  let resizeFrame = 0;
  let facingFrame = 0;

  function smoothStep(value) {
    return value * value * (3 - 2 * value);
  }

  function facingAt(progress) {
    if (progress < 0.475) return faceRight;

    if (progress < 0.525) {
      const turn = smoothStep((progress - 0.475) / 0.05);
      return faceRight + (faceLeft - faceRight) * turn;
    }

    if (progress < 0.975) return faceLeft;

    const turn = smoothStep((progress - 0.975) / 0.025);
    return faceLeft + (faceRight - faceLeft) * turn;
  }

  function updateFacing() {
    if (!viewer) {
      facingFrame = 0;
      return;
    }

    if (!routeAnimation) {
      routeAnimation = walker.getAnimations().find(
        (animation) => animation.animationName === 'hero-skin-route',
      ) || null;
    }

    const progress = routeAnimation?.effect?.getComputedTiming().progress;
    viewer.playerObject.rotation.y = typeof progress === 'number'
      ? facingAt(progress)
      : faceRight;
    facingFrame = window.requestAnimationFrame(updateFacing);
  }

  function resizeViewer() {
    if (!viewer || resizeFrame) return;

    resizeFrame = window.requestAnimationFrame(() => {
      resizeFrame = 0;
      if (!viewer) return;

      const bounds = walker.getBoundingClientRect();
      viewer.width = Math.max(1, Math.round(bounds.width));
      viewer.height = Math.max(1, Math.round(bounds.height));
    });
  }

  function stopViewer() {
    if (resizeFrame) {
      window.cancelAnimationFrame(resizeFrame);
      resizeFrame = 0;
    }
    if (facingFrame) {
      window.cancelAnimationFrame(facingFrame);
      facingFrame = 0;
    }

    if (viewer) {
      viewer.dispose();
      viewer = null;
    }

    routeAnimation = null;
    walker.classList.remove('is-rendered');
  }

  function startViewer() {
    if (viewer || motionPreference.matches || !window.skinview3d) return;

    const bounds = walker.getBoundingClientRect();

    try {
      const walking = new window.skinview3d.WalkingAnimation();
      const activeViewer = new window.skinview3d.SkinViewer({
        canvas,
        width: Math.max(1, Math.round(bounds.width)),
        height: Math.max(1, Math.round(bounds.height)),
        model: 'slim',
        enableControls: false,
        zoom: 0.82,
        pixelRatio: Math.min(window.devicePixelRatio || 1, 1.5),
        animation: walking,
      });

      activeViewer.animation.speed = 1.65;
      viewer = activeViewer;
      activeViewer.loadSkin('/assets/xianggg_-skin.png', { model: 'slim' })
        .then(() => {
          if (viewer === activeViewer && !motionPreference.matches) {
            walker.classList.add('is-rendered');
            if (!facingFrame) {
              facingFrame = window.requestAnimationFrame(updateFacing);
            }
          }
        })
        .catch((error) => {
          if (viewer === activeViewer) {
            console.warn('Could not load the xianggg_ Minecraft skin:', error);
            stopViewer();
          }
        });
    } catch (error) {
      console.warn('Could not initialize the Minecraft skin viewer:', error);
      stopViewer();
    }
  }

  window.addEventListener('resize', resizeViewer, { passive: true });
  motionPreference.addEventListener('change', (event) => {
    if (event.matches) {
      stopViewer();
    } else {
      startViewer();
    }
  });
  window.addEventListener('pagehide', stopViewer, { once: true });

  startViewer();
})();
