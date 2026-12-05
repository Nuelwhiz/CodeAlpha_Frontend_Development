# Music Player — CodeAlpha Task 4

A responsive web music player built with HTML, CSS, JavaScript, and the Web Audio API for the **CodeAlpha Frontend Development Internship**.

## Features
- **Built-In Demo Songs:** Includes two preloaded demo tracks (`Midnight Pulse` and `Lagoon Breeze`) so you can test playback controls right away.
- **Add From PC & Add By URL:** Load audio files (`MP3`, `WAV`, `OGG`, etc.) from your computer or add tracks by pasting a direct audio URL with optional song title and artist fields.
- **Persistent Storage Until Removed:** Added URL tracks are saved in `localStorage` and uploaded PC audio files are stored in `IndexedDB`, staying in your playlist across page reloads until you click **Remove**.
- **Track Metadata & Duration:** Displays the active **song title**, **artist name**, and **duration** in the now-playing card and alongside each song in the playlist queue (auto-parsing `Artist - Song Title` file names when present).
- **Progress Bar & Volume Control:** Scrub through playback with a live progress bar and elapsed/total time readouts, and adjust volume or mute/unmute with a live percentage indicator.
- **Playback Queue Controls:** Play/Pause, Previous, Next, **Shuffle**, **Repeat** (`Repeat`, `Repeat All`, `Repeat 1`), live search filtering by title or artist, and a frequency equalizer canvas.

## Files in This Folder
- `index.html` — Player interface, file/URL inputs, metadata card, progress bar, transport and volume controls, and playlist queue.
- `style.css` — Dark theme, responsive layout, custom progress/volume sliders, and playlist item styles.
- `script.js` — Audio playback engine, `localStorage` and `IndexedDB` persistence, duration/metadata handling, search/shuffle/repeat logic, and canvas visualizer.
- `README.md` — Project overview and feature documentation.

## How to Run
1. Open `index.html` in any modern web browser, or serve the folder using **Live Server** in VS Code.
2. Click **Play** on a demo track, select files via **+ Add From PC**, or submit a direct audio link using **Add URL**.