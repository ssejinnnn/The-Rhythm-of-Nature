document.addEventListener("DOMContentLoaded", () => {

    const section = document.querySelector(".wind-visual");
    const interaction = document.getElementById("breath-interaction");
    const status = document.getElementById("breath-status");
    const meter = document.querySelector(".breath-meter-fill");
    const video = document.querySelector(".breathe-hero video");

    if (!section || !interaction) return;

    const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    );

    const settings = {
        slices: 24,
        maxShift: 0.22,
        speed: 0.006,
        buildTime: 1800,
        releaseTime: 1100,
        fps: 30,
        maxResolution: 800
    };

    let holding = false;
    let intensity = 0;
    let frame = null;
    let lastTime = 0;
    let lastDraw = 0;
    let pointerId = null;

    const photos = [];


    // Video

    let heroVisible = true;

    if (video && "IntersectionObserver" in window) {

        const videoObserver = new IntersectionObserver(entries => {

            entries.forEach(entry => {

                heroVisible = entry.isIntersecting;

                if (heroVisible && !document.hidden && !reducedMotion.matches) {
                    video.play().catch(() => {});
                } else {
                    video.pause();
                }

            });

        }, { threshold: 0.05 });

        videoObserver.observe(video);
    }


    // Images

    document.querySelectorAll(".wind-photo").forEach((figure, index) => {

        const img = figure.querySelector("img");

        if (!img) return;

        function prepare() {

            if (!img.naturalWidth) return;

            if (photos.some(photo => photo.figure === figure)) return;

            const canvas = document.createElement("canvas");
            const ctx = canvas.getContext("2d");

            if (!ctx) return;

            canvas.setAttribute("aria-hidden", "true");
            canvas.style.display = "none";

            figure.appendChild(canvas);

            const photo = {
                figure,
                img,
                canvas,
                ctx,
                index
            };

            photos.push(photo);
            resizePhoto(photo);
        }

        if (img.complete && img.naturalWidth) {
            prepare();
        } else {
            img.addEventListener("load", prepare, { once: true });
        }

    });


    function resizePhoto(photo) {

        const rect = photo.figure.getBoundingClientRect();

        const scale = Math.min(
            1,
            settings.maxResolution / Math.max(rect.width, rect.height, 1)
        );

        photo.canvas.width = Math.max(
            1,
            Math.round(rect.width * scale)
        );

        photo.canvas.height = Math.max(
            1,
            Math.round(rect.height * scale)
        );
    }

    window.addEventListener("resize", () => {
        photos.forEach(resizePhoto);
    });


    // Vibration effect

    function drawPhoto(photo, time) {

        const { canvas, ctx, img, index } = photo;

        const width = canvas.width;
        const height = canvas.height;

        ctx.clearRect(0, 0, width, height);

        const ratio = Math.min(
            width / img.naturalWidth,
            height / img.naturalHeight
        );

        const drawWidth = img.naturalWidth * ratio;
        const drawHeight = img.naturalHeight * ratio;

        const x = (width - drawWidth) / 2;
        const y = (height - drawHeight) / 2;

        const slices = settings.slices;
        const sourceHeight = img.naturalHeight / slices;
        const sliceHeight = drawHeight / slices;

        const strength = Math.pow(intensity, 1.4);

        for (let i = 0; i < slices; i++) {

            const phase = i * 0.72 + index * 1.8;

            const waveOne = Math.sin(
                time * settings.speed + phase
            );

            const waveTwo = Math.sin(
                time * settings.speed * 1.7 + i * 1.3
            );

            const displacement =
                (waveOne * 0.7 + waveTwo * 0.3) *
                drawWidth *
                settings.maxShift *
                strength;

            const verticalShift =
                Math.sin(time * 0.004 + i * 0.9) *
                3 *
                strength;

            const stretch =
                1 + Math.sin(time * 0.003 + i) *
                0.12 *
                strength;

            const stretchedWidth = drawWidth * stretch;

            const destinationX =
                x + displacement -
                (stretchedWidth - drawWidth) / 2;

            const destinationY =
                y + i * sliceHeight + verticalShift;

            ctx.drawImage(
                img,
                0,
                i * sourceHeight,
                img.naturalWidth,
                sourceHeight,
                destinationX,
                destinationY,
                stretchedWidth,
                sliceHeight + 0.5
            );
        }
    }


    function animate(time) {

        const delta = lastTime
            ? Math.min(time - lastTime, 50)
            : 16;

        lastTime = time;

        if (holding) {
            intensity = Math.min(
                1,
                intensity + delta / settings.buildTime
            );
        } else {
            intensity = Math.max(
                0,
                intensity - delta / settings.releaseTime
            );
        }

        if (time - lastDraw >= 1000 / settings.fps) {

            lastDraw = time;

            photos.forEach(photo => {

                if (intensity > 0 && !reducedMotion.matches) {

                    drawPhoto(photo, time);

                    photo.canvas.style.display = "block";
                    photo.figure.classList.add("is-distorting");

                } else {

                    photo.canvas.style.display = "none";
                    photo.figure.classList.remove("is-distorting");

                }

            });

            if (meter) {
                meter.style.transform = `scaleX(${intensity})`;
            }
        }

        if (!holding && intensity <= 0) {

            resetPhotos();

            frame = null;
            lastTime = 0;
            lastDraw = 0;

            return;
        }

        frame = requestAnimationFrame(animate);
    }


    function resetPhotos() {

        photos.forEach(photo => {
            photo.canvas.style.display = "none";
            photo.figure.classList.remove("is-distorting");
        });

        if (meter) {
            meter.style.transform = "scaleX(0)";
        }

        if (status) {
            status.textContent = "VIBRATE";
        }
    }


    // Press and hold

    function start() {

        if (holding) return;

        holding = true;

        if (status) {
            status.textContent = "AMPLIFY";
        }

        if (!frame) {

            lastTime = 0;
            lastDraw = 0;

            frame = requestAnimationFrame(animate);
        }
    }


    function stop() {

        holding = false;
        pointerId = null;

        if (status) {
            status.textContent = "RELEASE";
        }

        if (!frame) {
            resetPhotos();
        }
    }


    interaction.addEventListener("pointerdown", event => {

        if (!event.isPrimary || event.button !== 0) return;

        pointerId = event.pointerId;

        interaction.setPointerCapture(event.pointerId);

        start();
    });


    window.addEventListener("pointerup", event => {

        if (event.pointerId === pointerId) {
            stop();
        }

    });

    interaction.addEventListener("pointercancel", stop);
    interaction.addEventListener("lostpointercapture", stop);

    window.addEventListener("blur", stop);


    interaction.addEventListener("keydown", event => {

        if (event.code === "Space" || event.code === "Enter") {

            event.preventDefault();

            if (!event.repeat) {
                start();
            }
        }

    });


    interaction.addEventListener("keyup", event => {

        if (event.code === "Space" || event.code === "Enter") {

            event.preventDefault();
            stop();

        }

    });

    interaction.addEventListener("blur", stop);


    document.addEventListener("visibilitychange", () => {

        if (document.hidden) {

            holding = false;
            intensity = 0;
            pointerId = null;

            if (frame) {
                cancelAnimationFrame(frame);
            }

            frame = null;
            lastTime = 0;
            lastDraw = 0;

            resetPhotos();

            if (video) {
                video.pause();
            }

        } else if (video && heroVisible && !reducedMotion.matches) {

            video.play().catch(() => {});

        }

    });

});


