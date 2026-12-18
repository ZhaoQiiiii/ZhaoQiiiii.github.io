/* Zhaoqi Wang — homepage interactions */
(function () {
    'use strict';

    var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* ---------- smooth anchor scrolling ---------- */
    document.querySelectorAll('a[href^="#"]:not(.skip-link)').forEach(function (anchor) {
        anchor.addEventListener('click', function (event) {
            var href = anchor.getAttribute('href');
            if (!href || href.length < 2) {
                event.preventDefault();
                return;
            }
            var target = document.querySelector(href);
            if (!target) return;
            event.preventDefault();
            target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
            if (history.replaceState) history.replaceState(null, '', href);
        });
    });

    /* ---------- back to top ---------- */
    var backToTop = document.getElementById('backToTop');

    function onScroll() {
        if (backToTop) {
            backToTop.classList.toggle('visible', window.scrollY > 500);
        }
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    if (backToTop) {
        backToTop.addEventListener('click', function () {
            window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
        });
    }

    /* ---------- teaser lightbox ---------- */
    var lightbox = document.getElementById('lightbox');
    var lightboxImage = document.getElementById('lightboxImage');
    var zoomTrigger = null;
    var lightboxClosing = false;

    /* Map a rect onto another one: the transform that makes an element
       centred on toRect look like it sits at fromRect. */
    function zoomTransform(fromRect, toRect) {
        var scale = fromRect.width / toRect.width;
        var dx = (fromRect.left + fromRect.width / 2) - (toRect.left + toRect.width / 2);
        var dy = (fromRect.top + fromRect.height / 2) - (toRect.top + toRect.height / 2);
        return 'translate(' + dx + 'px, ' + dy + 'px) scale(' + scale + ')';
    }

    function openLightbox(trigger) {
        var thumb = trigger.querySelector('img');
        if (!thumb || !lightbox || !lightboxImage || !lightbox.hidden) return;

        lightboxImage.src = thumb.currentSrc || thumb.src;
        lightboxImage.alt = thumb.alt || '';
        zoomTrigger = trigger;
        lightbox.hidden = false;
        lightbox.style.opacity = '0';
        document.body.style.overflow = 'hidden';
        lightbox.focus();

        function animateIn() {
            var thumbRect = thumb.getBoundingClientRect();
            var targetRect = lightboxImage.getBoundingClientRect();
            if (!targetRect.width) return;
            var duration = reduced ? 0 : 400;
            lightbox.style.opacity = '';
            lightbox.animate(
                [{ opacity: 0 }, { opacity: 1 }],
                { duration: duration, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)' }
            );
            lightboxImage.animate(
                [{ transform: zoomTransform(thumbRect, targetRect) }, { transform: 'none' }],
                { duration: duration, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)' }
            );
        }

        if (lightboxImage.complete && lightboxImage.naturalWidth) {
            animateIn();
        } else {
            lightboxImage.addEventListener('load', animateIn, { once: true });
        }
    }

    function closeLightbox() {
        if (!lightbox || lightbox.hidden || lightboxClosing) return;
        lightboxClosing = true;

        var trigger = zoomTrigger;
        var thumb = trigger && trigger.querySelector('img');
        var duration = reduced ? 0 : 340;

        function finish() {
            lightbox.hidden = true;
            lightbox.style.opacity = '';
            lightboxImage.getAnimations().forEach(function (animation) { animation.cancel(); });
            lightboxImage.removeAttribute('src');
            document.body.style.overflow = '';
            if (trigger) trigger.focus();
            zoomTrigger = null;
            lightboxClosing = false;
        }

        if (!thumb || !lightboxImage.getBoundingClientRect().width) {
            finish();
            return;
        }

        var thumbRect = thumb.getBoundingClientRect();
        var imageRect = lightboxImage.getBoundingClientRect();
        var imageAnimation = lightboxImage.animate(
            [{ transform: 'none', opacity: 1 },
             { transform: zoomTransform(thumbRect, imageRect), opacity: 0.35 }],
            { duration: duration, easing: 'cubic-bezier(0.4, 0, 0.2, 1)', fill: 'forwards' }
        );
        lightbox.animate(
            [{ opacity: 1 }, { opacity: 0 }],
            { duration: duration, easing: 'cubic-bezier(0.4, 0, 0.2, 1)' }
        );
        imageAnimation.finished.then(finish, finish);
    }

    document.querySelectorAll('.thumb-zoom').forEach(function (trigger) {
        trigger.addEventListener('click', function () { openLightbox(trigger); });
    });

    if (lightbox) {
        lightbox.addEventListener('click', closeLightbox);
        document.addEventListener('keydown', function (event) {
            if (event.key === 'Escape') closeLightbox();
        });
    }

    /* ---------- reveal on scroll ---------- */
    var reveals = document.querySelectorAll('.reveal');
    if (reduced || !('IntersectionObserver' in window)) {
        reveals.forEach(function (el) { el.classList.add('visible'); });
    } else {
        var observer = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                    entry.target.classList.add('visible');
                    observer.unobserve(entry.target);
                }
            });
        }, { threshold: 0.08, rootMargin: '0px 0px -40px 0px' });
        reveals.forEach(function (el) { observer.observe(el); });
    }

    /* ---------- WeChat: click to copy ID ---------- */
    var wechatBtn = document.getElementById('wechatBtn');
    if (wechatBtn) {
        var wechatTip = wechatBtn.querySelector('.wechat-tip');
        var wechatTimer = null;
        var wechatFlash = function (text) {
            if (!wechatTip) return;
            wechatTip.textContent = text;
            wechatBtn.classList.add('copied');
            clearTimeout(wechatTimer);
            wechatTimer = setTimeout(function () {
                wechatBtn.classList.remove('copied');
            }, 1500);
        };
        wechatBtn.addEventListener('click', function () {
            var id = wechatBtn.getAttribute('data-wechat') || '';
            function legacyCopy() {
                var field = document.createElement('textarea');
                field.value = id;
                field.setAttribute('readonly', '');
                field.style.position = 'fixed';
                field.style.opacity = '0';
                document.body.appendChild(field);
                field.select();
                var copied = false;
                try { copied = document.execCommand('copy'); } catch (e) {}
                document.body.removeChild(field);
                return copied;
            }
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(id).then(function () {
                    wechatFlash('Copied!');
                }, function () {
                    wechatFlash(legacyCopy() ? 'Copied!' : (id || 'No ID'));
                });
            } else {
                wechatFlash(legacyCopy() ? 'Copied!' : (id || 'No ID'));
            }
        });
    }

    /* ---------- CV language menu ---------- */
    var cvMenu = document.getElementById('cvMenu');
    var cvBtn = document.getElementById('cvBtn');
    if (cvMenu && cvBtn) {
        var setCvOpen = function (open) {
            cvMenu.classList.toggle('open', open);
            cvBtn.setAttribute('aria-expanded', String(open));
        };
        cvBtn.addEventListener('click', function (event) {
            event.stopPropagation();
            setCvOpen(!cvMenu.classList.contains('open'));
        });
        document.addEventListener('click', function (event) {
            if (!cvMenu.contains(event.target)) setCvOpen(false);
        });
        document.addEventListener('keydown', function (event) {
            if (event.key === 'Escape') setCvOpen(false);
        });
        cvMenu.querySelectorAll('a').forEach(function (link) {
            link.addEventListener('click', function () { setCvOpen(false); });
        });
    }

    /* ---------- footer metadata ---------- */
    var year = document.getElementById('year');
    if (year) year.textContent = String(new Date().getFullYear());

    var updated = document.getElementById('last-updated');
    if (updated) {
        var date = new Date(document.lastModified);
        if (!isNaN(date.getTime())) {
            var month = String(date.getMonth() + 1).padStart(2, '0');
            var day = String(date.getDate()).padStart(2, '0');
            updated.textContent = date.getFullYear() + '-' + month + '-' + day;
        }
    }

    /* Only hide reveal elements once this script has initialized successfully.
       If this file 404s or throws early, the page keeps its visible no-js state. */
    document.documentElement.classList.replace('no-js', 'js');
})();
