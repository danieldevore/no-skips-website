// NO SKIPS — shared site behavior (vanilla JS, no framework)

document.addEventListener('DOMContentLoaded', function () {
  // Mobile nav toggle
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.querySelector('.main-nav');

  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      nav.classList.toggle('open');
    });

    // Close mobile nav when a link is clicked
    nav.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () {
        nav.classList.remove('open');
      });
    });
  }

  // Home logo wipe: a pinpoint stroke paints the logo black along the mouse
  // path, lingers, then fades back to color. Consecutive samples are joined
  // as round-capped line segments so fast movement stays one smooth ribbon
  // instead of separated dots.
  var homeLogo = document.querySelector('.home-logo');
  if (homeLogo) {
    var blackImg = homeLogo.querySelector('.home-logo-black');
    var wipe = homeLogo.querySelector('.home-logo-wipe');
    var ctx = wipe.getContext('2d');
    var segments = [];
    var lastPoint = null;
    var rafId = null;
    var RADIUS = 3;    // px — pinpoint, tracks the cursor tip
    var HOLD = 1400;   // ms the paint stays fully black
    var FADE = 600;    // ms it takes to fade back to color

    function sizeWipe() {
      var dpr = window.devicePixelRatio || 1;
      var rect = homeLogo.getBoundingClientRect();
      wipe.width = Math.round(rect.width * dpr);
      wipe.height = Math.round(rect.height * dpr);
    }
    sizeWipe();
    window.addEventListener('resize', sizeWipe);

    homeLogo.addEventListener('mousemove', function (e) {
      var rect = homeLogo.getBoundingClientRect();
      var x = e.clientX - rect.left;
      var y = e.clientY - rect.top;
      segments.push({
        x1: lastPoint ? lastPoint.x : x,
        y1: lastPoint ? lastPoint.y : y,
        x2: x,
        y2: y,
        t: performance.now()
      });
      lastPoint = { x: x, y: y };
      if (rafId === null) rafId = requestAnimationFrame(drawWipe);
    });

    // Break the stroke when the cursor leaves, so re-entering doesn't draw
    // a straight line across the jump
    homeLogo.addEventListener('mouseleave', function () {
      lastPoint = null;
    });

    function drawWipe(now) {
      rafId = null;
      var dpr = window.devicePixelRatio || 1;
      var rect = homeLogo.getBoundingClientRect();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, rect.width, rect.height);

      segments = segments.filter(function (s) { return now - s.t < HOLD + FADE; });

      // Paint the trail as one continuous round-capped stroke, oldest first
      ctx.globalCompositeOperation = 'source-over';
      ctx.lineWidth = RADIUS * 2;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      segments.forEach(function (s) {
        var age = now - s.t;
        ctx.globalAlpha = age < HOLD ? 1 : 1 - (age - HOLD) / FADE;
        ctx.beginPath();
        ctx.moveTo(s.x1, s.y1);
        ctx.lineTo(s.x2, s.y2);
        ctx.stroke();
      });
      ctx.globalAlpha = 1;

      // Keep only the black logo where the trail was painted
      if (blackImg.complete && blackImg.naturalWidth) {
        ctx.globalCompositeOperation = 'source-in';
        ctx.drawImage(blackImg, 0, 0, rect.width, rect.height);
        ctx.globalCompositeOperation = 'source-over';
      }

      if (segments.length) rafId = requestAnimationFrame(drawWipe);
    }

    // Phones have no cursor to trigger the wipe, so play one automatic
    // diagonal sweep shortly after load — reuses the same segments/
    // drawWipe pipeline as the mouse-driven version above.
    if (window.matchMedia('(max-width: 640px)').matches) {
      setTimeout(function () {
        var rect = homeLogo.getBoundingClientRect();
        var duration = 700;
        var start = null;
        var last = null;

        function step(now) {
          if (start === null) start = now;
          var t = Math.min((now - start) / duration, 1);
          var x = t * rect.width;
          var y = t * rect.height;
          segments.push({
            x1: last ? last.x : x,
            y1: last ? last.y : y,
            x2: x,
            y2: y,
            t: now
          });
          last = { x: x, y: y };
          if (rafId === null) rafId = requestAnimationFrame(drawWipe);
          if (t < 1) requestAnimationFrame(step);
        }
        requestAnimationFrame(step);
      }, 600);
    }
  }

  // Roster page: clicking an artist expands the detail panel; clicking the
  // active artist again collapses it. Panel content is swapped from this
  // object — photoClass switches to a real <img> when photography arrives.
  var rosterArtists = {
    'daniel-devore': {
      name: 'Daniel DeVore',
      bio: 'Daniel DeVore writes stripped-back, atmospheric songs that sit somewhere between folk confession and quiet devotion — in the lineage of Joshua Slone and Bon Iver, built for close listening.',
      photo: 'assets/photos/daniel-devore.jpg',
      photoClass: 'wheat',
      url: 'artists/daniel-devore.html'
    },
    'adrian-watkins': {
      name: 'Adrian Watkins',
      bio: 'Adrian Watkins is a singer, songwriter, producer, and multi-instrumentalist blending Americana storytelling with perfectly placed vocals.',
      photo: 'assets/photos/adrian-watkins.jpg',
      photoClass: 'lightblue',
      url: 'artists/adrian-watkins.html'
    }
  };

  var rosterPanel = document.querySelector('.roster-panel');
  if (rosterPanel) {
    var items = document.querySelectorAll('.roster-item');
    var photo = rosterPanel.querySelector('.panel-photo');
    var panelName = rosterPanel.querySelector('.panel-name');
    var panelBio = rosterPanel.querySelector('.panel-bio');
    var panelLink = rosterPanel.querySelector('.panel-link');

    items.forEach(function (item) {
      item.addEventListener('click', function () {
        var isActive = item.classList.contains('active');

        items.forEach(function (other) {
          other.classList.remove('active');
          other.setAttribute('aria-expanded', 'false');
        });

        if (isActive) {
          rosterPanel.classList.remove('open');
          return;
        }

        var artist = rosterArtists[item.dataset.artist];
        if (artist.photo) {
          photo.className = 'panel-photo';
          photo.innerHTML = '<img src="' + artist.photo + '" alt="' + artist.name + '">';
        } else {
          photo.className = 'panel-photo ' + artist.photoClass;
          photo.innerHTML = '<span class="photo-caption">Photo</span>';
        }
        panelName.textContent = artist.name;
        panelBio.textContent = artist.bio;
        panelLink.setAttribute('href', artist.url);

        item.classList.add('active');
        item.setAttribute('aria-expanded', 'true');
        rosterPanel.classList.add('open');
      });
    });
  }

  // Highlight active top-level nav link based on current page
  var current = window.location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.main-nav a').forEach(function (link) {
    var href = link.getAttribute('href');
    if (href === current || (current === '' && href === 'index.html')) {
      link.classList.add('active');
    }
  });
});
