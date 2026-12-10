(() => {
    "use strict";

    const $ = id => document.getElementById(id);

    const music = $("audio");
    const playBtn = $("play-btn");
    const progress = $("progress");

    music.volume = 0.7;


    // Music player

    function formatTime(seconds) {
        if (!Number.isFinite(seconds)) return "0:00";

        const minutes = Math.floor(seconds / 60);
        const remaining = Math.floor(seconds % 60);

        return minutes + ":" + String(remaining).padStart(2, "0");
    }

    function updateMusicTime() {

        $("current-time").textContent = formatTime(music.currentTime);
        $("duration").textContent = formatTime(music.duration);

        const percent = music.duration > 0
            ? music.currentTime / music.duration * 100
            : 0;

        progress.value = percent;

        progress.style.background =
            `linear-gradient(to right, #F5F2E9 ${percent}%, #51514D ${percent}%)`;
    }

    function updateMusicButton() {

        playBtn.textContent = music.paused ? "▶" : "Ⅱ";

        playBtn.setAttribute(
            "aria-label",
            music.paused ? "Play music" : "Pause music"
        );
    }

    music.addEventListener("timeupdate", updateMusicTime);
    music.addEventListener("loadedmetadata", updateMusicTime);
    music.addEventListener("durationchange", updateMusicTime);
    music.addEventListener("play", updateMusicButton);
    music.addEventListener("pause", updateMusicButton);

    progress.addEventListener("input", () => {

        if (Number.isFinite(music.duration)) {
            music.currentTime =
                Number(progress.value) / 100 * music.duration;
        }

    });

    playBtn.addEventListener("click", () => {

        removeAutoplay();

        if (music.paused) {
            stopMix();
            music.play().catch(updateMusicButton);
        } else {
            music.pause();
        }

    });


    // Sound mixer

    const mixBtn = $("mix-toggle");

    const layers = [
        {
            audio: $("mix-music"),
            slider: $("music-volume"),
            label: $("music-value"),
            initial: 0
        },
        {
            audio: $("wind-sound"),
            slider: $("wind-volume"),
            label: $("wind-value"),
            initial: 50
        },
        {
            audio: $("breath-sound"),
            slider: $("breath-volume"),
            label: $("breath-value"),
            initial: 30
        }
    ];

    let mixPlaying = false;
    let mixRequest = 0;

    function updateMixButton() {

        mixBtn.textContent = mixPlaying ? "Ⅱ PAUSE" : "▶ PLAY";

        mixBtn.setAttribute(
            "aria-pressed",
            String(mixPlaying)
        );

        mixBtn.setAttribute(
            "aria-label",
            mixPlaying ? "Pause soundscape" : "Play soundscape"
        );
    }

    function showMixError(message) {

        const error = $("mix-error");

        if (!error) return;

        error.textContent = message;
        error.hidden = !message;
    }

    function stopMix() {

        mixRequest++;
        mixPlaying = false;

        layers.forEach(layer => {
            layer.audio.pause();
        });

        updateMixButton();
    }

    async function startMix() {

        removeAutoplay();
        music.pause();
        showMixError("");

        const activeLayers = layers.filter(layer =>
            Number(layer.slider.value) > 0
        );

        if (!activeLayers.length) {
            showMixError("Adjust a sound level.");
            return;
        }

        const request = ++mixRequest;

        mixPlaying = true;
        updateMixButton();

        const results = await Promise.allSettled(
            activeLayers.map(layer => {

                layer.audio.volume =
                    Number(layer.slider.value) / 100;

                return layer.audio.play();

            })
        );

        if (request !== mixRequest) return;

        mixPlaying = layers.some(layer => !layer.audio.paused);

        updateMixButton();

        if (!mixPlaying) {
            showMixError("Audio unavailable.");
        } else if (results.some(result => result.status === "rejected")) {
            showMixError("Some sounds are unavailable.");
        }
    }

    mixBtn.addEventListener("click", () => {

        if (mixPlaying) {
            stopMix();
        } else {
            startMix();
        }

    });


    // Volume controls

    function updateLayer(layer) {

        const value = Number(layer.slider.value);

        layer.label.textContent = value + "%";
        layer.slider.style.setProperty("--level", value + "%");

        layer.audio.volume = value / 100;

        if (value === 0) {

            layer.audio.pause();

        } else if (mixPlaying && layer.audio.paused) {

            layer.audio.play().catch(() => {
                showMixError("Sound unavailable.");
            });

        }
    }

    layers.forEach(layer => {

        updateLayer(layer);

        layer.slider.addEventListener("input", () => {

            updateLayer(layer);

            if (layers.every(item => Number(item.slider.value) === 0)) {
                stopMix();
            }

        });

    });

    $("reset-mix").addEventListener("click", () => {

        showMixError("");

        layers.forEach(layer => {

            layer.slider.value = layer.initial;
            updateLayer(layer);

        });

    });


    // Autoplay

    function removeAutoplay() {
        document.removeEventListener("pointerdown", autoplayFallback);
    }

    function autoplayFallback(event) {

        if (event.target.closest("button, input, a, .preparation")) {
            return;
        }

        removeAutoplay();

        if (music.paused && !mixPlaying) {
            music.play().catch(() => {});
        }
    }

    document.addEventListener("pointerdown", autoplayFallback);

    music.play()
        .then(removeAutoplay)
        .catch(() => {});


    // Hide player near footer

    const player = $("global-player");
    const footer = $("page-footer");

    if (player && footer && "IntersectionObserver" in window) {

        const footerObserver = new IntersectionObserver(entries => {

            entries.forEach(entry => {

                player.classList.toggle(
                    "player-hidden",
                    entry.isIntersecting
                );

            });

        });

        footerObserver.observe(footer);
    }

    window.addEventListener("pagehide", () => {
        music.pause();
        stopMix();
    });

    updateMusicTime();
    updateMusicButton();
    updateMixButton();

})();


