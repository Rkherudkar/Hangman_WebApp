
from flask import Flask, render_template, jsonify, request, session
import random

app = Flask(__name__)
app.secret_key = "hangman-game-secret-key"

word_lists = {
    "easy": ["apple", "tiger", "mango", "house", "chair"],
    "medium": ["python", "school", "planet", "monkey", "garden"],
    "hard": ["computer", "elephant", "knowledge", "beautiful", "developer"],
    "expert": ["extraordinary", "responsibility", "architecture",
               "environment", "determination"]
}


@app.route("/")
def home():
    return render_template("index.html")


@app.route("/new_game", methods=["POST"])
def new_game():
    data = request.get_json() or {}
    difficulty = data.get("difficulty", "easy")

    if difficulty not in word_lists:
        difficulty = "easy"

    words = word_lists[difficulty]
    last_words = session.get("last_words", {})
    last_word = last_words.get(difficulty)

    available_words = [w for w in words if w != last_word]
    word = random.choice(available_words)

    last_words[difficulty] = word
    session["last_words"] = last_words

    session["word"] = word
    session["guessed"] = []
    session["difficulty"] = difficulty
    session["attempts"] = {
        "easy": 6,
        "medium": 5,
        "hard": 4,
        "expert": 3
    }[difficulty]
    session["game_over"] = False

    # Start fresh score when a new Easy game begins
    if difficulty == "easy":
        session["score"] = 0
    elif "score" not in session:
        session["score"] = 0

    return jsonify({
        "display": "_ " * len(word),
        "attempts": session["attempts"],
        "score": session["score"],
        "status": "playing",
        "difficulty": difficulty
    })


@app.route("/guess", methods=["POST"])
def guess():
    if "word" not in session or session.get("game_over"):
        return jsonify({"error": "Please start a new game."}), 400

    data = request.get_json() or {}
    letter = data.get("letter", "").lower()

    if len(letter) != 1 or not letter.isalpha():
        return jsonify({"error": "Enter one valid letter."}), 400

    word = session["word"]
    guessed = session["guessed"]

    if letter in guessed:
        return jsonify({"error": "Letter already guessed."}), 400

    guessed.append(letter)
    session["guessed"] = guessed

    if letter not in word:
        session["attempts"] -= 1

    won = all(char in guessed for char in word)
    lost = session["attempts"] <= 0

    if won:
        session["game_over"] = True

        level_points = {
            "easy": 10,
            "medium": 20,
            "hard": 30,
            "expert": 40
        }

        current_level = session.get("difficulty", "easy")
        session["score"] = (
            session.get("score", 0) + level_points[current_level]
        )

    elif lost:
        session["game_over"] = True

    display = " ".join(
        char if char in guessed else "_"
        for char in word
    )

    return jsonify({
        "display": display,
        "attempts": session["attempts"],
        "score": session.get("score", 0),
        "status": "won" if won else "lost" if lost else "playing",
        "word": word if lost else None
    })


if __name__ == "__main__":
    app.run(debug=True)
