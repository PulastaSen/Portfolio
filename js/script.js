const header = document.querySelector('.site-header');
const headerInner = document.querySelector('.header-inner');
const menuToggle = document.querySelector('.menu-toggle');
const navMenu = document.querySelector('#nav-menu');
const navLinks = [...document.querySelectorAll('.nav-menu a')];
const supportsPopover = Object.hasOwn(HTMLElement.prototype, 'popover');

/* =========================================================
   Header Scroll State & Responsive Navigation Layout
   ========================================================= */
const updateHeaderScroll = () => {
  header?.classList.toggle('scrolled', window.scrollY > 20);
};
window.addEventListener('scroll', updateHeaderScroll, { passive: true });
updateHeaderScroll();

let lastMeasuredWidth = 0;

function syncNavLayout() {
  if (!header || !headerInner || !navMenu || !menuToggle) return;
  const currentWidth = headerInner.clientWidth;
  const wasWide = header.classList.contains('is-wide');
  if (!wasWide && currentWidth <= lastMeasuredWidth && lastMeasuredWidth !== 0) {
    return;
  }
  lastMeasuredWidth = currentWidth;

  const wasOpen = supportsPopover
    ? navMenu.matches(':popover-open')
    : navMenu.classList.contains(':popover-open');

  header.classList.add('is-measuring');
  header.classList.add('is-wide');
  navMenu.removeAttribute('popover');

  const fitsInline = headerInner.scrollWidth <= headerInner.clientWidth + 1;

  if (fitsInline) {
    header.classList.add('is-wide');
    navMenu.classList.remove(':popover-open');
    menuToggle.setAttribute('aria-expanded', 'false');
  } else {
    header.classList.remove('is-wide');
    navMenu.setAttribute('popover', 'auto');
    if (wasOpen) {
      if (supportsPopover) {
        try { navMenu.showPopover(); } catch { /* ignore if disconnected */ }
      } else {
        navMenu.classList.add(':popover-open');
      }
      menuToggle.setAttribute('aria-expanded', 'true');
    } else {
      menuToggle.setAttribute('aria-expanded', 'false');
    }
  }

  requestAnimationFrame(() => {
    header.classList.remove('is-measuring');
  });
}

if (header && navMenu) {
  const ro = new ResizeObserver(() => syncNavLayout());
  ro.observe(header);
  ro.observe(navMenu);
  syncNavLayout();
}

if (navMenu && menuToggle) {
  if (supportsPopover) {
    navMenu.addEventListener('toggle', (event) => {
      menuToggle.setAttribute('aria-expanded', String(event.newState === 'open'));
    });
  } else {
    menuToggle.addEventListener('click', () => {
      const open = navMenu.classList.toggle(':popover-open');
      menuToggle.setAttribute('aria-expanded', String(open));
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && navMenu.classList.contains(':popover-open')) {
        navMenu.classList.remove(':popover-open');
        menuToggle.setAttribute('aria-expanded', 'false');
        menuToggle.focus();
      }
    });
  }

  navLinks.forEach((link) => {
    link.addEventListener('click', () => {
      if (header?.classList.contains('is-wide')) return;
      if (supportsPopover && navMenu.matches(':popover-open')) {
        navMenu.hidePopover();
      } else {
        navMenu.classList.remove(':popover-open');
        menuToggle.setAttribute('aria-expanded', 'false');
      }
    });
  });
}

/* =========================================================
   Scrollspy (CSS scroll-target-group + IntersectionObserver)
   ========================================================= */
const supportsScrollTargetGroup = CSS.supports('scroll-target-group: auto');