// Growth interaction

document.addEventListener("DOMContentLoaded", () => {

    const hero = document.querySelector(".grow-hero");
    const video = document.querySelector(".grow-hero video");

    const section = document.getElementById("grow-experience");
    const interaction = document.getElementById("grow-interaction");
    const branchLayer = document.getElementById("grow-branches");

    const status = document.getElementById("grow-status");
    const meter = document.querySelector(".grow-meter-fill");
    const resetButton = document.getElementById("grow-reset");

    if (!interaction || !branchLayer) return;

    const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    );

    const settings = {
        growTime: 5500,
        resetTime: 900,
        fps: 30
    };

    let growth = 0;
    let holding = false;
    let resetting = false;

    let frame = null;
    let lastTime = 0;
    let lastDraw = 0;

    let activePointer = null;
    let activeKey = null;

    let heroVisible = false;

    const branches = [];


    // Video

    function updateVideo() {

        if (!video) return;

        if (
            heroVisible &&
            !document.hidden &&
            !reducedMotion.matches
        ) {

            video.play().catch(() => {});

        } else {

            video.pause();

        }
    }


    // Branch shapes

    const branchPaths = [

        // Main stems

        {
            d: "M260 600 C230 480 310 360 240 210 S210 70 260 10",
            start: 0.02,
            end: 0.85
        },
        {
            d: "M730 600 C760 480 650 370 720 230 S800 100 760 20",
            start: 0.08,
            end: 0.95
        },
        {
            d: "M500 600 C460 480 540 350 490 210 S430 90 480 0",
            start: 0.15,
            end: 1
        },

        // Left branches

        {
            d: "M253 480 Q160 430 95 300",
            start: 0.18,
            end: 0.55
        },
        {
            d: "M268 380 Q350 300 390 170",
            start: 0.28,
            end: 0.68
        },
        {
            d: "M240 210 Q130 160 85 40",
            start: 0.48,
            end: 0.9
        },
        {
            d: "M180 415 Q95 390 25 320",
            start: 0.35,
            end: 0.72
        },
        {
            d: "M330 300 Q390 280 440 210",
            start: 0.42,
            end: 0.8
        },

        // Right branches

        {
            d: "M735 480 Q850 420 900 280",
            start: 0.2,
            end: 0.62
        },
        {
            d: "M700 350 Q610 290 580 160",
            start: 0.3,
            end: 0.72
        },
        {
            d: "M735 200 Q860 130 920 20",
            start: 0.5,
            end: 0.95
        },
        {
            d: "M840 390 Q930 350 990 240",
            start: 0.4,
            end: 0.85
        },
        {
            d: "M630 280 Q560 230 520 120",
            start: 0.45,
            end: 0.9
        },

        // Center branches

        {
            d: "M495 420 Q400 380 330 260",
            start: 0.4,
            end: 0.8
        },
        {
            d: "M505 330 Q580 280 650 200",
            start: 0.5,
            end: 0.95
        },
        {
            d: "M475 170 Q390 100 360 20",
            start: 0.65,
            end: 1
        }

    ];


    // Create SVG paths

    branchPaths.forEach(data => {

        const path = document.createElementNS(
            "http://www.w3.org/2000/svg",
            "path"
        );

        path.setAttribute("d", data.d);

        branchLayer.appendChild(path);

        const length = path.getTotalLength();

        path.style.strokeDasharray = length;
        path.style.strokeDashoffset = length;
        path.style.opacity = 0;

        branches.push({
            path,
            length,
            start: data.start,
            end: data.end
        });

    });


    function clamp(value, min, max) {
        return Math.max(min, Math.min(max, value));
    }

    function ease(value) {
        return value * value * (3 - 2 * value);
    }

    function setStatus(value) {

        if (status && status.textContent !== value) {
            status.textContent = value;
        }

    }


    // Image and branch growth

    function render() {

        const progressOne = ease(
            clamp(growth / 0.88, 0, 1)
        );

        const progressTwo = ease(
            clamp((growth - 0.08) / 0.92, 0, 1)
        );

        interaction.style.setProperty(
            "--growth",
            growth.toFixed(4)
        );

        interaction.style.setProperty(
            "--reveal-one",
            `${78 * (1 - progressOne)}%`
        );

        interaction.style.setProperty(
            "--reveal-two",
            `${86 * (1 - progressTwo)}%`
        );

        interaction.style.setProperty(
            "--photo-scale",
            0.94 + growth * 0.06
        );

        interaction.style.setProperty(
            "--photo-opacity",
            0.65 + growth * 0.35
        );

        branches.forEach(branch => {

            const progress = ease(
                clamp(
                    (growth - branch.start) /
                    (branch.end - branch.start),
                    0,
                    1
                )
            );

            branch.path.style.strokeDashoffset =
                branch.length * (1 - progress);

            branch.path.style.opacity =
                progress > 0 ? 1 : 0;

        });

        if (meter) {
            meter.style.transform = `scaleX(${growth})`;
        }
    }


    // Animation

    function animate(time) {

        const delta = lastTime
            ? Math.min(time - lastTime, 50)
            : 16;

        lastTime = time;

        if (resetting) {

            growth = Math.max(
                0,
                growth - delta / settings.resetTime
            );

        } else if (holding) {

            growth = Math.min(
                1,
                growth + delta / settings.growTime
            );

        }

        if (time - lastDraw >= 1000 / settings.fps) {

            render();
            lastDraw = time;

        }

        if (growth >= 1 && !resetting) {

            growth = 1;
            holding = false;

            setStatus("GROWTH");

            render();
            stopAnimation();

            return;
        }

        if (resetting && growth <= 0) {

            growth = 0;
            resetting = false;

            setStatus("GROW");

            render();
            stopAnimation();

            return;
        }

        if (!holding && !resetting) {

            render();
            stopAnimation();

            return;
        }

        frame = requestAnimationFrame(animate);
    }

    function startAnimation() {

        if (frame !== null) return;

        lastTime = 0;
        lastDraw = 0;

        frame = requestAnimationFrame(animate);
    }

    function stopAnimation() {

        if (frame !== null) {
            cancelAnimationFrame(frame);
        }

        frame = null;
        lastTime = 0;
        lastDraw = 0;
    }


    // Press and hold

    function startGrowth() {

        if (growth >= 1 || holding) return;

        resetting = false;

        if (reducedMotion.matches) {

            growth = Math.min(1, growth + 0.25);

            render();

            setStatus(growth >= 1 ? "GROWTH" : "GROW");

            return;
        }

        holding = true;

        setStatus("GROWING");

        startAnimation();
    }

    function stopGrowth() {

        holding = false;

        activePointer = null;
        activeKey = null;

        if (!resetting) {

            stopAnimation();
            render();

            setStatus(growth >= 1 ? "GROWTH" : "GROW");

        }
    }


    // Mouse and touch

    interaction.addEventListener("pointerdown", event => {

        if (
            !event.isPrimary ||
            event.button !== 0 ||
            activePointer !== null ||
            activeKey !== null
        ) return;

        activePointer = event.pointerId;

        try {
            interaction.setPointerCapture(event.pointerId);
        } catch (error) {}

        startGrowth();

    });

    function releasePointer(event) {

        if (event.pointerId === activePointer) {
            stopGrowth();
        }

    }

    window.addEventListener("pointerup", releasePointer);
    window.addEventListener("pointercancel", releasePointer);

    interaction.addEventListener(
        "lostpointercapture",
        releasePointer
    );


    // Keyboard

    interaction.addEventListener("keydown", event => {

        if (event.key !== " " && event.key !== "Enter") return;

        event.preventDefault();

        if (
            event.repeat ||
            activePointer !== null ||
            activeKey !== null
        ) return;

        activeKey = event.key;

        startGrowth();

    });

    window.addEventListener("keyup", event => {

        if (event.key === activeKey) {
            stopGrowth();
        }

    });

    interaction.addEventListener("blur", stopGrowth);


    // Reset

    if (resetButton) {

        resetButton.addEventListener("click", () => {

            stopGrowth();

            if (reducedMotion.matches || growth <= 0) {

                growth = 0;
                resetting = false;

                stopAnimation();
                render();

                setStatus("GROW");

                return;
            }

            resetting = true;

            setStatus("RESETTING");

            startAnimation();

        });

    }

    interaction.addEventListener("dragstart", event => {
        event.preventDefault();
    });

    interaction.addEventListener("contextmenu", event => {
        event.preventDefault();
    });


    // Visibility

    if ("IntersectionObserver" in window) {

        const observer = new IntersectionObserver(entries => {

            entries.forEach(entry => {

                if (entry.target === hero) {

                    heroVisible =
                        entry.isIntersecting &&
                        entry.intersectionRatio >= 0.1;

                    updateVideo();
                }

                if (entry.target === section && !entry.isIntersecting) {

                    resetting = false;

                    stopGrowth();

                }

            });

        }, { threshold: [0, 0.1] });

        if (hero) observer.observe(hero);
        if (section) observer.observe(section);

    } else {

        heroVisible = true;
        updateVideo();

    }

    document.addEventListener("visibilitychange", () => {

        updateVideo();

        if (document.hidden) {

            resetting = false;

            stopGrowth();

        }

    });

    window.addEventListener("blur", () => {

        resetting = false;

        stopGrowth();

    });

    if (reducedMotion.addEventListener) {

        reducedMotion.addEventListener("change", () => {

            resetting = false;

            stopGrowth();
            updateVideo();

        });

    }

    render();

});