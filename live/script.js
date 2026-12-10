(() => {
    'use strict';

    const $ = id => document.getElementById(id);

    let quantity = 1;
    const form = $('ticket-form');

    function update() {
        const price = Number(form.elements.ticket.value);

        $('quantity').textContent = quantity;
        $('total').textContent = '$' + (price * quantity).toFixed(2);

        $('minus').disabled = quantity <= 1;
        $('plus').disabled = quantity >= 6;

        $('ticket-result').hidden = true;
    }

    $('minus').addEventListener('click', () => {
        quantity = Math.max(1, quantity - 1);
        update();
    });

    $('plus').addEventListener('click', () => {
        quantity = Math.min(6, quantity + 1);
        update();
    });

    form.addEventListener('change', update);

    form.addEventListener('submit', e => {
        e.preventDefault();

        $('ticket-result').textContent =
            'Demo selection: ' +
            quantity +
            ' ticket(s), ' +
            $('total').textContent +
            '. No reservation or payment has been made.';

        $('ticket-result').hidden = false;
    });

    update();

})();


// ========================================
// PAPER FLUTTER
// ========================================

(() => {

    const grid = document.querySelector('.poster-grid');

    if (!grid) return;

    const reduced = matchMedia(
        '(prefers-reduced-motion: reduce)'
    );

    const papers = [];

    const STRENGTH = 0.35;
    const SPEED = 0.6;
    const FPS = 24;

    let visible = false;
    let frame = 0;
    let last = 0;

    let wind = 0;
    let target = 0;


    // POSTER SETUP

    function setup(figure, index) {

        const img = figure.querySelector('img');

        if (!img) return;

        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');

        if (!ctx) return;

        figure.append(canvas);

        const p = {
            figure,
            img,
            canvas,
            ctx,
            index
        };

        papers.push(p);


        function resize() {

            const w = Math.min(
                720,
                Math.round(
                    figure.clientWidth *
                    Math.min(devicePixelRatio || 1, 1.5)
                )
            );

            if (!w) return;

            p.w = w;
            p.h = Math.round(w * 1.5);
            p.pad = Math.round(w * 0.08);

            canvas.width = w + 2 * p.pad;
            canvas.height = Math.round(p.h * 1.08);

            if (img.complete && img.naturalWidth) {

                draw(p, 0);

                figure.classList.add('paper-ready');

            }
        }

        img.addEventListener('load', resize);

        if ('ResizeObserver' in window) {
            new ResizeObserver(resize).observe(figure);
        }

        resize();

    }


    // PAPER MOVEMENT

    function draw(p, time) {

        if (!p.w || !p.img.naturalWidth) return;

        const {
            ctx,
            w,
            h,
            pad,
            img,
            index
        } = p;

        ctx.clearRect(
            0,
            0,
            p.canvas.width,
            p.canvas.height
        );

        const t = time * SPEED;

        const n = 64;

        const phase = index * 2.4;

        const amp = (
            0.65 +
            0.35 * Math.sin(t * 1.1 + phase) +
            wind * 0.12
        ) * STRENGTH;


        function point(u) {

            const envelope = u * u * u;

            const wave =
                Math.sin(t * 4.1 - u * 8.4 + phase) +
                0.18 * Math.sin(t * 7.3 - u * 15 + phase);

            return {

                x:
                    pad +
                    w * 0.042 *
                    envelope *
                    wave *
                    amp,

                y:
                    h * u -
                    h * 0.035 *
                    envelope *
                    (
                        1 +
                        Math.sin(t * 3.3 - u * 7 + phase)
                    ) *
                    amp,

                scale:
                    1 -
                    0.035 *
                    envelope *
                    (
                        1 +
                        Math.sin(t * 4.1 - u * 8.4 + phase)
                    ) *
                    amp

            };

        }


        for (let i = 0; i < n; i++) {

            const a = point(i / n);
            const b = point((i + 1) / n);

            const dy = b.y - a.y;

            if (dy <= 0) continue;

            const sw = img.naturalWidth;
            const sh = img.naturalHeight / n;

            const width = w * a.scale;

            ctx.save();

            ctx.setTransform(
                1,
                0,
                (b.x - a.x) / dy,
                1,
                a.x + (w - width) / 2,
                a.y
            );

            ctx.drawImage(
                img,
                0,
                i * sh,
                sw,
                Math.min(
                    sh + 0.6,
                    img.naturalHeight - i * sh
                ),
                0,
                0,
                width,
                dy + 0.8
            );


            // SUBTLE PAPER SHADING

            const shade =
                Math.sin(
                    t * 4.1 - i / n * 8.4 + phase
                ) *
                0.025 *
                (i / n) *
                amp;

            ctx.fillStyle = shade > 0
                ? `rgba(255,255,255,${shade})`
                : `rgba(0,0,0,${-shade})`;

            ctx.fillRect(
                0,
                0,
                width,
                dy + 0.8
            );

            ctx.restore();

        }

    }


    // ANIMATION LOOP

    function tick(now) {

        frame = 0;

        if (
            !visible ||
            document.hidden ||
            reduced.matches
        ) {
            return;
        }

        if (now - last >= 1000 / FPS) {

            last = now;

            wind += (target - wind) * 0.04;

            papers.forEach(p => {
                draw(p, now / 1000);
            });

        }

        frame = requestAnimationFrame(tick);

    }


    // PERFORMANCE CONTROL

    function sync() {

        if (
            visible &&
            !document.hidden &&
            !reduced.matches
        ) {

            if (!frame) {
                frame = requestAnimationFrame(tick);
            }

        } else {

            if (frame) {
                cancelAnimationFrame(frame);
                frame = 0;
            }

            if (reduced.matches) {
                papers.forEach(p => {
                    p.figure.classList.remove('paper-ready');
                });
            }

        }

        if (!reduced.matches) {
            papers.forEach(p => {
                if (p.img.complete && p.img.naturalWidth) {
                    p.figure.classList.add('paper-ready');
                }
            });
        }

    }


    // INITIALIZE POSTERS

    grid.querySelectorAll('.poster').forEach(setup);


    // CURSOR INTERACTION

    grid.addEventListener('pointerenter', () => {
        target = 0.3;
    });

    grid.addEventListener('pointerleave', () => {
        target = 0;
    });


    // STOP ANIMATION OUTSIDE VIEWPORT

    if ('IntersectionObserver' in window) {

        new IntersectionObserver(([entry]) => {

            visible = entry.isIntersecting;

            sync();

        }).observe(grid);

    } else {

        visible = true;
        sync();

    }

    document.addEventListener(
        'visibilitychange',
        sync
    );

    reduced.addEventListener?.(
        'change',
        sync
    );

})();