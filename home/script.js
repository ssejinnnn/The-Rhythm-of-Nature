
// ========================================
// INITIAL SETUP
// ========================================

document.documentElement.classList.add("js");

const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
).matches;


// ========================================
// AUDIO PLAYER
// ========================================

const audio = document.getElementById("audio");
const playBtn = document.getElementById("play-btn");
const progress = document.getElementById("progress");
const currentTime = document.getElementById("current-time");
const duration = document.getElementById("duration");


if (audio && playBtn && progress && currentTime && duration) {

    let waitingForInteraction = false;
    let manuallyPaused = false;


    // FORMAT TIME

    function formatTime(seconds) {

        if (!Number.isFinite(seconds)) {
            return "0:00";
        }

        const minutes = Math.floor(seconds / 60);

        const remaining = Math.floor(seconds % 60);

        return `${minutes}:${String(remaining).padStart(2, "0")}`;

    }


    // REMOVE AUTOPLAY FALLBACK

    function removeInteractionListeners() {

        document.removeEventListener(
            "click",
            unlockAudio
        );

        document.removeEventListener(
            "keydown",
            unlockAudio
        );

        waitingForInteraction = false;

    }


    // FIRST USER INTERACTION

    function unlockAudio(event) {

        if (!waitingForInteraction || manuallyPaused) {
            return;
        }

        if (
            event.target instanceof Element &&
            event.target.closest(".audio-player")
        ) {
            return;
        }

        if (
            event.type === "keydown" &&
            (
                event.key === "Tab" ||
                event.key === "Escape"
            )
        ) {
            return;
        }

        audio.play()
            .then(removeInteractionListeners)
            .catch(() => {});

    }


    // AUTOMATIC PLAYBACK

    async function startAudio() {

        audio.volume = 0.8;

        try {

            await audio.play();

            removeInteractionListeners();

        } catch (error) {

            if (error.name === "NotAllowedError") {

                waitingForInteraction = true;

                document.addEventListener(
                    "click",
                    unlockAudio
                );

                document.addEventListener(
                    "keydown",
                    unlockAudio
                );

            } else {

                console.error(
                    "Audio could not be loaded:",
                    error
                );

            }

        }

    }


    // PLAY / PAUSE

    playBtn.addEventListener("click", async () => {

        if (audio.paused) {

            manuallyPaused = false;

            try {

                await audio.play();

                removeInteractionListeners();

            } catch (error) {

                console.error(error);

            }

        } else {

            manuallyPaused = true;

            audio.pause();

            removeInteractionListeners();

        }

    });


    // UPDATE PLAY BUTTON

    function updatePlayButton() {

        playBtn.textContent =
            audio.paused ? "▶" : "Ⅱ";

        playBtn.setAttribute(
            "aria-label",
            audio.paused ? "Play audio" : "Pause audio"
        );

    }

    audio.addEventListener("play", () => {

        updatePlayButton();

        removeInteractionListeners();

    });

    audio.addEventListener(
        "pause",
        updatePlayButton
    );

    updatePlayButton();


    // AUDIO DURATION

    function updateDuration() {

        duration.textContent =
            formatTime(audio.duration);

    }

    audio.addEventListener(
        "loadedmetadata",
        updateDuration
    );

    audio.addEventListener(
        "durationchange",
        updateDuration
    );

    updateDuration();


    // AUDIO PROGRESS

    audio.addEventListener("timeupdate", () => {

        currentTime.textContent =
            formatTime(audio.currentTime);

        if (
            Number.isFinite(audio.duration) &&
            audio.duration > 0
        ) {

            const percentage =
                (audio.currentTime / audio.duration) * 100;

            progress.value = percentage;

            progress.style.background = `
                linear-gradient(
                    to right,
                    white 0%,
                    white ${percentage}%,
                    rgba(255,255,255,0.35) ${percentage}%,
                    rgba(255,255,255,0.35) 100%
                )
            `;

        }

    });


    // AUDIO SEEKING

    progress.addEventListener("input", () => {

        if (
            Number.isFinite(audio.duration) &&
            audio.duration > 0
        ) {

            audio.currentTime =
                (progress.value / 100) * audio.duration;

        }

    });


    // AUDIO ERROR

    audio.addEventListener("error", () => {

        console.error("Audio unavailable.");

        removeInteractionListeners();

    });


    // START AUDIO

    startAudio();

}


// ========================================
// NAVIGATION COLOR
// ========================================

const header = document.querySelector(".header");

const chapterNav =
    document.querySelector(".chapter-nav");

const lightSections =
    document.querySelectorAll(".light-section");


function isLightBackground(positionY) {

    return Array.from(lightSections).some(section => {

        const rect =
            section.getBoundingClientRect();

        return (
            positionY >= rect.top &&
            positionY < rect.bottom
        );

    });

}


function updateNavigationColor() {

    [header, chapterNav].forEach(element => {

        if (!element) return;

        const rect =
            element.getBoundingClientRect();

        const center =
            rect.top + rect.height / 2;

        element.classList.toggle(
            "on-light",
            isLightBackground(center)
        );

    });

}


let scrollScheduled = false;

window.addEventListener("scroll", () => {

    if (!scrollScheduled) {

        requestAnimationFrame(() => {

            updateNavigationColor();

            scrollScheduled = false;

        });

        scrollScheduled = true;

    }

}, { passive: true });


window.addEventListener(
    "resize",
    updateNavigationColor
);

updateNavigationColor();


// ========================================
// SCROLL REVEAL
// ========================================

const revealElements =
    document.querySelectorAll(".reveal");

if (
    "IntersectionObserver" in window &&
    !reducedMotion
) {

    const revealObserver =
        new IntersectionObserver((entries) => {

            entries.forEach(entry => {

                if (entry.isIntersecting) {

                    entry.target.classList.add(
                        "visible"
                    );

                    revealObserver.unobserve(
                        entry.target
                    );

                }

            });

        }, {

            threshold: 0.12

        });

    revealElements.forEach(element => {

        revealObserver.observe(element);

    });

} else {

    revealElements.forEach(element => {

        element.classList.add("visible");

    });

}


// ========================================
// VIDEO PLAYBACK
// ========================================

const videos = document.querySelectorAll(
    ".background-video, .chapter-media video"
);

videos.forEach(video => {

    video.muted = true;
    video.playsInline = true;

});


if (reducedMotion) {

    videos.forEach(video => {

        video.removeAttribute("autoplay");
        video.pause();

    });

} else if ("IntersectionObserver" in window) {

    const videoObserver =
        new IntersectionObserver((entries) => {

            entries.forEach(entry => {

                if (entry.isIntersecting) {

                    entry.target.querySelectorAll("source[data-src]").forEach(s=>{s.src=s.dataset.src;delete s.dataset.src;entry.target.load();}); if(!document.hidden) entry.target.play().catch(() => {});

                } else {

                    entry.target.pause();

                }

            });

        }, {

            threshold: 0.1

        });

    videos.forEach(video => {

        videoObserver.observe(video);

    });

} else {

    videos.forEach(video => {

        video.play().catch(() => {});

    });

}

document.addEventListener("visibilitychange",()=>{if(document.hidden)document.querySelectorAll("video").forEach(v=>v.pause());else document.querySelectorAll("video").forEach(v=>{const r=v.getBoundingClientRect();if(r.bottom>0&&r.top<innerHeight)v.play().catch(()=>{});});});