// Audio player

const music = document.getElementById("audio");
const playBtn = document.getElementById("play-btn");
const progress = document.getElementById("progress");
const currentTime = document.getElementById("current-time");
const duration = document.getElementById("duration");

music.volume = 0.7;


function formatTime(seconds) {

    if (!Number.isFinite(seconds)) return "0:00";

    const minutes = Math.floor(seconds / 60);
    const remaining = Math.floor(seconds % 60);

    return minutes + ":" + String(remaining).padStart(2, "0");
}


function updateMusicTime() {

    currentTime.textContent = formatTime(music.currentTime);
    duration.textContent = formatTime(music.duration);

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
        music.paused ? "Play audio" : "Pause audio"
    );
}


music.addEventListener("timeupdate", updateMusicTime);
music.addEventListener("loadedmetadata", updateMusicTime);
music.addEventListener("durationchange", updateMusicTime);

music.addEventListener("play", updateMusicButton);
music.addEventListener("pause", updateMusicButton);


playBtn.addEventListener("click", () => {

    if (music.paused) {

        stopMix();
        music.play().catch(() => {});

    } else {

        music.pause();

    }

});


progress.addEventListener("input", () => {

    if (Number.isFinite(music.duration)) {

        music.currentTime =
            progress.value / 100 * music.duration;

    }

});


// Sound mixer

const mixBtn = document.getElementById("mix-toggle");
const mixError = document.getElementById("mix-error");
const resetBtn = document.getElementById("reset-mix");

const layers = [

    {
        audio: document.getElementById("mix-music"),
        slider: document.getElementById("music-volume"),
        label: document.getElementById("music-value"),
        initial: 0
    },

    {
        audio: document.getElementById("wind-sound"),
        slider: document.getElementById("wind-volume"),
        label: document.getElementById("wind-value"),
        initial: 50
    },

    {
        audio: document.getElementById("breath-sound"),
        slider: document.getElementById("breath-volume"),
        label: document.getElementById("breath-value"),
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

    if (!mixError) return;

    mixError.textContent = message;
    mixError.hidden = !message;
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

            layer.audio.volume = Number(layer.slider.value) / 100;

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


resetBtn.addEventListener("click", () => {

    showMixError("");

    layers.forEach(layer => {

        layer.slider.value = layer.initial;

        updateLayer(layer);

    });

});


// Hide player near footer

const player = document.querySelector(".audio-player");
const footer = document.getElementById("page-footer");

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

    const video = document.querySelector(".breathe-hero video");

    if (video) {
        video.pause();
    }

});


updateMusicTime();
updateMusicButton();
updateMixButton();

music.play().catch(() => {});