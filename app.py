from flask import Flask, render_template

app = Flask(__name__)


@app.route("/")
def game():
    return render_template("index.html")


if __name__ == "__main__":
    # For local testing use HTTP; for production use a reverse proxy with HTTPS (required by Telegram WebApp)
    app.run(host="0.0.0.0", port=5000, debug=False)
