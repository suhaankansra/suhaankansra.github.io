(function () {
  'use strict';

  /* Mobile navigation */
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('site-nav');
  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    });
    nav.addEventListener('click', function (event) {
      if (event.target && event.target.tagName === 'A') {
        nav.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
        toggle.setAttribute('aria-label', 'Open menu');
      }
    });
  }

  /* Swipe demo */
  var card = document.getElementById('demo-card');
  var stack = document.getElementById('demo-stack');
  var hint = document.getElementById('demo-hint');
  var counter = document.getElementById('demo-reviewed');
  var resetBtn = document.getElementById('demo-reset');
  if (!card || !stack || !hint || !counter) return;

  var photos = [
    { src: 'assets/demo/coffee.jpg', alt: 'Demo photo: a cup of coffee and a croissant on a table' },
    { src: 'assets/demo/hike.jpg', alt: 'Demo photo: two hikers on a coastal path' },
    { src: 'assets/demo/dog.jpg', alt: 'Demo photo: a dog on a walk' },
    { src: 'assets/demo/city.jpg', alt: 'Demo photo: a city street' },
  ];
  var img = card.querySelector('img');
  var overlays = {
    keep: card.querySelector('.overlay-keep'),
    delete: card.querySelector('.overlay-delete'),
    favourite: card.querySelector('.overlay-fav'),
    later: card.querySelector('.overlay-later'),
  };
  var labels = {
    keep: 'Right to keep. In the app, this photo stays.',
    delete: 'Left to delete. In the app, it would wait in your review queue.',
    favourite: 'Up to favourite. Favourites are protected from deletion.',
    later: 'Down for later. Decide another time.',
  };
  var THRESHOLD = 96;
  var index = 0;
  var reviewed = 0;
  var busy = false;
  var dragging = false;
  var startX = 0;
  var startY = 0;
  var dx = 0;
  var dy = 0;
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function setPhoto(i) {
    var photo = photos[i % photos.length];
    img.src = photo.src;
    img.alt = '';
    card.setAttribute('aria-label', photo.alt);
  }

  function resetCard() {
    dx = 0;
    dy = 0;
    card.style.transition = 'none';
    card.style.transform = 'translate(0px, 0px) rotate(0deg)';
    Object.keys(overlays).forEach(function (key) {
      if (overlays[key]) overlays[key].style.opacity = '0';
    });
    /* Force a reflow so the next transition starts from the reset position. */
    void card.offsetWidth;
    card.style.transition = '';
  }

  function updateOverlays() {
    var horizontal = Math.abs(dx) > Math.abs(dy);
    var progress = horizontal
      ? Math.min(1, Math.abs(dx) / THRESHOLD)
      : Math.min(1, Math.abs(dy) / THRESHOLD);
    var opacity = progress.toFixed(2);
    Object.keys(overlays).forEach(function (key) {
      if (overlays[key]) overlays[key].style.opacity = '0';
    });
    if (progress <= 0.05) return;
    if (horizontal) {
      var key = dx > 0 ? 'keep' : 'delete';
      if (overlays[key]) overlays[key].style.opacity = opacity;
    } else {
      var vkey = dy < 0 ? 'favourite' : 'later';
      if (overlays[vkey]) overlays[vkey].style.opacity = opacity;
    }
  }

  function flyOut(action) {
    if (busy) return;
    busy = true;
    var distance = 620;
    var tx = 0;
    var ty = 0;
    var rotate = 0;
    if (action === 'keep') {
      tx = distance;
      rotate = 14;
    } else if (action === 'delete') {
      tx = -distance;
      rotate = -14;
    } else if (action === 'favourite') {
      ty = -distance;
    } else {
      ty = distance;
    }
    card.style.transition = 'transform ' + (reduceMotion ? 10 : 240) + 'ms ease-out, opacity ' + (reduceMotion ? 10 : 240) + 'ms ease-out';
    card.style.transform = 'translate(' + tx + 'px, ' + ty + 'px) rotate(' + rotate + 'deg)';
    card.style.opacity = '0';
    hint.textContent = labels[action] || '';
    reviewed += 1;
    counter.textContent = String(reviewed);
    window.setTimeout(function () {
      index += 1;
      setPhoto(index);
      card.style.transition = 'none';
      card.style.opacity = '1';
      resetCard();
      busy = false;
    }, reduceMotion ? 30 : 250);
  }

  function onPointerDown(event) {
    if (busy) return;
    if (event.button !== undefined && event.button !== 0) return;
    dragging = true;
    startX = event.clientX;
    startY = event.clientY;
    dx = 0;
    dy = 0;
    card.style.transition = 'none';
    if (card.setPointerCapture) {
      try {
        card.setPointerCapture(event.pointerId);
      } catch (e) {
        /* ignore */
      }
    }
  }

  function onPointerMove(event) {
    if (!dragging || busy) return;
    dx = event.clientX - startX;
    dy = event.clientY - startY;
    var rotate = Math.max(-10, Math.min(10, dx / 18));
    card.style.transform = 'translate(' + dx + 'px, ' + dy + 'px) rotate(' + rotate + 'deg)';
    updateOverlays();
  }

  function onPointerUp() {
    if (!dragging) return;
    dragging = false;
    var horizontal = Math.abs(dx) > Math.abs(dy);
    if (horizontal && Math.abs(dx) > THRESHOLD) {
      flyOut(dx > 0 ? 'keep' : 'delete');
    } else if (!horizontal && Math.abs(dy) > THRESHOLD) {
      flyOut(dy < 0 ? 'favourite' : 'later');
    } else {
      card.style.transition = 'transform ' + (reduceMotion ? 10 : 220) + 'ms cubic-bezier(0.2, 0.9, 0.3, 1.2)';
      card.style.transform = 'translate(0px, 0px) rotate(0deg)';
      Object.keys(overlays).forEach(function (key) {
        if (overlays[key]) overlays[key].style.opacity = '0';
      });
      dx = 0;
      dy = 0;
    }
  }

  card.addEventListener('pointerdown', onPointerDown);
  card.addEventListener('pointermove', onPointerMove);
  card.addEventListener('pointerup', onPointerUp);
  card.addEventListener('pointercancel', onPointerUp);
  card.addEventListener('dragstart', function (event) {
    event.preventDefault();
  });

  card.addEventListener('keydown', function (event) {
    var map = {
      ArrowLeft: 'delete',
      ArrowRight: 'keep',
      ArrowUp: 'favourite',
      ArrowDown: 'later',
    };
    if (map[event.key]) {
      event.preventDefault();
      flyOut(map[event.key]);
    }
  });

  document.querySelectorAll('[data-demo]').forEach(function (button) {
    button.addEventListener('click', function () {
      flyOut(button.getAttribute('data-demo'));
    });
  });

  if (resetBtn) {
    resetBtn.addEventListener('click', function () {
      if (busy) return;
      index = 0;
      reviewed = 0;
      counter.textContent = '0';
      setPhoto(0);
      resetCard();
      hint.textContent = 'Drag the card, or use the buttons.';
    });
  }

  setPhoto(0);
  resetCard();
})();
