# 🦕 Telegram Dino Bot

A Telegram bot that launches a playable Chrome Dinosaur game via Telegram WebApp.

## Project Structure

```
dino-bot/
├── bot.py              # Telegram bot logic
├── app.py              # Flask server (serves the game)
├── templates/
│   └── game.html       # Game HTML page
├── static/
│   ├── style.css       # Pixel-art retro styles
│   └── game.js         # Dinosaur game logic
└── requirements.txt
```

## Setup

### 1. Install dependencies
```bash
pip install -r requirements.txt
```

### 2. Configure bot.py
Open `bot.py` and replace:
- `YOUR_BOT_TOKEN_HERE` → your token from [@BotFather](https://t.me/BotFather)
- `https://your-server.com` → your public HTTPS URL (see note below)

### 3. HTTPS Requirement
Telegram WebApps **require HTTPS**. Options:
- Deploy to [Render](https://render.com), [Railway](https://railway.app), or [Heroku](https://heroku.com) (free tiers available)
- Use [ngrok](https://ngrok.com) for local testing: `ngrok http 5000` → copy the `https://` URL

### 4. Run the Flask server
```bash
python app.py
```

### 5. Run the bot
In a separate terminal:
```bash
python bot.py
```

## Usage

In Telegram:
1. Start the bot: `/start`
2. Send: `/dinosaur`
3. Tap **🦕 Play Dinosaur!** button
4. Game opens inside Telegram — tap or press Space to jump!

## Game Controls
| Input | Action |
|-------|--------|
| Space / ↑ | Jump |
| Tap canvas | Jump |

## How it works
- `bot.py` listens for `/dinosaur` and replies with an `InlineKeyboardButton` using `WebAppInfo`
- When tapped, Telegram opens your Flask URL inside its built-in WebApp browser
- `app.py` serves `game.html` which runs the full canvas-based dinosaur game