if (supportsScrollTargetGroup) {
  const syncAriaCurrent = () => {
    const currentLink = document.querySelector('.nav-menu a:target-current');
    navLinks.forEach((link) => {
      link.setAttribute('aria-current', link === currentLink ? 'true' : 'false');
    });
  };
  syncAriaCurrent();
  document.addEventListener('scrollend', syncAriaCurrent);
} else {
  const sections = [...document.querySelectorAll('main section[id]')];
  const spyObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const id = entry.target.getAttribute('id');
        navLinks.forEach((link) => {
          const isActive = link.getAttribute('href') === `#${id}`;
          link.classList.toggle('target-current', isActive);
          link.setAttribute('aria-current', String(isActive));
        });
      });
    },
    { rootMargin: '-40% 0px -50% 0px', threshold: 0 }
  );
  sections.forEach((section) => spyObserver.observe(section));
}

/* =========================================================
   Scroll Progress Fallback & Scroll Reveal
   ========================================================= */
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const progressBar = document.querySelector('.scroll-progress');

if (progressBar && !CSS.supports('animation-timeline: scroll()')) {
  const updateProgress = () => {
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    const ratio = maxScroll > 0 ? Math.min(1, Math.max(0, window.scrollY / maxScroll)) : 0;
    progressBar.style.transform = `scaleX(${ratio})`;
  };
  window.addEventListener('scroll', updateProgress, { passive: true });
  updateProgress();
}

const revealElements = [...document.querySelectorAll('.reveal')];
if (prefersReducedMotion || !('IntersectionObserver' in window)) {
  revealElements.forEach((el) => el.classList.add('visible'));
} else {
  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          revealObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.08, rootMargin: '0px 0px -24px 0px' }
  );
  revealElements.forEach((el) => revealObserver.observe(el));
}

/* =========================================================
   Skills Category Filter
   ========================================================= */
const filterButtons = [...document.querySelectorAll('[data-skill-filter]')];
const skillGroups = [...document.querySelectorAll('.skill-group[data-category]')];

filterButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const filter = btn.dataset.skillFilter;
    filterButtons.forEach((item) => {
      const active = item === btn;
      item.classList.toggle('is-active', active);
      item.setAttribute('aria-pressed', String(active));
    });
    skillGroups.forEach((group) => {
      const match = filter === 'all' || group.dataset.category === filter;
      group.classList.toggle('is-dimmed', !match);
    });
  });
});

/* =========================================================
   Native Modal Dialogs (Project Details, Lightbox, CV)
   ========================================================= */
function enableLightDismissFallback(dialog) {
  if ('closedBy' in HTMLDialogElement.prototype) return;
  dialog.addEventListener('click', (event) => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    const inside =
      rect.top <= event.clientY &&
      event.clientY <= rect.top + rect.height &&
      rect.left <= event.clientX &&
      event.clientX <= rect.left + rect.width;
    if (!inside) dialog.close();
  });
}

document.querySelectorAll('dialog.editorial-dialog').forEach((dialog) => {
  enableLightDismissFallback(dialog);
  dialog.querySelectorAll('[data-close-dialog]').forEach((closeBtn) => {
    closeBtn.addEventListener('click', () => dialog.close());
  });
});

// Project architecture modal
const PROJECT_DETAILS = {
  motoassist: {
    type: '01 / FEATURED — MOTORCYCLE ROADSIDE ASSISTANCE PLATFORM',
    title: 'MotoAssist',
    desc: 'MotoAssist is a motorcycle roadside assistance and emergency support platform designed to help riders access roadside services, mechanical assistance and emergency support across highway corridors and mountain routes.',
    features: [
      'One-tap Emergency SOS workflow with direct 112, 108, and 100 official emergency dial access',
      'GPS and manual location-based discovery for nearby mechanics, workshops, fuel, puncture, and towing',
      'Interactive Leaflet map integration and real-time Socket.IO dispatch status tracking',
      'Rider safety features including Medical ID, Safety Circle, Pre-Ride Check, Road Hazards, and offline PWA shell',
    ],
    stack: ['React 19', 'TypeScript', 'Vite PWA', 'Tailwind CSS', 'Leaflet', 'Node.js', 'Express', 'Socket.IO', 'MongoDB'],
    liveUrl: 'https://pulastasen.github.io/BIKER/',
    repoUrl: 'https://github.com/PulastaSen/BIKER',
  },
};

