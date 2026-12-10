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


// Pulse interaction

document.addEventListener("DOMContentLoaded", () => {

    const hero = document.querySelector(".pulse-hero");
    const video = document.querySelector(".pulse-hero video");

    const interaction = document.getElementById("pulse-interaction");
    const waveLayer = document.querySelector(".pulse-wave-layer");
    const photos = document.querySelectorAll(".pulse-photo");

    const meter = document.querySelector(".pulse-meter-fill");
    const status = document.getElementById("pulse-status");
    const section = document.getElementById("pulse-experience");

    if (!interaction || !waveLayer) return;

    const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    );

    const settings = {
        waveCount: 5,
        waveDelay: 150,
        maxWaves: 25,
        pulseScale: 1.09,
        pulseDuration: 950
    };

    let heroVisible = false;
    let statusTimer = null;
    let meterAnimation = null;

    const photoAnimations = new Map();


    // Video

    function updateVideo() {

        if (!video) return;

        const shouldPlay =
            heroVisible &&
            !document.hidden &&
            !reducedMotion.matches;

        if (shouldPlay) {

            if (video.paused) {
                video.play().catch(() => {});
            }

        } else {

            video.pause();

        }
    }


    // Water ripples

    function createRipple(x, y) {

        if (reducedMotion.matches) return;

        const rect = interaction.getBoundingClientRect();

        const radius = Math.hypot(
            Math.max(x, rect.width - x),
            Math.max(y, rect.height - y)
        );

        const size = radius * 2.1;

        for (let i = 0; i < settings.waveCount; i++) {

            while (waveLayer.children.length >= settings.maxWaves) {
                waveLayer.firstElementChild.remove();
            }

            const wave = document.createElement("div");

            wave.className = "pulse-wave";

            wave.style.left = `${x}px`;
            wave.style.top = `${y}px`;

            wave.style.setProperty("--wave-size", `${size}px`);

            wave.style.setProperty(
                "--wave-delay",
                `${i * settings.waveDelay}ms`
            );

            waveLayer.appendChild(wave);

            wave.addEventListener(
                "animationend",
                () => wave.remove(),
                { once: true }
            );
        }
    }


    // Heartbeat movement

    function animatePhotos() {

        if (reducedMotion.matches) return;

        photos.forEach((photo, index) => {

            const previous = photoAnimations.get(photo);

            if (previous) {
                previous.cancel();
            }

            const animation = photo.animate(
                [
                    {
                        transform: "scale(1)",
                        offset: 0
                    },
                    {
                        transform: `scale(${settings.pulseScale})`,
                        offset: 0.15
                    },
                    {
                        transform: "scale(1.01)",
                        offset: 0.30
                    },
                    {
                        transform: "scale(1.055)",
                        offset: 0.43
                    },
                    {
                        transform: "scale(1)",
                        offset: 1
                    }
                ],
                {
                    duration: settings.pulseDuration,
                    delay: index * 100,
                    easing: "ease-in-out",
                    fill: "none"
                }
            );

            photoAnimations.set(photo, animation);

            animation.onfinish = () => {

                if (photoAnimations.get(photo) === animation) {
                    photoAnimations.delete(photo);
                }

            };

        });
    }


    // Pulse meter

    function animateMeter() {

        if (!meter) return;

        if (meterAnimation) {
            meterAnimation.cancel();
        }

        if (reducedMotion.matches) return;

        meterAnimation = meter.animate(
            [
                { transform: "scaleX(0)", offset: 0 },
                { transform: "scaleX(1)", offset: 0.15 },
                { transform: "scaleX(0.2)", offset: 0.30 },
                { transform: "scaleX(0.7)", offset: 0.43 },
                { transform: "scaleX(0)", offset: 1 }
            ],
            {
                duration: settings.pulseDuration,
                easing: "ease-in-out"
            }
        );
    }


    function triggerPulse(x, y) {

        createRipple(x, y);
        animatePhotos();
        animateMeter();

        if (status) {

            status.textContent = "PULSING";

            clearTimeout(statusTimer);

            statusTimer = setTimeout(() => {
                status.textContent = "PULSE";
            }, 1000);

        }
    }


    // Mouse and touch

    interaction.addEventListener("click", event => {

        const rect = interaction.getBoundingClientRect();

        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;

        triggerPulse(x, y);

    });


    // Keyboard

    interaction.addEventListener("keydown", event => {

        if (event.key !== " " && event.key !== "Enter") return;

        event.preventDefault();

        if (event.repeat) return;

        const rect = interaction.getBoundingClientRect();

        triggerPulse(
            rect.width / 2,
            rect.height / 2
        );

    });

    interaction.addEventListener("dragstart", event => {
        event.preventDefault();
    });

    interaction.addEventListener("contextmenu", event => {
        event.preventDefault();
    });


    // Reset

    function resetInteraction() {

        waveLayer.replaceChildren();

        photoAnimations.forEach(animation => {
            animation.cancel();
        });

        photoAnimations.clear();

        if (meterAnimation) {

            meterAnimation.cancel();
            meterAnimation = null;

        }

        clearTimeout(statusTimer);

        if (status) {
            status.textContent = "PULSE";
        }
    }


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
                    resetInteraction();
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
            resetInteraction();
        }

    });

    if (reducedMotion.addEventListener) {

        reducedMotion.addEventListener("change", () => {

            resetInteraction();
            updateVideo();

        });

    }

});