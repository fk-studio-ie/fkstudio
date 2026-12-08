document.addEventListener('DOMContentLoaded', () => {
  /* ------------------------------------------------------------------------
     1. Mobile Navigation Drawer (Toggle, Escape & Click-Outside Close)
     ------------------------------------------------------------------------ */
  const navToggle = document.querySelector('.nav-toggle');
  const primaryNav = document.getElementById('primary-nav');

  const closeMobileNav = () => {
    if (!navToggle || !primaryNav) return;
    navToggle.setAttribute('aria-expanded', 'false');
    primaryNav.classList.remove('is-open');
  };

  if (navToggle && primaryNav) {
    navToggle.addEventListener('click', (e) => {
      e.stopPropagation();
      const expanded = navToggle.getAttribute('aria-expanded') === 'true';
      navToggle.setAttribute('aria-expanded', String(!expanded));
      primaryNav.classList.toggle('is-open', !expanded);
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeMobileNav();
    });

    document.addEventListener('click', (e) => {
      if (
        primaryNav.classList.contains('is-open') &&
        !primaryNav.contains(e.target) &&
        !navToggle.contains(e.target)
      ) {
        closeMobileNav();
      }
    });
  }

  /* ------------------------------------------------------------------------
     2. Debounce Helper & Bandwidth-Saving Video Viewport Observer
     ------------------------------------------------------------------------ */
  const debounce = (fn, wait = 100) => {
    let timer = null;
    return (...args) => {
      clearTimeout(timer);
      timer = setTimeout(() => fn(...args), wait);
    };
  };

  let videoObserver = null;
  let isLightboxOpen = false;

  const observeGridVideos = (rootEl) => {
    const videos = rootEl.querySelectorAll('video');
    if (!videos.length) return;

    const activateVideo = (vid) => {
      if (isLightboxOpen) return;
      if (vid.preload === 'none') {
        vid.preload = 'metadata';
        vid.load();
      }
      if (vid.paused) vid.play().catch(() => {});
    };

    if (!('IntersectionObserver' in window)) {
      videos.forEach(activateVideo);
      return;
    }

    if (!videoObserver) {
      videoObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            const vid = entry.target;
            if (entry.isIntersecting) {
              activateVideo(vid);
            } else if (!vid.paused) {
              vid.pause();
            }
          });
        },
        { rootMargin: '250px 0px' }
      );
    }

    videos.forEach((v) => {
      videoObserver.observe(v);
      const rect = v.getBoundingClientRect();
      if (rect.top < window.innerHeight + 250 && rect.bottom > -250) {
        activateVideo(v);
      }
    });
  };

  /* ------------------------------------------------------------------------
     3. About Page Duo Portrait Hover / Tap Video Playback
     ------------------------------------------------------------------------ */
  document.querySelectorAll('.about-portrait.has-hover').forEach((card) => {
    const vid = card.querySelector('.about-portrait__video');

    card.addEventListener('mouseenter', () => {
      if (vid) {
        if (vid.preload === 'none') {
          vid.preload = 'metadata';
          vid.load();
        }
        vid.play().catch(() => {});
      }
    });

    card.addEventListener('mouseleave', () => {
      if (vid) {
        vid.pause();
        vid.currentTime = 0;
      }
    });

    card.addEventListener('click', () => {
      if (!window.matchMedia('(hover: none)').matches) return;
      const tapped = card.classList.toggle('is-tapped');
      if (vid) {
        if (tapped) {
          if (vid.preload === 'none') {
            vid.preload = 'metadata';
            vid.load();
          }
          vid.play().catch(() => {});
        } else {
          vid.pause();
          vid.currentTime = 0;
        }
      }
    });
  });

  /* ------------------------------------------------------------------------
     4. Single-Reflow Masonry Column Distributor (2 to 5 Responsive Columns)
     ------------------------------------------------------------------------ */
  const getTargetColumns = (maxDesktopCols) => {
    const w = window.innerWidth;
    if (w < 640) return 1;
    if (w < 1024) return Math.min(2, maxDesktopCols);
    if (w < 1360) return Math.min(4, maxDesktopCols);
    return maxDesktopCols;
  };

  const getAspectRatio = (el) => {
    const media = el.querySelector('img, video');
    if (!media) return 1;
    const w = Number(media.getAttribute('width')) || media.naturalWidth || media.videoWidth || 0;
    const h = Number(media.getAttribute('height')) || media.naturalHeight || media.videoHeight || 0;
    if (w > 0 && h > 0) return h / w;
    return 1.2;
  };

  const layoutMasonry = (container, items, maxCols, mode, forceRelayout = false) => {
    const colCount = getTargetColumns(maxCols);
    if (!forceRelayout && Number(container.dataset.activeCols) === colCount) return false;
    container.dataset.activeCols = String(colCount);

    const frag = document.createDocumentFragment();
    const cols = [];
    const colHeights = [];

    for (let i = 0; i < colCount; i++) {
      const col = document.createElement('div');
      col.className = 'fk-masonry-col';
      frag.appendChild(col);
      cols.push(col);
      colHeights.push(0);
    }

    items.forEach((item, idx) => {
      let targetIdx = 0;
      if (mode === 'portfolio-stagger' && colCount === 2) {
        targetIdx = idx % 2;
      } else {
        let minH = colHeights[0];
        for (let c = 1; c < colCount; c++) {
          if (colHeights[c] < minH) {
            minH = colHeights[c];
            targetIdx = c;
          }
        }
        colHeights[targetIdx] += getAspectRatio(item) + 0.15;
      }
      cols[targetIdx].appendChild(item);
    });

    container.classList.add('fk-masonry-cols');
    container.replaceChildren(frag);
    observeGridVideos(container);
    return true;
  };

  /* ------------------------------------------------------------------------
     5. Homepage & Category Portfolio Grids + Mercury Live Tag Filters
     ------------------------------------------------------------------------ */
  document.querySelectorAll('.js-masonry[data-masonry-mode="portfolio"]').forEach((grid) => {
    const allItems = Array.from(grid.querySelectorAll('.js-masonry-item'));
    if (!allItems.length) return;

    const maxCols = Number(grid.dataset.cols) || 2;
    const cardStyle = grid.dataset.cardStyle || 'editorial';
    const layoutMode = cardStyle === 'editorial' && maxCols === 2 ? 'portfolio-stagger' : 'album';
    let currentItems = [...allItems];

    const renumberItems = (items) => {
      items.forEach((item, idx) => {
        const num = idx + 1;
        const padded = num < 10 ? '0' + num : String(num);
        const indexEl = item.querySelector('.portfolio-card__index');
        if (indexEl) indexEl.textContent = padded;
        item.classList.toggle('portfolio-card--even', num % 2 === 0);
        item.classList.toggle('portfolio-card--odd', num % 2 !== 0);
      });
    };

    layoutMasonry(grid, currentItems, maxCols, layoutMode, true);
    window.addEventListener(
      'resize',
      debounce(() => layoutMasonry(grid, currentItems, maxCols, layoutMode), 100)
    );

    const filterBtns = document.querySelectorAll('.filter-btn[data-filter]');
    if (filterBtns.length) {
      filterBtns.forEach((btn) => {
        btn.addEventListener('click', () => {
          const filter = btn.dataset.filter;
          filterBtns.forEach((b) => {
            const active = b === btn;
            b.classList.toggle('is-active', active);
            b.setAttribute('aria-pressed', String(active));
          });

          if (filter === 'all') {
            currentItems = [...allItems];
          } else {
            currentItems = allItems.filter((item) => {
              const tags = (item.dataset.tags || '').trim().split(/\s+/);
              return tags.includes(filter);
            });
          }

          renumberItems(currentItems);
          layoutMasonry(grid, currentItems, maxCols, layoutMode, true);
        });
      });
    }
  });

  /* ------------------------------------------------------------------------
     6. Album / Master Gallery: Photos + Easy Videos + Idle/Hover LightGallery
     ------------------------------------------------------------------------ */
  const albumContainer = document.getElementById('fk-album');
  if (!albumContainer) return;

  const videosAtBottom = albumContainer.dataset.videosPlacement === 'bottom';
  const showCaptions = albumContainer.dataset.showCaptions === 'true';
  const albumCols = Number(albumContainer.dataset.cols) || 3;
  const baseUrl = (albumContainer.dataset.siteUrl || '')
    .replace(/\/index\.html$/i, '')
    .replace(/\/$/, '');

  const resolveMediaUrl = (rawUrl) => {
    const u = (rawUrl || '').trim();
    if (!u) return '';
    if (/^(https?:|file:|blob:|data:|#|\.\.?\/)/i.test(u)) return u;
    if (!baseUrl) return u;
    return baseUrl + '/' + u.replace(/^\/+/, '');
  };

  const getMimeType = (src) => {
    const clean = (src || '').split('?')[0].toLowerCase();
    if (clean.endsWith('.webm')) return 'video/webm';
    if (clean.endsWith('.ogg') || clean.endsWith('.ogv')) return 'video/ogg';
    return 'video/mp4';
  };

  const isDirectVideoFile = (url) =>
    /\.(mp4|webm|m4v|mov|ogg|ogv)(\?.*)?$/i.test((url || '').trim());

  const getYouTubeId = (url) => {
    const match = (url || '').match(
      /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/i
    );
    return match ? match[1] : null;
  };

  const isVimeoUrl = (url) => /vimeo\.com\/(?:video\/)?\d+/i.test(url || '');

  const isAnyVideoUrl = (url) =>
    isDirectVideoFile(url) || Boolean(getYouTubeId(url)) || isVimeoUrl(url);

  const createBadge = () => {
    const badge = document.createElement('span');
    badge.className = 'media-badge';
    badge.setAttribute('aria-hidden', 'true');
    badge.innerHTML =
      '<svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>';
    return badge;
  };

  const buildPhotoItem = (img, href, caption) => {
    const fullSrc = href || img.getAttribute('src');
    if (!fullSrc) return null;

    const item = document.createElement('a');
    item.className = 'fk-gallery-item fk-gallery-item--photo';
    item.href = fullSrc;
    if (showCaptions && caption) item.setAttribute('data-sub-html', caption);

    const clonedImg = img.cloneNode(true);
    if (photoItems.length < 2) {
      clonedImg.loading = 'eager';
      clonedImg.setAttribute('loading', 'eager');
      clonedImg.setAttribute('fetchpriority', 'high');
      clonedImg.decoding = 'sync';
    } else {
      clonedImg.decoding = 'async';
    }
    item.appendChild(clonedImg);

    if (showCaptions && caption) {
      const cap = document.createElement('div');
      cap.className = 'fk-caption';
      cap.innerHTML = caption;
      item.appendChild(cap);
    }

    return item;
  };

  const buildVideoItemFromUrl = (rawUrl, { poster = '', customImg = null, caption = '' } = {}) => {
    const url = resolveMediaUrl(rawUrl);
    if (!url) return null;

    const item = document.createElement('a');
    item.className = 'fk-gallery-item fk-gallery-item--video';
    if (showCaptions && caption) item.setAttribute('data-sub-html', caption);

    if (isDirectVideoFile(url)) {
      const videoData = {
        source: [{ src: url, type: getMimeType(url) }],
        attributes: { preload: false, controls: true, playsinline: true }
      };
      item.setAttribute('data-video', JSON.stringify(videoData));
      if (poster) item.setAttribute('data-poster', poster);

      if (customImg) {
        item.appendChild(customImg.cloneNode(true));
      } else {
        const gridVideo = document.createElement('video');
        gridVideo.src = url;
        gridVideo.muted = true;
        gridVideo.defaultMuted = true;
        gridVideo.loop = true;
        gridVideo.autoplay = true;
        gridVideo.playsInline = true;
        gridVideo.preload = 'metadata';
        gridVideo.setAttribute('muted', '');
        gridVideo.setAttribute('loop', '');
        gridVideo.setAttribute('autoplay', '');
        gridVideo.setAttribute('playsinline', '');
        gridVideo.setAttribute('disablePictureInPicture', '');
        if (poster) gridVideo.setAttribute('poster', poster);

        const source = document.createElement('source');
        source.src = url;
        source.type = getMimeType(url);
        gridVideo.appendChild(source);
        item.appendChild(gridVideo);
      }
    } else {
      item.href = url;
      if (customImg) {
        item.appendChild(customImg.cloneNode(true));
      } else {
        const ytId = getYouTubeId(url);
        if (ytId) {
          const thumb = document.createElement('img');
          thumb.src = `https://img.youtube.com/vi/${ytId}/hqdefault.jpg`;
          thumb.alt = 'Video preview';
          thumb.loading = 'lazy';
          thumb.decoding = 'async';
          item.appendChild(thumb);
        } else if (isVimeoUrl(url) && typeof window.fetch === 'function') {
          fetch(`https://vimeo.com/api/oembed.json?url=${encodeURIComponent(url)}`)
            .then((r) => (r.ok ? r.json() : null))
            .then((data) => {
              if (data && data.thumbnail_url) {
                const thumb = document.createElement('img');
                thumb.src = data.thumbnail_url;
                thumb.alt = data.title || 'Video preview';
                thumb.loading = 'lazy';
                thumb.decoding = 'async';
                item.insertBefore(thumb, item.firstChild);
              }
            })
            .catch(() => {});
        }
      }
    }

    item.appendChild(createBadge());

    if (showCaptions && caption) {
      const cap = document.createElement('div');
      cap.className = 'fk-caption';
      cap.innerHTML = caption;
      item.appendChild(cap);
    }

    return item;
  };

  const photoItems = [];
  const videoItems = [];
  const orderedItems = [];
  const handledVideos = new Set();

  const mediaNodes = albumContainer.querySelectorAll(
    'figure.gallery__item, figure.post__image, figure.post__video, figure.post__iframe, video, p'
  );

  mediaNodes.forEach((node) => {
    if (node.dataset.fkConsumed === 'true') return;
    if (node.tagName === 'VIDEO' && handledVideos.has(node)) return;

    if (node.tagName === 'P') {
      const pImgs = node.querySelectorAll('img');
      if (pImgs.length > 0 && node.textContent.trim().length === 0) {
        pImgs.forEach((img) => {
          const parentLink = img.closest('a');
          const href = parentLink ? parentLink.getAttribute('href') : '';
          if (href && isAnyVideoUrl(href)) {
            const clonedImg = img.cloneNode(true);
            clonedImg.decoding = 'async';
            const vItem = buildVideoItemFromUrl(href, { customImg: clonedImg });
            if (vItem) {
              videoItems.push(vItem);
              orderedItems.push(vItem);
            }
          } else {
            const pItem = buildPhotoItem(img, href, '');
            if (pItem) {
              photoItems.push(pItem);
              orderedItems.push(pItem);
            }
          }
        });
        node.dataset.fkConsumed = 'true';
        return;
      }

      if (node.querySelector('img, video, iframe')) return;
      const anchors = node.querySelectorAll('a');
      let detectedUrl = '';
      let detectedLabel = '';

      if (anchors.length === 1 && node.textContent.trim() === anchors[0].textContent.trim()) {
        const href = anchors[0].getAttribute('href') || '';
        if (isAnyVideoUrl(href)) {
          detectedUrl = href;
          const label = anchors[0].textContent.trim();
          if (label && !isAnyVideoUrl(label)) detectedLabel = label;
        }
      } else if (anchors.length === 0) {
        const txt = node.textContent.trim();
        if (isAnyVideoUrl(txt) && !/\s/.test(txt)) {
          detectedUrl = txt;
        }
      }

      if (!detectedUrl) return;
      const item = buildVideoItemFromUrl(detectedUrl, { caption: detectedLabel });
      if (!item) return;

      videoItems.push(item);
      orderedItems.push(item);
      node.dataset.fkConsumed = 'true';
      return;
    }

    if (node.matches('figure.gallery__item, figure.post__image')) {
      const img = node.querySelector('img');
      if (!img) return;

      const link = node.querySelector('a');
      const href = link ? link.getAttribute('href') : '';
      const captionEl = node.querySelector('figcaption');
      const caption = captionEl ? captionEl.innerHTML.trim() : '';

      if (href && isAnyVideoUrl(href)) {
        const clonedImg = img.cloneNode(true);
        clonedImg.decoding = 'async';
        const item = buildVideoItemFromUrl(href, { customImg: clonedImg, caption });
        if (item) {
          videoItems.push(item);
          orderedItems.push(item);
          node.dataset.fkConsumed = 'true';
        }
        return;
      }

      const item = buildPhotoItem(img, href, caption);
      if (item) {
        photoItems.push(item);
        orderedItems.push(item);
        node.dataset.fkConsumed = 'true';
      }
      return;
    }

    if (node.matches('figure.post__iframe')) {
      const iframe = node.querySelector('iframe');
      const src = iframe ? iframe.getAttribute('src') : '';
      if (src && (getYouTubeId(src) || isVimeoUrl(src))) {
        const cleanUrl = getYouTubeId(src)
          ? `https://www.youtube.com/watch?v=${getYouTubeId(src)}`
          : src;
        const item = buildVideoItemFromUrl(cleanUrl);
        if (item) {
          videoItems.push(item);
          orderedItems.push(item);
          node.dataset.fkConsumed = 'true';
        }
      }
      return;
    }

    const video = node.tagName === 'VIDEO' ? node : node.querySelector('video');
    if (!video || handledVideos.has(video)) return;
    handledVideos.add(video);

    const sourceEl = video.querySelector('source');
    const src = video.getAttribute('src') || (sourceEl && sourceEl.getAttribute('src'));
    if (!src) return;

    const poster = video.getAttribute('poster') || '';
    const captionEl = node.tagName === 'FIGURE' ? node.querySelector('figcaption') : null;
    const caption = captionEl ? captionEl.innerHTML.trim() : '';

    const item = buildVideoItemFromUrl(src, { poster, caption });
    if (!item) return;

    videoItems.push(item);
    orderedItems.push(item);
    const wrapper = node.closest('figure.post__video') || node;
    wrapper.dataset.fkConsumed = 'true';
  });

  const extraRaw = (albumContainer.dataset.extraVideos || '').trim();
  if (extraRaw) {
    extraRaw
      .split(/[\n,]+/)
      .map((s) => s.trim())
      .filter(Boolean)
      .forEach((rawUrl) => {
        const item = buildVideoItemFromUrl(rawUrl);
        if (item) {
          videoItems.push(item);
          orderedItems.push(item);
        }
      });
  }

  const finalItems = videosAtBottom ? [...photoItems, ...videoItems] : orderedItems;
  if (!finalItems.length) {
    if (!albumContainer.closest('.masonry-frame')) {
      albumContainer.classList.add('content-aligned');
    }
    return;
  }

  const topChildren = Array.from(albumContainer.children);
  const firstMediaIdx = topChildren.findIndex(
    (child) =>
      child.matches('.gallery-wrapper, [data-fk-consumed="true"]') ||
      Boolean(child.querySelector('.gallery-wrapper, [data-fk-consumed="true"]'))
  );

  const topProse = [];
  const bottomProse = [];

  topChildren.forEach((child, idx) => {
    const isMediaShell =
      child.matches('.gallery-wrapper, [data-fk-consumed="true"]') ||
      Boolean(child.querySelector('.gallery-wrapper, [data-fk-consumed="true"]'));

    if (isMediaShell) {
      child.querySelectorAll('.gallery-wrapper, [data-fk-consumed="true"]').forEach((m) => m.remove());
      if (
        child.matches('.gallery-wrapper, [data-fk-consumed="true"]') ||
        child.textContent.trim().length === 0
      ) {
        child.remove();
        return;
      }
    }

    if (child.textContent.trim().length === 0) {
      child.remove();
      return;
    }

    if (firstMediaIdx === -1 || idx < firstMediaIdx) {
      topProse.push(child);
    } else {
      bottomProse.push(child);
    }
  });

  const isAlreadyFramed = Boolean(albumContainer.closest('.masonry-frame'));

  if (topProse.length) {
    const topWrap = document.createElement('div');
    topWrap.className = 'album-prose album-prose--top';
    if (!isAlreadyFramed) topWrap.classList.add('content-aligned');
    topProse.forEach((el) => topWrap.appendChild(el));
    albumContainer.appendChild(topWrap);
  }

  const masonryWrap = document.createElement('div');
  masonryWrap.id = 'fk-gallery';
  masonryWrap.className = 'fk-album-masonry';

  if (isAlreadyFramed) {
    albumContainer.appendChild(masonryWrap);
  } else {
    const outerWrap = document.createElement('div');
    outerWrap.className = 'gallery-outer';
    const frameWrap = document.createElement('div');
    frameWrap.className = 'masonry-frame';
    frameWrap.appendChild(masonryWrap);
    outerWrap.appendChild(frameWrap);
    albumContainer.appendChild(outerWrap);
  }

  if (bottomProse.length) {
    const bottomWrap = document.createElement('div');
    bottomWrap.className = 'album-prose album-prose--bottom';
    if (!isAlreadyFramed) bottomWrap.classList.add('content-aligned');
    bottomProse.forEach((el) => bottomWrap.appendChild(el));
    albumContainer.appendChild(bottomWrap);
  }

  layoutMasonry(masonryWrap, finalItems, albumCols, 'album', true);

  const counterEl = document.getElementById('fk-counter');
  if (counterEl) {
    counterEl.textContent = `1 / ${finalItems.length}`;
  }

  /* ------------------------------------------------------------------------
     7. Defer LightGallery Until Idle or First Interaction (Zero LCP/TBT Cost)
     ------------------------------------------------------------------------ */
  let lgInstance = null;
  let lgLoadingPromise = null;
  let lgScheduled = false;

  const ensureLightGallery = () => {
    if (typeof window.lightGallery === 'function') {
      return Promise.resolve();
    }
    if (lgLoadingPromise) return lgLoadingPromise;

    if (!document.querySelector('link[data-fk-lg-css]')) {
      const cssLink = document.createElement('link');
      cssLink.rel = 'stylesheet';
      cssLink.href = 'https://cdn.jsdelivr.net/npm/lightgallery@2.7.1/css/lightgallery-bundle.min.css';
      cssLink.setAttribute('data-fk-lg-css', 'true');
      document.head.appendChild(cssLink);
    }

    const loadScript = (src) =>
      new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.src = src;
        s.async = true;
        s.onload = resolve;
        s.onerror = reject;
        document.head.appendChild(s);
      });

    lgLoadingPromise = Promise.all([
      loadScript('https://cdn.jsdelivr.net/npm/lightgallery@2.7.1/lightgallery.umd.min.js'),
      loadScript('https://cdn.jsdelivr.net/npm/lightgallery@2.7.1/plugins/zoom/lg-zoom.umd.min.js'),
      loadScript('https://cdn.jsdelivr.net/npm/lightgallery@2.7.1/plugins/video/lg-video.umd.min.js')
    ]);

    return lgLoadingPromise;
  };

  const initLightGallery = () => {
    if (lgInstance || typeof window.lightGallery !== 'function') return;

    const plugins = [];
    if (typeof window.lgZoom !== 'undefined') plugins.push(window.lgZoom);
    if (typeof window.lgVideo !== 'undefined') plugins.push(window.lgVideo);

    lgInstance = window.lightGallery(masonryWrap, {
      selector: '.fk-gallery-item',
      plugins,
      speed: 350,
      download: false,
      getCaptionFromTitleOrAlt: false,
      allowMediaOverlap: true,
      zoomFromOrigin: false,
      autoplayVideoOnSlide: true,
      gotoNextSlideOnVideoEnd: false
    });

    masonryWrap.addEventListener('lgAfterOpen', () => {
      isLightboxOpen = true;
      masonryWrap.querySelectorAll('video').forEach((v) => {
        if (!v.paused) v.pause();
      });
    });

    masonryWrap.addEventListener('lgAfterClose', () => {
      isLightboxOpen = false;
      observeGridVideos(masonryWrap);
    });

    masonryWrap.addEventListener('lgBeforeSlide', () => {
      document.querySelectorAll('.lg-outer video').forEach((v) => {
        if (!v.paused) v.pause();
      });
    });

    if (counterEl) {
      masonryWrap.addEventListener('lgAfterSlide', (event) => {
        if (event.detail && typeof event.detail.index === 'number') {
          counterEl.textContent = `${event.detail.index + 1} / ${finalItems.length}`;
        }
      });
    }
  };

  const triggerLgPreload = () => {
    if (lgScheduled) return;
    lgScheduled = true;
    ensureLightGallery().then(initLightGallery).catch(() => {});
  };

  masonryWrap.addEventListener('pointerenter', triggerLgPreload, { once: true });
  masonryWrap.addEventListener('touchstart', triggerLgPreload, { once: true, passive: true });
  masonryWrap.addEventListener('focusin', triggerLgPreload, { once: true });

  if ('requestIdleCallback' in window) {
    window.requestIdleCallback(triggerLgPreload, { timeout: 3500 });
  } else {
    window.addEventListener('load', () => setTimeout(triggerLgPreload, 1800), { once: true });
  }

  masonryWrap.addEventListener('click', (e) => {
    if (lgInstance) return;
    const item = e.target.closest('.fk-gallery-item');
    if (!item) return;
    e.preventDefault();
    const index = finalItems.indexOf(item);
    lgScheduled = true;
    ensureLightGallery()
      .then(() => {
        initLightGallery();
        if (lgInstance && index >= 0) {
          lgInstance.openGallery(index);
        }
      })
      .catch(() => {
        if (item.href) window.location.href = item.href;
      });
  });

  masonryWrap.querySelectorAll('video').forEach((vid) => {
    vid.addEventListener(
      'loadedmetadata',
      debounce(() => {
        if (vid.videoWidth > 0 && vid.videoHeight > 0) {
          vid.setAttribute('width', String(vid.videoWidth));
          vid.setAttribute('height', String(vid.videoHeight));
          const ratio = vid.videoHeight / vid.videoWidth;
          if (Math.abs(ratio - 1.2) > 0.15) {
            layoutMasonry(masonryWrap, finalItems, albumCols, 'album', true);
            if (lgInstance) lgInstance.refresh();
          }
        }
      }, 150)
    );
  });

  window.addEventListener(
    'resize',
    debounce(() => {
      const changed = layoutMasonry(masonryWrap, finalItems, albumCols, 'album');
      if (changed && lgInstance) {
        lgInstance.refresh();
      }
    }, 100)
  );
});