const projectDialog = document.getElementById('project-dialog');
if (projectDialog) {
  const typeEl = document.getElementById('project-dialog-type');
  const titleEl = document.getElementById('project-dialog-title');
  const descEl = document.getElementById('project-dialog-desc');
  const featuresEl = document.getElementById('project-dialog-features');
  const stackEl = document.getElementById('project-dialog-stack');
  const liveEl = document.getElementById('project-dialog-live');
  const repoEl = document.getElementById('project-dialog-repo');

  document.querySelectorAll('[data-project-modal]').forEach((trigger) => {
    trigger.addEventListener('click', () => {
      const data = PROJECT_DETAILS[trigger.dataset.projectModal];
      if (!data) return;
      typeEl.textContent = data.type;
      titleEl.textContent = data.title;
      descEl.textContent = data.desc;
      if (liveEl && data.liveUrl) liveEl.href = data.liveUrl;
      if (repoEl && data.repoUrl) repoEl.href = data.repoUrl;

      featuresEl.replaceChildren(
        ...data.features.map((text) => {
          const li = document.createElement('li');
          li.textContent = text;
          return li;
        })
      );

      stackEl.replaceChildren(
        ...data.stack.map((tech) => {
          const li = document.createElement('li');
          li.textContent = tech;
          return li;
        })
      );

      projectDialog.showModal();
    });
  });
}

// Ride Journal detail & embedded video modal
const RIDE_DETAILS = {
  'north-sikkim': {
    eyebrow: '01 / MOTORCYCLE EXPEDITION',
    title: 'North Sikkim Expedition',
    subtitle: 'Actual high-altitude motorcycle expedition across North Sikkim and back to Siliguri.',
    stats: [
      { label: 'DISTANCE', value: '600+ KM' },
      { label: 'DURATION', value: '5 DAYS' },
    ],
    route: [
      'Gangtok',
      'Mangan',
      'Lachung',
      'Yumthang Valley',
      'Zero Point',
      'Lachung',
      'Mangan',
      'Gangtok',
      'Siliguri',
    ],
    videos: [
      { id: 'RifwRUAv1N0', title: 'Part 01 — Siliguri to Zero Point', url: 'https://youtu.be/RifwRUAv1N0' },
      { id: '68SWqBNbem4', title: 'Part 02 — Gangtok to Siliguri', url: 'https://youtu.be/68SWqBNbem4' },
    ],
    gallerySlots: [
      { code: 'NS / 01', title: 'North Sikkim Expedition', note: 'Original photograph placeholder' },
      { code: 'NS / 02', title: 'Mountain Corridor', note: 'Original photograph placeholder' },
      { code: 'NS / 03', title: 'Yumthang & Zero Point', note: 'Original photograph placeholder' },
      { code: 'NS / 04', title: 'Return Ride', note: 'Original photograph placeholder' },
    ],
  },
  'kurseong-sittong': {
    eyebrow: '02 / RIDE LOG',
    title: 'Kurseong – Sittong Ride',
    subtitle: 'Ride film and dedicated photography gallery reserved for original ride photographs.',
    stats: [],
    route: [],
    videos: [
      { id: 'yF3hda7bo1E', title: 'Kurseong – Sittong Ride Film', url: 'https://youtu.be/yF3hda7bo1E' },
    ],
    gallerySlots: [
      { code: 'KS / 01', title: 'Kurseong – Sittong Ride', note: 'Original photograph placeholder' },
      { code: 'KS / 02', title: 'Hill Route Frame', note: 'Original photograph placeholder' },
      { code: 'KS / 03', title: 'Ride Gallery Slot', note: 'Original photograph placeholder' },
    ],
  },
  dabling: {
    eyebrow: '03 / RIDE LOG',
    title: 'Dabling Ride',
    subtitle: 'Ride film and dedicated photography gallery reserved for original ride photographs.',
    stats: [],
    route: [],
    videos: [
      { id: 'rFcxc6HbjdY', title: 'Dabling Ride Film', url: 'https://youtu.be/rFcxc6HbjdY' },
    ],
    gallerySlots: [
      { code: 'DB / 01', title: 'Dabling Ride', note: 'Original photograph placeholder' },
      { code: 'DB / 02', title: 'Trail Frame', note: 'Original photograph placeholder' },
      { code: 'DB / 03', title: 'Ride Gallery Slot', note: 'Original photograph placeholder' },
    ],
  },
  'dgr-triumph': {
    eyebrow: '04 / SPECIAL EVENT FEATURE',
    title: "Distinguished Gentleman's Ride",
    subtitle: 'DGR Ride by Triumph — dedicated event feature reserved for original photographs and event details.',
    stats: [
      { label: 'EVENT', value: 'DGR RIDE BY TRIUMPH' },
    ],
    route: [],
    videos: [],
    gallerySlots: [
      { code: 'DGR / 01', title: 'Event Feature', note: 'Original photograph placeholder' },
      { code: 'DGR / 02', title: 'Triumph Lineup', note: 'Original photograph placeholder' },
      { code: 'DGR / 03', title: 'Ride Portrait', note: 'Original photograph placeholder' },
      { code: 'DGR / 04', title: 'Details Coming Soon', note: 'Original photograph placeholder' },
    ],
  },
};

