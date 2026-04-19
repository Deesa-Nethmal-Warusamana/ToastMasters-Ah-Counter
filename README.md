# Toastmasters AH Counter

A small mobile-friendly web app for tracking "ah" counts during Toastmasters sessions.

## Features

- Create new session with a name and participants (add individuals one by one)
- Individual counters for each filler word type (ah, um, uh, like, you know, etc.) with + / - buttons
- Manual counting with dedicated buttons for each filler word
- Text analysis: Paste speech transcript and automatically count and categorize filler words
- Save multiple session histories in browser storage
- Reopen or delete saved sessions
- Mobile-friendly layout for quick use on phones

## Setup and running locally

1. Clone the repository to your machine:
   ```bash
   git clone <repo-url>
   cd ToastmastersAhCounter
   ```
2. Open `index.html` directly in the browser OR run a simple local server for best results:
   ```bash
   python3 -m http.server 8000
   ```
3. Open your browser and go to:
   ```
   http://localhost:8000
   ```

## Publish on GitHub Pages

1. Create a new GitHub repository and push this project to it.
2. In repository settings, enable GitHub Pages.
3. Set the source to the `main` branch and `/ (root)`.
4. Visit the published URL that GitHub provides.

## Use on another machine

- Clone the repository on the other machine and open `index.html` in a browser.
- For a reliable local preview, use:
  ```bash
  python3 -m http.server 8000
  ```
- If you publish to GitHub Pages, simply open the published site URL on any machine.

## Notes

- Data is stored locally in your browser using `localStorage`.
- Data remains after restarting the browser or machine, as long as you do not clear browser/site data.
- Private/incognito mode may not preserve saved sessions.
