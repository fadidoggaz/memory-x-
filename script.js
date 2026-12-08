
const pads = document.querySelectorAll(".pad");
const startBtn = document.getElementById("start-btn");
const soundBtn = document.getElementById("sound-btn");
const statusText = document.getElementById("status");

const levelDisplay = document.getElementById("level");
const scoreDisplay = document.getElementById("score");
const recordDisplay = document.getElementById("record");

const colors = ["red", "yellow", "green", "blue"];

let sequence = [];
let playerIndex = 0;
let level = 0;
let score = 0;
let record = 0;
let canPlay = false;
let soundEnabled = true;
let audioContext;

// Récupérer le meilleur score

try {
    record = Number(localStorage.getItem("memoryRecord")) || 0;
} catch (error) {
    record = 0;
}

recordDisplay.textContent = record;

// Fréquences des sons

const frequencies = {
    red: 261.63,
    yellow: 329.63,
    green: 392.00,
    blue: 523.25
};

// Initialisation audio

function initAudio() {
    try {
        if (!audioContext) {
            audioContext = new (
                window.AudioContext || window.webkitAudioContext
            )();
        }

        if (audioContext.state === "suspended") {
            audioContext.resume().catch(() => {});
        }
    } catch (error) {
        // Le jeu fonctionne aussi sans son
    }
}

// Jouer un son

function playSound(frequency, duration = 0.25) {
    if (!soundEnabled || !audioContext) return;

    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();

    oscillator.type = "sine";
    oscillator.frequency.value = frequency;

    gain.gain.setValueAtTime(
        0.2, audioContext.currentTime
    );

    gain.gain.exponentialRampToValueAtTime(
        0.001, audioContext.currentTime + duration
    );

    oscillator.connect(gain);
    gain.connect(audioContext.destination);

    oscillator.start();
    oscillator.stop(audioContext.currentTime + duration);
}

// Fonction d'attente

function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

// Afficher un message

function setStatus(message, type = "") {
    statusText.textContent = message;
    statusText.className = "status " + type;
}

// Activer ou désactiver les boutons

function enablePads(enabled) {
    pads.forEach(pad => {
        pad.disabled = !enabled;
    });
}

// Illuminer un bouton

async function flashPad(color, duration = 400) {
    const pad = document.querySelector(
        `[data-color="${color}"]`
    );

    pad.classList.add("active");

    playSound(frequencies[color]);

    await sleep(duration);

    pad.classList.remove("active");
}

// Commencer une nouvelle partie

async function startGame() {
    initAudio();

    sequence = [];
    playerIndex = 0;
    level = 0;
    score = 0;
    canPlay = false;

    levelDisplay.textContent = 0;
    scoreDisplay.textContent = 0;

    startBtn.disabled = true;
    startBtn.textContent = "Partie en cours...";

    enablePads(false);

    await nextRound();
}

// Passer au niveau suivant

async function nextRound() {
    canPlay = false;
    enablePads(false);

    playerIndex = 0;
    level++;

    levelDisplay.textContent = level;

    const randomColor = colors[
        Math.floor(Math.random() * colors.length)
    ];

    sequence.push(randomColor);

    setStatus("👀 Observe la séquence...");

    await sleep(800);

    const speed = Math.max(220, 600 - level * 25);

    for (const color of sequence) {
        await flashPad(color, speed);
        await sleep(220);
    }

    canPlay = true;
    enablePads(true);

    setStatus("🧠 À toi de reproduire la séquence !");
}

// Vérifier la réponse du joueur

async function handlePlayer(color) {
    if (!canPlay) return;

    canPlay = false;
    enablePads(false);

    await flashPad(color, 180);

    if (color !== sequence[playerIndex]) {
        await gameOver();
        return;
    }

    playerIndex++;

    if (playerIndex === sequence.length) {
        score += level * 10;

        scoreDisplay.textContent = score;

        if (score > record) {
            record = score;
            recordDisplay.textContent = record;

            try {
                localStorage.setItem("memoryRecord", record);
            } catch (error) {
                // Continuer sans sauvegarde
            }
        }

        setStatus("✓ Bravo ! Niveau réussi.", "success");

        await sleep(1000);

        await nextRound();

    } else {
        canPlay = true;
        enablePads(true);
    }
}

// Fin de partie

async function gameOver() {
    canPlay = false;
    enablePads(false);

    setStatus(
        "❌ Game Over ! Score final : " + score,
        "error"
    );

    playSound(120, 0.6);

    pads.forEach(pad => {
        pad.classList.add("active");
    });

    await sleep(350);

    pads.forEach(pad => {
        pad.classList.remove("active");
    });

    startBtn.disabled = false;
    startBtn.textContent = "↻ Rejouer";
}

// Interaction avec les boutons

pads.forEach(pad => {
    pad.addEventListener("click", () => {
        handlePlayer(pad.dataset.color);
    });
});

// Commencer la partie

startBtn.addEventListener("click", startGame);

// Activer ou désactiver le son

soundBtn.addEventListener("click", () => {
    soundEnabled = !soundEnabled;

    if (soundEnabled) {
        initAudio();
    }

    soundBtn.textContent = soundEnabled
        ? "🔊 Son activé"
        : "🔇 Son désactivé";
});

// Règles du jeu

const rulesModal = document.getElementById("rules-modal");

document.getElementById("rules-btn")
    .addEventListener("click", () => {
        rulesModal.showModal();
    });

document.getElementById("close-rules")
    .addEventListener("click", () => {
        rulesModal.close();
    });

// Jouer avec le clavier

document.addEventListener("keydown", event => {
    if (event.repeat || rulesModal.open) return;

    const index = ["1", "2", "3", "4"].indexOf(event.key);

    if (index !== -1) {
        handlePlayer(colors[index]);
    }
});

// Désactiver les boutons au démarrage

enablePads(false);