const rideDialog = document.getElementById('ride-dialog');
if (rideDialog) {
  const eyebrowEl = document.getElementById('ride-dialog-eyebrow');
  const titleEl = document.getElementById('ride-dialog-title');
  const subtitleEl = document.getElementById('ride-dialog-subtitle');
  const statsEl = document.getElementById('ride-dialog-stats');
  const routeWrap = document.getElementById('ride-dialog-route-wrap');
  const routeEl = document.getElementById('ride-dialog-route');
  const videosWrap = document.getElementById('ride-dialog-videos-wrap');
  const videosEl = document.getElementById('ride-dialog-videos');
  const galleryEl = document.getElementById('ride-dialog-gallery');
  const linksEl = document.getElementById('ride-dialog-links');

  rideDialog.addEventListener('close', () => {
    videosEl.replaceChildren();
  });

  document.querySelectorAll('[data-ride-modal]').forEach((trigger) => {
    trigger.addEventListener('click', () => {
      const ride = RIDE_DETAILS[trigger.dataset.rideModal];
      if (!ride) return;

      eyebrowEl.textContent = ride.eyebrow;
      titleEl.textContent = ride.title;
      subtitleEl.textContent = ride.subtitle;

      if (ride.stats.length > 0) {
        statsEl.hidden = false;
        statsEl.replaceChildren(
          ...ride.stats.map((stat) => {
            const wrap = document.createElement('div');
            const dt = document.createElement('dt');
            const dd = document.createElement('dd');
            dt.textContent = stat.label;
            dd.textContent = stat.value;
            wrap.append(dt, dd);
            return wrap;
          })
        );
      } else {
        statsEl.hidden = true;
        statsEl.replaceChildren();
      }

      if (ride.route.length > 0) {
        routeWrap.hidden = false;
        routeEl.replaceChildren(
          ...ride.route.map((stop) => {
            const li = document.createElement('li');
            li.textContent = stop;
            if (stop === 'Zero Point') li.classList.add('route-peak');
            return li;
          })
        );
      } else {
        routeWrap.hidden = true;
        routeEl.replaceChildren();
      }

      if (ride.videos.length > 0) {
        videosWrap.hidden = false;
        videosEl.replaceChildren(
          ...ride.videos.map((video) => {
            const card = document.createElement('div');
            card.className = 'video-embed-card';

            const frameWrap = document.createElement('div');
            frameWrap.className = 'video-frame-wrap';
            const iframe = document.createElement('iframe');
            iframe.src = `https://www.youtube-nocookie.com/embed/${video.id}?rel=0`;
            iframe.title = video.title;
            iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
            iframe.referrerPolicy = 'strict-origin-when-cross-origin';
            iframe.allowFullscreen = true;
            frameWrap.append(iframe);

            const meta = document.createElement('div');
            meta.className = 'video-embed-meta';
            const label = document.createElement('span');
            label.textContent = video.title;
            const ytLink = document.createElement('a');
            ytLink.href = video.url;
            ytLink.target = '_blank';
            ytLink.rel = 'noopener noreferrer';
            ytLink.textContent = 'YOUTUBE ↗';
            meta.append(label, ytLink);

            card.append(frameWrap, meta);
            return card;
          })
        );
      } else {
        videosWrap.hidden = true;
        videosEl.replaceChildren();
      }

      galleryEl.replaceChildren(
        ...ride.gallerySlots.map((slot) => {
          const box = document.createElement('div');
          box.className = 'photo-slot';
          const idx = document.createElement('span');
          idx.className = 'slot-index';
          idx.textContent = slot.code;
          const strong = document.createElement('strong');
          strong.textContent = slot.title;
          const note = document.createElement('span');
          note.className = 'slot-note';
          note.textContent = slot.note;
          box.append(idx, strong, note);
          return box;
        })
      );

      linksEl.replaceChildren(
        ...ride.videos.map((video, i) => {
          const a = document.createElement('a');
          a.className = i === 0 ? 'btn btn-primary' : 'btn btn-ghost';
          a.href = video.url;
          a.target = '_blank';
          a.rel = 'noopener noreferrer';
          a.textContent = ride.videos.length > 1 ? `WATCH PART 0${i + 1} ↗` : 'WATCH ON YOUTUBE ↗';
          return a;
        })
      );

      rideDialog.showModal();
    });
  });
}

