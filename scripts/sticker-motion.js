// Progressive enhancement: content remains visible if JavaScript fails or is disabled.
(() => {
    if (!('IntersectionObserver' in window) || !Element.prototype.animate) return;
    const preference = matchMedia('(prefers-reduced-motion: reduce)');
    const running = new Set();
    const revealSelector = [
        '.intro > *', '.vendors-intro > *', '.schedule-intro > *', '.tickets-intro > *',
        '.highlights > h1', '.highlight-grid > img', '.highlight-text',
        '.event-info', '.event-right', '.tickets-button-container',
        '.category-label', '.vendor-card', '.saturday-title', '.sunday-title',
        '.schedule-event', '.ticket-card', '.includes-item', '.back-to-top'
    ].join(',');
    const reveals = [...document.querySelectorAll(revealSelector)];
    const stickers = [...document.querySelectorAll('img[src$="heart.svg"], img[src$="star.svg"], img[src$="button.svg"], img[src$="bow.svg"]')];
    const visibleStickers = new Set();
    const readyImages = new WeakSet();

    function land(element, index, decoration = false) {
        if (preference.matches) return;
        const animation = element.animate([
            { opacity: 0, translate: `0 ${decoration ? -12 : 24}px`, rotate: `${index % 2 ? 3 : -3}deg`, scale: '.96', offset: 0 },
            { opacity: 1, translate: '0 -2px', rotate: `${index % 2 ? -.5 : .5}deg`, scale: '1.012', offset: .74 },
            { opacity: 1, translate: '0 0', rotate: '0deg', scale: '1', offset: 1 }
        ], { duration: 640, easing: 'cubic-bezier(.22,.75,.2,1)' });
        running.add(animation);
        animation.finished.catch(() => {}).finally(() => running.delete(animation));
    }

    function revealWhenReady(element, index, decoration = false) {
        if (element.tagName !== 'IMG' || element.complete) {
            land(element, index, decoration);
        } else if (!readyImages.has(element)) {
            readyImages.add(element);
            element.addEventListener('load', () => {
                const rect = element.getBoundingClientRect();
                if (rect.bottom > 0 && rect.top < innerHeight) land(element, index, decoration);
            }, { once: true });
        }
    }

    const revealObserver = new IntersectionObserver(entries => {
        for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            revealWhenReady(entry.target, reveals.indexOf(entry.target));
            revealObserver.unobserve(entry.target);
        }
    }, { threshold: .12, rootMargin: '0px 0px -24px 0px' });
    reveals.forEach(element => revealObserver.observe(element));

    function syncStickers() {
        stickers.forEach(element => {
            element.toggleAttribute('data-sticker-visible', visibleStickers.has(element) && !preference.matches);
            element.toggleAttribute('data-sticker-paused', document.hidden);
        });
    }
    const landed = new WeakSet();
    const stickerObserver = new IntersectionObserver(entries => {
        for (const entry of entries) {
            const element = entry.target;
            if (entry.isIntersecting) {
                visibleStickers.add(element);
                if (!landed.has(element)) {
                    // Entry uses opacity/scale only so idle motion can keep its own transform.
                    if (!preference.matches) {
                        const a = element.animate([{ opacity: 0, scale: '.88' }, { opacity: 1, scale: '1.035', offset: .7 }, { opacity: 1, scale: '1' }], { duration: 680, easing: 'ease-out' });
                        running.add(a); a.finished.catch(() => {}).finally(() => running.delete(a));
                    }
                    landed.add(element);
                }
            } else visibleStickers.delete(element);
        }
        syncStickers();
    }, { threshold: .1 });
    stickers.forEach((element, index) => {
        element.dataset.stickerIdle = /(?:button|bow)\.svg$/.test(element.getAttribute('src')) ? 'sway' : 'bob';
        element.style.setProperty('--sticker-phase', `${-(index % 5) * 1.3}s`);
        stickerObserver.observe(element);
    });
    preference.addEventListener('change', () => {
        if (preference.matches) running.forEach(animation => animation.cancel());
        syncStickers();
    });
    document.addEventListener('visibilitychange', () => {
        running.forEach(animation => document.hidden ? animation.pause() : animation.play());
        syncStickers();
    });
})();
