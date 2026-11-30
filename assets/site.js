/* =========================================================
   site.js — replaces Cargo's runtime for this static rebuild
   sizing · columns · justified galleries · slideshows ·
   image zoom (quick view) · menu overlay
   ========================================================= */
(function () {
	'use strict';

	var MEDIA = window.OTO_MEDIA || {};
	var CDN = 'https://freight.cargo.site';
	var root = document.documentElement;

	/* ---------- helpers ---------- */
	function $$(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }
	function remPx() { return parseFloat(getComputedStyle(root).fontSize); }
	function toPx(v, fallbackRem) {
		if (v == null || v === '') return fallbackRem * remPx();
		v = String(v).trim();
		if (/px$/.test(v)) return parseFloat(v);
		return parseFloat(v) * remPx(); // "2", "2.4rem" → rem
	}
	function isMobile() { return root.classList.contains('mobile'); }
	function imgUrl(hash, width) {
		var m = MEDIA[hash];
		if (!m) return '';
		if (!width) return CDN + '/t/original/i/' + hash + '/' + m[0];
		return CDN + '/w/' + width + '/q/75/i/' + hash + '/' + m[0];
	}
	function srcset(hash) {
		var m = MEDIA[hash]; if (!m) return '';
		return [500, 1000, 1500, 2000].filter(function (w) { return w <= m[1] * 1.1; })
			.map(function (w) { return imgUrl(hash, w) + ' ' + w + 'w'; }).join(', ') || imgUrl(hash, 1000) + ' 1000w';
	}
	function ratio(hash) { var m = MEDIA[hash]; return m ? m[1] / m[2] : 1; }

	/* ---------- 1. base size (same formula Cargo uses) ---------- */
	function sizeBase() {
		var w = root.clientWidth, h = window.innerHeight;
		var mobile = w < 768;
		root.classList.toggle('mobile', mobile);
		document.body && document.body.classList.toggle('mobile', mobile);
		var l = 0;
		if (h > w) l = (h / w - 1) / 0.777777778;
		if (l > 1) l = 1;
		var weight = 9 + 5 * l;
		var unit = Math.min(w, h) * weight / 100;
		if (unit < 20) unit = 20;
		root.style.setProperty('--base-size', (unit * 0.16) + 'px');
		root.style.setProperty('--viewport-height', h + 'px');
	}

	/* ---------- 2. pinned nav pushes the first page down ---------- */
	function adjustForPin() {
		var pin = document.querySelector('.page.pinned-top');
		var first = document.querySelector('.content > .page:not(.pinned-top)');
		$$('.content > .page').forEach(function (p) { p.style.paddingTop = ''; });
		if (!pin || !first || getComputedStyle(pin).display === 'none') return;
		var hgt = pin.getBoundingClientRect().height;
		first.style.paddingTop = hgt + 'px';
		if (first.classList.contains('home-page')) first.style.minHeight = 'var(--viewport-height)';
		if (first.classList.contains('home-page')) first.style.boxSizing = 'border-box';
	}

	/* ---------- 3. phones: Cargo shrinks paddings to 37% ---------- */
	function mobilePadding() {
		$$('.page-content, .page-layout').forEach(function (el) {
			el.style.padding = '';
			if (!isMobile()) return;
			var cs = getComputedStyle(el);
			['Top', 'Right', 'Bottom', 'Left'].forEach(function (s) {
				el.style['padding' + s] = (parseFloat(cs['padding' + s]) * 0.37) + 'px';
			});
		});
	}

	/* ---------- 4. columns ---------- */
	function setupColumns() {
		$$('column-set').forEach(function (set) {
			set.style.setProperty('--gutter', toPx(set.getAttribute('gutter'), 1) / remPx() + 'rem');
			var units = $$(':scope > column-unit', set);
			var even = Math.max(1, Math.round(12 / units.length));
			units.forEach(function (u) {
				u.style.setProperty('--span', u.getAttribute('span') || even);
			});
		});
	}

	/* ---------- 5. media items ---------- */
	function buildMedia(item) {
		if (item.querySelector(':scope > .media-frame')) return;
		var hash = item.getAttribute('hash');
		var m = MEDIA[hash];
		var frame = document.createElement(item.getAttribute('href') ? 'a' : 'span');
		frame.className = 'media-frame';
		if (item.getAttribute('href')) {
			frame.href = item.getAttribute('href');
			if (item.getAttribute('target')) { frame.target = item.getAttribute('target'); frame.rel = 'noopener'; }
		}
		frame.style.paddingBottom = (m ? (m[2] / m[1] * 100) : 100) + '%';
		var img = document.createElement('img');
		img.loading = 'lazy';
		img.decoding = 'async';
		img.alt = '';
		img.src = imgUrl(hash, 1000);
		img.srcset = srcset(hash);
		img.sizes = '(max-width: 768px) 100vw, 50vw';
		frame.appendChild(img);
		item.insertBefore(frame, item.firstChild);

		var scale = item.getAttribute('scale');
		if (scale && /%$/.test(scale) && !item.closest('gallery-justify, gallery-slideshow')) {
			item.style.width = scale;
		}
	}

	/* ---------- 6. justified galleries ---------- */
	function setupJustify(g) {
		if (g._rows) return;
		var items = $$(':scope > media-item', g);
		var rows = [], cur = [];
		items.forEach(function (it) {
			cur.push(it);
			if (it.getAttribute('justify-row-end') === 'true') { rows.push(cur); cur = []; }
		});
		if (cur.length) rows.push(cur);
		g._rows = rows.map(function (r) {
			var row = document.createElement('div');
			row.className = 'justify-row';
			r.forEach(function (it) { row.appendChild(it); });
			g.appendChild(row);
			return { el: row, items: r };
		});
	}
	function layoutJustify(g) {
		setupJustify(g);
		var attr = isMobile() ? (g.getAttribute('mobile-gutter') || g.getAttribute('gutter')) : g.getAttribute('gutter');
		var gap = toPx(attr, 1) * (isMobile() ? 0.37 : 1);
		var W = g.getBoundingClientRect().width;
		g._rows.forEach(function (row, i) {
			var sum = row.items.reduce(function (a, it) { return a + ratio(it.getAttribute('hash')); }, 0);
			var h = (W - gap * (row.items.length - 1)) / sum;
			row.el.style.columnGap = gap + 'px';
			row.el.style.marginBottom = i < g._rows.length - 1 ? gap + 'px' : '0px';
			row.items.forEach(function (it) {
				it.style.width = (ratio(it.getAttribute('hash')) * h) + 'px';
			});
		});
	}

	/* ---------- 7. slideshows ---------- */
	function setupSlideshow(ss) {
		if (ss._slides) return;
		var items = $$(':scope > media-item', ss);
		var wrap = document.createElement('div');
		wrap.className = 'slides';
		var hAlign = ss.getAttribute('horizontal-align') || 'center';
		var vAlign = ss.getAttribute('vertical-align') || 'center';
		var map = { left: 'flex-start', right: 'flex-end', top: 'flex-start', bottom: 'flex-end', center: 'center' };
		ss._slides = items.map(function (it, i) {
			var s = document.createElement('div');
			s.className = 'slide' + (i === 0 ? ' active' : '');
			s.style.justifyContent = map[hAlign];
			s.style.alignItems = map[vAlign];
			s.appendChild(it);
			wrap.appendChild(s);
			return s;
		});
		ss.appendChild(wrap);
		ss._index = 0;
		var fade = ss.getAttribute('transition-type') === 'fade';
		var speed = parseFloat(ss.getAttribute('transition-speed') || (fade ? 1 : 0.8));
		ss._slides.forEach(function (s) { s.style.transitionDuration = speed + 's'; });

		function go(n) {
			var prev = ss._index;
			var next = (n + ss._slides.length) % ss._slides.length;
			if (next === prev) return;
			ss._slides.forEach(function (s, i) {
				s.classList.remove('leaving', 'entering', 'before');
				if (!fade && i !== next) s.classList.toggle('before', (n > prev) ? i === prev : false);
			});
			ss._slides[prev].classList.remove('active');
			ss._slides[prev].classList.add('leaving');
			ss._slides[next].classList.add('active', 'entering');
			ss._index = next;
		}
		ss._go = go;

		var nav = ss.getAttribute('navigation');
		if (nav !== 'none' || (isMobile() && ss.getAttribute('mobile-navigation') === 'buttons')) {
			ss.appendChild(navButton('prev', function () { go(ss._index - 1); }));
			ss.appendChild(navButton('next', function () { go(ss._index + 1); }));
		}
		wrap.addEventListener('click', function () { go(ss._index + 1); });

		// the faded slideshow (Oto Original) plays by itself
		if (fade) {
			var paused = false;
			if (ss.getAttribute('pause-on-hover') === 'true') {
				ss.addEventListener('mouseenter', function () { paused = true; });
				ss.addEventListener('mouseleave', function () { paused = false; });
			}
			setInterval(function () { if (!paused && !document.hidden) go(ss._index + 1); }, 3000 + speed * 1000);
		}
	}
	function layoutSlideshow(ss) {
		setupSlideshow(ss);
		var wrap = ss.querySelector('.slides');
		var scale = ss.getAttribute('scale');
		var h;
		if (scale && /rem$/.test(scale) && ss.getAttribute('limit-by') === 'height') {
			h = parseFloat(scale) * remPx();
			if (isMobile()) h = ss.getBoundingClientRect().width / ratio(ss._slides[0].querySelector('media-item').getAttribute('hash'));
		} else {
			h = ss.getBoundingClientRect().width / ratio(ss._slides[0].querySelector('media-item').getAttribute('hash'));
		}
		wrap.style.height = h + 'px';
		var W = ss.getBoundingClientRect().width;
		ss._slides.forEach(function (s) {
			var it = s.querySelector('media-item');
			var r = ratio(it.getAttribute('hash'));
			var w = Math.min(W, h * r);
			it.style.width = w + 'px';
			it.style.height = (w / r) + 'px';
			var f = it.querySelector('.media-frame');
			if (f) { f.style.paddingBottom = '0'; f.style.height = '100%'; }
		});
	}

	function navButton(dir, fn) {
		var b = document.createElement('button');
		b.type = 'button';
		b.className = 'slideshow-nav ' + dir;
		b.setAttribute('aria-label', dir === 'prev' ? 'Previous' : 'Next');
		b.innerHTML = dir === 'prev'
			? '<svg viewBox="0 0 14 14"><polyline points="9,2 4,7 9,12"/></svg>'
			: '<svg viewBox="0 0 14 14"><polyline points="5,2 10,7 5,12"/></svg>';
		b.addEventListener('click', function (e) { e.stopPropagation(); fn(); });
		return b;
	}

	/* ---------- 8. quick view (click to zoom) ---------- */
	var qv, qvImg, qvCap, qvList = [], qvIndex = 0;
	function buildQuickView() {
		qv = document.createElement('div');
		qv.className = 'quick-view-wrap';
		qv.innerHTML = '<div class="quick-view"><img alt=""></div><div class="caption-holder"><div class="caption-background"></div></div>';
		qvImg = qv.querySelector('img');
		qvCap = qv.querySelector('.caption-background');
		qv.appendChild(navButton('prev', function () { showQV(qvIndex - 1); }));
		qv.appendChild(navButton('next', function () { showQV(qvIndex + 1); }));
		qv.querySelector('.quick-view').addEventListener('click', closeQV);
		document.body.appendChild(qv);
	}
	function showQV(i) {
		qvIndex = (i + qvList.length) % qvList.length;
		var it = qvList[qvIndex];
		var hash = it.getAttribute('hash');
		qvImg.src = imgUrl(hash, 2000);
		var cap = it.querySelector('figcaption');
		qvCap.innerHTML = cap ? '<div class="caption">' + cap.innerHTML + '</div>' : '';
		qvCap.style.display = cap ? '' : 'none';
		$$('.slideshow-nav', qv).forEach(function (b) { b.style.display = qvList.length > 1 ? '' : 'none'; });
	}
	function openQV(item) {
		qvList = $$('media-item.zoomable');
		showQV(qvList.indexOf(item));
		qv.classList.add('open');
		qv._scrollY = window.scrollY;
	}
	function closeQV() { qv.classList.remove('open'); }

	/* ---------- 9. menu overlay ---------- */
	function setupOverlay() {
		var ov = document.querySelector('.overlay-content');
		if (!ov) return;
		var content = ov.querySelector('.page-content');
		function open() {
			ov.classList.add('open', 'opening');
			requestAnimationFrame(function () { requestAnimationFrame(function () { ov.classList.remove('opening'); }); });
		}
		function close() {
			if (!ov.classList.contains('open')) return;
			ov.classList.add('closing');
			setTimeout(function () { ov.classList.remove('open', 'closing'); }, 300);
		}
		$$('a[data-overlay]').forEach(function (a) {
			a.addEventListener('click', function (e) {
				e.preventDefault();
				ov.classList.contains('open') ? close() : open();
			});
		});
		$$('text-icon[icon="close"]', ov).forEach(function (t) { t.addEventListener('click', close); });
		ov.addEventListener('click', function (e) { if (!content.contains(e.target)) close(); });
		document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { close(); if (qv) closeQV(); } });
	}

	/* ---------- run ---------- */
	function layout() {
		sizeBase();
		mobilePadding();
		adjustForPin();
		$$('gallery-justify').forEach(layoutJustify);
		$$('gallery-slideshow').forEach(layoutSlideshow);
	}

	function init() {
		sizeBase();
		$$('text-icon[icon="close"]').forEach(function (t) {
			t.innerHTML = '<svg viewBox="0 0 10 10"><line x1="1" y1="1" x2="9" y2="9"/><line x1="9" y1="1" x2="1" y2="9"/></svg>';
		});
		setupColumns();
		$$('media-item').forEach(buildMedia);
		buildQuickView();
		$$('media-item.zoomable').forEach(function (it) {
			it.querySelector('.media-frame').addEventListener('click', function () { openQV(it); });
		});
		setupOverlay();
		layout();
		window.addEventListener('resize', layout);
		window.addEventListener('scroll', function () {
			if (qv.classList.contains('open') && Math.abs(window.scrollY - qv._scrollY) > 30) closeQV();
		}, { passive: true });
		if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);
	}

	sizeBase();
	if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
	else init();
})();