// Photo lightbox modal
const lightboxDialog = document.getElementById('lightbox-dialog');
if (lightboxDialog) {
  const lightboxWebp = document.getElementById('lightbox-webp');
  const lightboxImg = document.getElementById('lightbox-img');
  const lightboxCaption = document.getElementById('lightbox-caption');

  document.querySelectorAll('[data-lightbox]').forEach((trigger) => {
    trigger.addEventListener('click', () => {
      lightboxWebp.srcset = trigger.dataset.lightbox || '';
      lightboxImg.src = trigger.dataset.lightboxFallback || '';
      lightboxImg.alt = trigger.dataset.lightboxAlt || '';
      lightboxCaption.textContent = trigger.dataset.lightboxCaption || 'PHOTOGRAPH';
      lightboxDialog.showModal();
    });
  });
}

// CV Summary modal & print
const cvDialog = document.getElementById('cv-dialog');
if (cvDialog) {
  document.querySelectorAll('[data-open-cv]').forEach((trigger) => {
    trigger.addEventListener('click', () => cvDialog.showModal());
  });
  cvDialog.querySelector('[data-print-cv]')?.addEventListener('click', () => {
    window.print();
  });
}

/* =========================================================
   Copy Email Micro-Interaction
   ========================================================= */
const copyFeedback = document.getElementById('copy-feedback');
document.querySelectorAll('[data-copy-email]').forEach((btn) => {
  btn.addEventListener('click', async () => {
    const email = btn.dataset.copyEmail;
    if (!email) return;
    try {
      await navigator.clipboard.writeText(email);
      if (copyFeedback) copyFeedback.textContent = `Copied ${email} to clipboard.`;
    } catch {
      if (copyFeedback) copyFeedback.textContent = `Email: ${email}`;
    }
    setTimeout(() => {
      if (copyFeedback) copyFeedback.textContent = '';
    }, 4000);
  });
});
