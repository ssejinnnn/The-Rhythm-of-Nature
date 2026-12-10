(() => {

    "use strict";

    const $ = id => document.getElementById(id);

    const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    );


    /* GLOBAL MUSIC PLAYER */

    const music = $("audio");
    const playBtn = $("play-btn");
    const progress = $("progress");

    music.volume = 0.7;


    function formatTime(seconds) {

        if (!Number.isFinite(seconds)) {
            return "0:00";
        }

        const minutes = Math.floor(seconds / 60);
        const remaining = Math.floor(seconds % 60);

        return minutes + ":" +
            String(remaining).padStart(2, "0");

    }


    function updateMusicTime() {

        $("current-time").textContent =
            formatTime(music.currentTime);

        $("duration").textContent =
            formatTime(music.duration);

        const percent =
            Number.isFinite(music.duration) &&
            music.duration > 0
                ? music.currentTime / music.duration * 100
                : 0;

        progress.value = percent;

        progress.style.background =
            `linear-gradient(
                to right,
                #F5F2E9 ${percent}%,
                #51514D ${percent}%
            )`;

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


    /* SOUNDSCAPE */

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

        mixBtn.textContent = mixPlaying
            ? "Ⅱ PAUSE"
            : "▶ PLAY";

        mixBtn.setAttribute(
            "aria-pressed",
            String(mixPlaying)
        );

        mixBtn.setAttribute(
            "aria-label",
            mixPlaying
                ? "Pause soundscape"
                : "Play soundscape"
        );

    }


    function showMixError(message) {

        const error = $("mix-error");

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


        if (request !== mixRequest) {
            return;
        }


        mixPlaying = layers.some(layer =>

            !layer.audio.paused

        );

        updateMixButton();


        if (!mixPlaying) {

            showMixError("Audio unavailable.");

        } else if (

            results.some(result =>
                result.status === "rejected"
            )

        ) {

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


    /* SOUND VOLUME */

    function updateLayer(layer) {

        const value = Number(layer.slider.value);

        layer.label.textContent = value + "%";

        layer.slider.style.setProperty(
            "--level",
            value + "%"
        );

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

            if (

                layers.every(item =>
                    Number(item.slider.value) === 0
                )

            ) {

                stopMix();

            }

        });

    });


    /* RESET SOUNDSCAPE */

    $("reset-mix").addEventListener("click", () => {

        showMixError("");

        layers.forEach(layer => {

            layer.slider.value = layer.initial;

            updateLayer(layer);

        });

    });


    /* AUTOPLAY FALLBACK */

    function removeAutoplay() {

        document.removeEventListener(
            "pointerdown",
            autoplayFallback
        );

    }


    function autoplayFallback(event) {

        if (

            event.target.closest(
                "button, input, a, .preparation"
            )

        ) {

            return;

        }

        removeAutoplay();


        if (music.paused && !mixPlaying) {

            music.play().catch(() => {});

        }

    }


    document.addEventListener(
        "pointerdown",
        autoplayFallback
    );


    music.play()
        .then(removeAutoplay)
        .catch(() => {});


    /* BREATHING MEDITATION */

    const interaction = $("breath-interaction");

    const instructions =
        document.querySelector(".breath-instructions");

    const status = $("breath-status");

    const instruction = $("breath-instruction");

    const result = $("breath-result");

    const dots = [...$("breath-dots").children];


    let count = 0;
    let holding = false;
    let completed = false;

    let pressStart = 0;
    let sessionStart = 0;

    let timer = null;
    let pointer = null;


    function updateCount() {

        $("breath-count").textContent =

            String(count).padStart(2, "0") +
            " / 05 BREATHS";


        dots.forEach((dot, index) => {

            dot.classList.toggle(
                "complete",
                index < count
            );

        });

    }


    function setBreathing(active) {

        interaction.classList.toggle(
            "inhaling",
            active
        );

        instructions.classList.toggle(
            "inhaling",
            active
        );

    }


    function ready() {

        status.textContent = "BREATHE";

        instruction.innerHTML =
            "PRESS AND HOLD THE IMAGES TO INHALE.<br>" +
            "RELEASE TO EXHALE.";

    }


    /* INHALE */

    function inhale() {

        if (holding || completed) {
            return;
        }

        clearTimeout(timer);

        holding = true;

        pressStart = performance.now();


        if (!sessionStart) {

            sessionStart = pressStart;

        }


        setBreathing(true);

        status.textContent = "INHALE";

        instruction.textContent =
            "LET THE AIR FLOW IN NATURALLY.";

    }


    /* EXHALE */

    function exhale(cancelled = false) {

        if (!holding) {
            return;
        }

        holding = false;

        setBreathing(false);


        if (cancelled) {

            ready();

            return;

        }


        status.textContent = "EXHALE";

        instruction.textContent =
            "LET THE AIR FLOW OUT NATURALLY.";


        const heldTime =
            performance.now() - pressStart;


        if (heldTime >= 500) {

            count++;

            updateCount();

        }


        const delay = reducedMotion.matches
            ? 100
            : 2800;


        if (count >= 5) {

            completed = true;

            timer = setTimeout(
                completeSession,
                delay
            );

        } else {

            timer = setTimeout(
                ready,
                delay
            );

        }

    }


    /* MOUSE AND TOUCH */

    interaction.addEventListener("pointerdown", event => {

        if (

            completed ||
            holding ||
            pointer !== null ||
            !event.isPrimary ||
            event.button !== 0

        ) {

            return;

        }


        event.preventDefault();

        pointer = event.pointerId;

        interaction.setPointerCapture(pointer);

        inhale();

    });


    interaction.addEventListener("pointerup", event => {

        if (event.pointerId !== pointer) {
            return;
        }

        pointer = null;

        exhale();

    });


    function cancelBreath() {

        pointer = null;

        exhale(true);

    }


    interaction.addEventListener(
        "pointercancel",
        cancelBreath
    );

    interaction.addEventListener(
        "lostpointercapture",
        cancelBreath
    );

    interaction.addEventListener(
        "contextmenu",
        event => event.preventDefault()
    );


    /* KEYBOARD */

    interaction.addEventListener("keydown", event => {

        if (

            event.code !== "Space" &&
            event.code !== "Enter"

        ) {

            return;

        }


        event.preventDefault();


        if (!event.repeat) {

            inhale();

        }

    });


    interaction.addEventListener("keyup", event => {

        if (

            event.code !== "Space" &&
            event.code !== "Enter"

        ) {

            return;

        }


        event.preventDefault();

        exhale();

    });


    interaction.addEventListener(
        "blur",
        cancelBreath
    );


    /* COMPLETE SESSION */

    function completeSession() {

        const seconds = Math.round(

            (performance.now() - sessionStart) / 1000

        );


        $("result-time").textContent = seconds + "s";

        instructions.hidden = true;

        result.hidden = false;

        interaction.disabled = true;


        result.scrollIntoView({

            behavior: reducedMotion.matches
                ? "auto"
                : "smooth",

            block: "center"

        });

    }


    /* REPEAT SESSION */

    $("restart-breath").addEventListener("click", () => {

        clearTimeout(timer);

        count = 0;
        holding = false;
        completed = false;

        sessionStart = 0;
        pointer = null;

        result.hidden = true;
        instructions.hidden = false;
        interaction.disabled = false;

        setBreathing(false);

        ready();

        updateCount();


        $("breath-experience").scrollIntoView({

            behavior: reducedMotion.matches
                ? "auto"
                : "smooth"

        });

    });


    /* VIDEO PERFORMANCE */

    const video = $("hero-video");

    const player = $("global-player");

    let videoVisible = true;


    function updateVideo() {

        if (

            videoVisible &&
            !document.hidden &&
            !reducedMotion.matches

        ) {

            video.play().catch(() => {});

        } else {

            video.pause();

        }

    }


    /* VISIBILITY OBSERVER */

    const observer = new IntersectionObserver(entries => {

        entries.forEach(entry => {


            if (entry.target.id === "intro") {

                videoVisible = entry.isIntersecting;

                updateVideo();

            }


            if (entry.target.id === "page-footer") {

                player.classList.toggle(

                    "player-hidden",

                    entry.isIntersecting

                );

            }

        });

    });


    observer.observe($("intro"));

    observer.observe($("page-footer"));


    document.addEventListener("visibilitychange", () => {

        updateVideo();


        if (document.hidden) {

            cancelBreath();

        }

    });


    window.addEventListener("pagehide", () => {

        music.pause();

        stopMix();

        video.pause();

        cancelBreath();

    });


    window.addEventListener("pageshow", updateVideo);


    /* INITIALIZE */

    updateMusicTime();

    updateMusicButton();

    updateMixButton();

    updateCount();

    updateVideo();

})();