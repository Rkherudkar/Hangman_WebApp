
let guessedLetters = [];
let attempts = 6;
let maxAttempts = 6;
let score = 0;
let gameOver = false;

const bodyParts = [
    "head", "body", "left-arm",
    "right-arm", "left-leg", "right-leg"
];
let currentDifficulty = "easy";

const difficultyOrder = ["easy", "medium", "hard", "expert"];

const levelAttempts = {
    easy: 6,
    medium: 5,
    hard: 4,
    expert: 3
};

async function startGame(selectedLevel = null) {
    if (selectedLevel) {
        currentDifficulty = selectedLevel;
    } else {
       currentDifficulty = "easy";
    }

    const difficulty = currentDifficulty;

    try {
        const response = await fetch("/new_game", {
            method: "POST",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify({difficulty})
        });

        if (!response.ok) throw new Error("Could not start game");

        const data = await response.json();

        guessedLetters = [];
        attempts = data.attempts;
        maxAttempts = data.attempts;
        score = data.score;
        gameOver = false;

        document.getElementById("attempts").textContent = attempts;
        document.getElementById("score").textContent = score;
        document.getElementById("message").textContent = "Guess a letter!";

        document.getElementById("current-level").textContent =
            "Current Level: " + difficulty.toUpperCase();

        bodyParts.forEach(id => {
            document.getElementById(id).style.opacity = "0";
        });

        document.getElementById("home-screen").hidden = true;
        document.getElementById("result-screen").hidden = true;
        document.getElementById("game-screen").hidden = false;

        updateWord(data.display);
        createKeyboard();

    } catch (error) {
        alert("Unable to start game. Check Flask server.");
        console.error(error);
    }
}

function createKeyboard() {
    const keyboard = document.getElementById("keyboard");
    keyboard.innerHTML = "";

    for (let i = 65; i <= 90; i++) {
        const letter = String.fromCharCode(i).toLowerCase();
        const button = document.createElement("button");

        button.textContent = letter.toUpperCase();
        button.onclick = () => guessLetter(letter, button);

        keyboard.appendChild(button);
    }
}

function updateWord(display) {
    document.getElementById("word").textContent = display;
}

async function guessLetter(letter, button) {
    if (gameOver) return;

    button.disabled = true;
    guessedLetters.push(letter);

    try {
        const response = await fetch("/guess", {
            method: "POST",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify({letter})
        });

        const data = await response.json();

        if (!response.ok) {
            button.disabled = false;
            guessedLetters.pop();
            document.getElementById("message").textContent =
                data.error || "Something went wrong.";
            return;
        }

        attempts = data.attempts;
        score = data.score;

        document.getElementById("attempts").textContent = attempts;
        document.getElementById("score").textContent = score;

        updateWord(data.display);

        // Show one hangman body part for each wrong guess
        const wrongGuesses = maxAttempts - attempts;

        if (wrongGuesses > 0) {
            const partIndex = Math.min(wrongGuesses - 1, bodyParts.length - 1);
            document.getElementById(bodyParts[partIndex]).style.opacity = "1";
        }

        if (data.status === "won") {
            gameOver = true;
            showResult(true, "");
        } else if (data.status === "lost") {
            gameOver = true;
            showResult(false, data.word);
        } else if (data.display.includes(letter)) {
            document.getElementById("message").textContent = "Correct guess!";
        } else {
            document.getElementById("message").textContent = "Wrong guess! Try again.";
        }

    } catch (error) {
        console.error(error);
        document.getElementById("message").textContent =
            "Connection error. Try again.";
    }
}

function showResult(won, word) {
    document.getElementById("game-screen").hidden = true;
    document.getElementById("result-screen").hidden = false;

    document.getElementById("result-icon").textContent =
        won ? "🏆" : "😢";

    document.getElementById("result-title").textContent =
        won ? "Congratulations! You Won!" : "Game Over!";

    document.getElementById("final-score").textContent = score;

    const nextButton = document.getElementById("next-level-btn");
    const playAgainButton = document.getElementById("play-again-btn");

    if (won) {
        const currentIndex =
            difficultyOrder.indexOf(currentDifficulty);

        if (currentIndex < difficultyOrder.length - 1) {
            const nextDifficulty =
                difficultyOrder[currentIndex + 1];

            document.getElementById("result-message").textContent =
                "You completed " + currentDifficulty.toUpperCase() +
                "! Next Level: " + nextDifficulty.toUpperCase();

            nextButton.hidden = false;
            playAgainButton.hidden = true;
        } else {
            document.getElementById("result-message").textContent =
                "Amazing! You completed all levels!";

            nextButton.hidden = true;
            playAgainButton.hidden = false;
        }
    } else {
        document.getElementById("result-message").textContent =
            "The correct word was: " + word;

        nextButton.hidden = true;
        playAgainButton.hidden = false;
    }
}

function nextLevel() {
    const currentIndex =
        difficultyOrder.indexOf(currentDifficulty);

    if (currentIndex < difficultyOrder.length - 1) {
        startGame(difficultyOrder[currentIndex + 1]);
    }
}


function goHome() {
    gameOver = true;
    document.getElementById("game-screen").hidden = true;
    document.getElementById("result-screen").hidden = true;
    document.getElementById("home-screen").hidden = false;
}
