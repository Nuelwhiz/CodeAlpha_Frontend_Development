const DB_NAME = 'codealpha_music_player_db';
const DB_STORE = 'saved_tracks';
const URL_TRACKS_KEY = 'codealpha_music_url_tracks_v1';

document.addEventListener('DOMContentLoaded', () => {
  const audio = document.getElementById('audioElement');
  const audioFilesInput = document.getElementById('audioFilesInput');

  const addUrlForm = document.getElementById('addUrlForm');
  const songTitleInput = document.getElementById('songTitleInput');
  const songArtistInput = document.getElementById('songArtistInput');
  const songUrlInput = document.getElementById('songUrlInput');
  const urlStatusEl = document.getElementById('urlStatus');

  const trackTitleEl = document.getElementById('trackTitle');
  const trackArtistEl = document.getElementById('trackArtist');
  const trackDurationTextEl = document.getElementById('trackDurationText');
  const trackDurationBadgeEl = document.getElementById('trackDurationBadge');

  const seekSlider = document.getElementById('seekSlider');
  const progressFillEl = document.getElementById('progressFill');
  const currentTimeEl = document.getElementById('currentTime');
  const durationTimeEl = document.getElementById('durationTime');

  const shuffleBtn = document.getElementById('shuffleBtn');
  const prevBtn = document.getElementById('prevBtn');
  const playPauseBtn = document.getElementById('playPauseBtn');
  const nextBtn = document.getElementById('nextBtn');
  const repeatBtn = document.getElementById('repeatBtn');

  const muteBtn = document.getElementById('muteBtn');
  const volumeSlider = document.getElementById('volumeSlider');
  const volumeFillEl = document.getElementById('volumeFill');
  const volumeValueEl = document.getElementById('volumeValue');

  const playlistList = document.getElementById('playlistList');
  const playlistEmpty = document.getElementById('playlistEmpty');
  const playlistSearch = document.getElementById('playlistSearch');
  const queueCountEl = document.getElementById('queueCount');

  const canvas = document.getElementById('visualizerCanvas');
  const ctx = canvas?.getContext('2d');

  function createToneWavDataUri(freqA, freqB, durationSec = 4) {
    const sampleRate = 22050;
    const numSamples = sampleRate * durationSec;
    const buffer = new ArrayBuffer(44 + numSamples * 2);
    const view = new DataView(buffer);

    const writeStr = (offset, str) => {
      for (let i = 0; i < str.length; i += 1) {
        view.setUint8(offset + i, str.charCodeAt(i));
      }
    };

    writeStr(0, 'RIFF');
    view.setUint32(4, 36 + numSamples * 2, true);
    writeStr(8, 'WAVE');
    writeStr(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    writeStr(36, 'data');
    view.setUint32(40, numSamples * 2, true);

    for (let i = 0; i < numSamples; i += 1) {
      const t = i / sampleRate;
      const envelope = Math.min(1, t * 6) * Math.min(1, (durationSec - t) * 4);
      const step = Math.floor(t * 2) % 2 === 0 ? freqA : freqB;
      const sample = Math.sin(2 * Math.PI * step * t) * 0.25 * envelope;
      view.setInt16(44 + i * 2, sample * 32767, true);
    }

    const bytes = new Uint8Array(buffer);
    let binary = '';
    for (let i = 0; i < bytes.byteLength; i += 1) {
      binary += String.fromCharCode(bytes[i]);
    }
    return `data:audio/wav;base64,${btoa(binary)}`;
  }

  const defaultTracks = [
    {
      id: 'demo-1',
      title: 'Midnight Pulse',
      artist: 'Demo Synth',
      duration: 4,
      url: createToneWavDataUri(261.63, 329.63, 4),
      source: 'demo'
    },
    {
      id: 'demo-2',
      title: 'Lagoon Breeze',
      artist: 'CodeAlpha Studio',
      duration: 4,
      url: createToneWavDataUri(293.66, 392.0, 4),
      source: 'demo'
    }
  ];

  // IndexedDB helpers for persisting PC audio files across reloads
  function openAudioDb() {
    return new Promise((resolve, reject) => {
      if (!('indexedDB' in window)) {
        reject(new Error('IndexedDB unavailable'));
        return;
      }
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(DB_STORE)) {
          db.createObjectStore(DB_STORE, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function saveFileTrackToDb(record) {
    try {
      const db = await openAudioDb();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(DB_STORE, 'readwrite');
        tx.objectStore(DB_STORE).put(record);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      db.close();
    } catch {
      // Ignore storage error if browser blocks IndexedDB
    }
  }

  async function deleteFileTrackFromDb(id) {
    try {
      const db = await openAudioDb();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(DB_STORE, 'readwrite');
        tx.objectStore(DB_STORE).delete(id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      db.close();
    } catch {
      // Ignore storage error
    }
  }

  async function loadSavedFileTracksFromDb() {
    try {
      const db = await openAudioDb();
      const rows = await new Promise((resolve, reject) => {
        const tx = db.transaction(DB_STORE, 'readonly');
        const req = tx.objectStore(DB_STORE).getAll();
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => reject(req.error);
      });
      db.close();

      return rows.map((row) => ({
        id: row.id,
        title: row.title,
        artist: row.artist,
        duration: Number.isFinite(row.duration) ? row.duration : NaN,
        url: URL.createObjectURL(row.blob),
        source: 'file'
      }));
    } catch {
      return [];
    }
  }

  function loadSavedUrlTracks() {
    try {
      const raw = localStorage.getItem(URL_TRACKS_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(parsed)) return [];
      return parsed.map((item) => ({
        id: item.id,
        title: item.title,
        artist: item.artist,
        duration: Number.isFinite(item.duration) ? item.duration : NaN,
        url: item.url,
        source: 'url'
      }));
    } catch {
      return [];
    }
  }

  function persistUrlTracks() {
    try {
      const urlOnly = tracks
        .filter((t) => t.source === 'url')
        .map((t) => ({
          id: t.id,
          title: t.title,
          artist: t.artist,
          duration: Number.isFinite(t.duration) ? t.duration : NaN,
          url: t.url
        }));
      localStorage.setItem(URL_TRACKS_KEY, JSON.stringify(urlOnly));
    } catch {
      // Ignore storage quota error
    }
  }

  let tracks = [...defaultTracks];
  let currentIndex = -1;
  let isShuffle = false;
  let repeatMode = 'off';
  let isSeeking = false;

  let audioCtx = null;
  let analyser = null;
  let dataArray = null;
  let animId = null;

  function formatTime(seconds) {
    if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  }

  function parseArtistAndTitle(fileName) {
    const baseName = fileName.replace(/\.[^/.]+$/, '').replace(/_/g, ' ').trim();
    const parts = baseName.split(/\s+-\s+/);
    if (parts.length >= 2) {
      return {
        artist: parts[0].trim() || 'Unknown Artist',
        title: parts.slice(1).join(' - ').trim() || 'Untitled Song'
      };
    }
    return {
      artist: 'Unknown Artist',
      title: baseName || 'Untitled Song'
    };
  }

  function inferTitleFromUrl(rawUrl) {
    try {
      const parsed = new URL(rawUrl);
      const lastSeg = parsed.pathname.split('/').pop() || 'Remote Track';
      return decodeURIComponent(lastSeg).replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').trim() || 'Remote Track';
    } catch {
      return 'Remote Track';
    }
  }

  function syncProgressFill(percent) {
    const clamped = Math.max(0, Math.min(100, percent));
    if (progressFillEl) {
      progressFillEl.style.width = `${clamped}%`;
    }
  }

  function syncVolumeFill(vol) {
    const pct = Math.max(0, Math.min(100, vol * 100));
    if (volumeFillEl) {
      volumeFillEl.style.width = `${pct}%`;
    }
  }

  function setupVisualizer() {
    if (!canvas || !ctx || audioCtx) return;
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      audioCtx = new AudioContextClass();
      analyser = audioCtx.createAnalyser();
      analyser.fftSize = 64;
      dataArray = new Uint8Array(analyser.frequencyBinCount);
      const sourceNode = audioCtx.createMediaElementSource(audio);
      sourceNode.connect(analyser);
      analyser.connect(audioCtx.destination);
    } catch {
      // Fallback bars continue if Web Audio is unavailable
    }
  }

  function drawVisualizer() {
    if (!canvas || !ctx) return;
    animId = requestAnimationFrame(drawVisualizer);

    const width = canvas.width;
    const height = canvas.height;
    ctx.clearRect(0, 0, width, height);

    const barCount = 24;
    const gap = 6;
    const totalGap = gap * (barCount - 1);
    const barWidth = Math.max(4, (width - 40 - totalGap) / barCount);
    const startX = (width - (barWidth * barCount + totalGap)) / 2;

    if (analyser && dataArray && !audio.paused) {
      analyser.getByteFrequencyData(dataArray);
    }

    for (let i = 0; i < barCount; i += 1) {
      let norm = 0.14;
      if (analyser && dataArray && !audio.paused) {
        const sample = dataArray[i % dataArray.length] || 0;
        norm = Math.max(0.12, sample / 255);
      } else if (!audio.paused) {
        norm = 0.25 + 0.35 * Math.abs(Math.sin(Date.now() * 0.004 + i * 0.45));
      }

      const barHeight = Math.max(8, norm * (height - 42));
      const x = startX + i * (barWidth + gap);
      const y = height - 18 - barHeight;

      ctx.fillStyle = audio.paused ? 'rgba(253, 164, 175, 0.28)' : '#e11d48';
      ctx.beginPath();
      ctx.roundRect(x, y, barWidth, barHeight, 4);
      ctx.fill();
    }
  }

  function updatePlayButtonUI() {
    const isPlaying = !audio.paused && Boolean(audio.src);
    playPauseBtn.innerHTML = isPlaying ? '&#10074;&#10074;' : '&#9654;';
    playPauseBtn.setAttribute('aria-label', isPlaying ? 'Pause' : 'Play');
  }

  function updateRepeatButtonUI() {
    repeatBtn.classList.toggle('active', repeatMode !== 'off');
    if (repeatMode === 'one') repeatBtn.textContent = 'Repeat 1';
    else if (repeatMode === 'all') repeatBtn.textContent = 'Repeat All';
    else repeatBtn.textContent = 'Repeat';
  }

  function renderPlaylist() {
    const filter = (playlistSearch?.value || '').trim().toLowerCase();
    const filteredTracks = tracks.filter(
      (t) =>
        t.title.toLowerCase().includes(filter) ||
        t.artist.toLowerCase().includes(filter)
    );

    queueCountEl.textContent = `${tracks.length} ${tracks.length === 1 ? 'song' : 'songs'}`;
    playlistList.innerHTML = '';

    playlistEmpty.hidden = filteredTracks.length > 0;

    filteredTracks.forEach((track) => {
      const actualIndex = tracks.findIndex((item) => item.id === track.id);
      const li = document.createElement('li');
      li.className = `playlist-item${actualIndex === currentIndex ? ' active' : ''}`;
      li.dataset.index = String(actualIndex);

      const infoDiv = document.createElement('div');
      infoDiv.className = 'playlist-item-info';

      const titleDiv = document.createElement('div');
      titleDiv.className = 'playlist-item-title';
      titleDiv.textContent = track.title;

      const subDiv = document.createElement('div');
      subDiv.className = 'playlist-item-sub';
      subDiv.textContent = track.artist;

      const rightDiv = document.createElement('div');
      rightDiv.className = 'playlist-item-right';

      const durSpan = document.createElement('span');
      durSpan.className = 'playlist-item-duration';
      durSpan.textContent = formatTime(track.duration);

      const removeBtn = document.createElement('button');
      removeBtn.type = 'button';
      removeBtn.className = 'remove-track-btn';
      removeBtn.textContent = 'Remove';
      removeBtn.setAttribute('aria-label', `Remove ${track.title}`);

      rightDiv.append(durSpan, removeBtn);
      infoDiv.append(titleDiv, subDiv);
      li.append(infoDiv, rightDiv);
      playlistList.append(li);
    });
  }

  function probeTrackDuration(track) {
    const tempAudio = new Audio();
    tempAudio.preload = 'metadata';
    tempAudio.src = track.url;
    tempAudio.addEventListener('loadedmetadata', () => {
      if (Number.isFinite(tempAudio.duration) && tempAudio.duration > 0) {
        track.duration = tempAudio.duration;
        if (track.source === 'url') {
          persistUrlTracks();
        }
        renderPlaylist();
        if (tracks[currentIndex]?.id === track.id) {
          const formatted = formatTime(track.duration);
          trackDurationTextEl.textContent = formatted;
          trackDurationBadgeEl.textContent = formatted;
          durationTimeEl.textContent = formatted;
          seekSlider.max = track.duration;
        }
      }
      tempAudio.src = '';
    });
  }

  function loadTrack(index, shouldPlay = true) {
    if (index < 0 || index >= tracks.length) return;
    currentIndex = index;
    const track = tracks[currentIndex];

    audio.src = track.url;
    trackTitleEl.textContent = track.title;
    trackArtistEl.textContent = track.artist;

    const initialDur = formatTime(track.duration);
    trackDurationTextEl.textContent = initialDur;
    trackDurationBadgeEl.textContent = initialDur;
    durationTimeEl.textContent = initialDur;
    currentTimeEl.textContent = '0:00';
    seekSlider.value = 0;
    syncProgressFill(0);

    renderPlaylist();

    if (shouldPlay) {
      setupVisualizer();
      if (audioCtx && audioCtx.state === 'suspended') {
        audioCtx.resume().catch(() => {});
      }
      audio.play().catch(() => {});
    }
  }

  function playOrPause() {
    if (!tracks.length) return;
    if (currentIndex === -1) {
      loadTrack(0, true);
      return;
    }

    setupVisualizer();
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }

    if (audio.paused) {
      audio.play().catch(() => {});
    } else {
      audio.pause();
    }
  }

  function getNextIndex() {
    if (!tracks.length) return -1;
    if (isShuffle && tracks.length > 1) {
      let next = Math.floor(Math.random() * tracks.length);
      if (next === currentIndex) {
        next = (currentIndex + 1) % tracks.length;
      }
      return next;
    }

    if (currentIndex + 1 < tracks.length) {
      return currentIndex + 1;
    }
    return repeatMode === 'all' ? 0 : -1;
  }

  function playNext() {
    const nextIdx = getNextIndex();
    if (nextIdx !== -1) {
      loadTrack(nextIdx, true);
    } else {
      audio.pause();
      audio.currentTime = 0;
      updatePlayButtonUI();
    }
  }

  function playPrev() {
    if (!tracks.length) return;
    if (audio.currentTime > 3) {
      audio.currentTime = 0;
      return;
    }
    const prevIdx = currentIndex > 0 ? currentIndex - 1 : tracks.length - 1;
    loadTrack(prevIdx, true);
  }

  // Add audio files from PC and persist in IndexedDB until Remove is clicked
  audioFilesInput?.addEventListener('change', async (event) => {
    const files = Array.from(event.target.files || []);
    if (!files.length) return;

    for (const file of files) {
      const parsed = parseArtistAndTitle(file.name);
      const id = `file-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const track = {
        id,
        title: parsed.title,
        artist: parsed.artist,
        duration: NaN,
        url: URL.createObjectURL(file),
        source: 'file'
      };
      tracks.push(track);
      probeTrackDuration(track);
      await saveFileTrackToDb({
        id,
        title: parsed.title,
        artist: parsed.artist,
        duration: NaN,
        blob: file
      });
    }

    if (urlStatusEl) {
      urlStatusEl.textContent = `Saved ${files.length} file${files.length > 1 ? 's' : ''} from PC until removed.`;
    }
    renderPlaylist();
    audioFilesInput.value = '';
  });

  // Add song via direct audio URL and persist in localStorage until Remove is clicked
  addUrlForm?.addEventListener('submit', (event) => {
    event.preventDefault();
    const rawUrl = (songUrlInput?.value || '').trim();
    if (!rawUrl) return;

    try {
      new URL(rawUrl);
    } catch {
      if (urlStatusEl) {
        urlStatusEl.textContent = 'Please enter a valid audio URL (starting with http:// or https://).';
      }
      return;
    }

    const customTitle = (songTitleInput?.value || '').trim();
    const customArtist = (songArtistInput?.value || '').trim();

    const newTrack = {
      id: `url-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      title: customTitle || inferTitleFromUrl(rawUrl),
      artist: customArtist || 'URL Stream',
      duration: NaN,
      url: rawUrl,
      source: 'url'
    };

    tracks.push(newTrack);
    persistUrlTracks();
    probeTrackDuration(newTrack);
    renderPlaylist();

    if (urlStatusEl) {
      urlStatusEl.textContent = `Saved "${newTrack.title}" to playlist until removed.`;
    }
    addUrlForm.reset();
  });

  // Remove track ONLY when its Remove button is clicked
  playlistList?.addEventListener('click', async (event) => {
    const removeBtn = event.target.closest('.remove-track-btn');
    if (removeBtn) {
      event.stopPropagation();
      const li = removeBtn.closest('.playlist-item');
      const idx = Number(li?.dataset.index);
      if (!Number.isInteger(idx) || idx < 0 || idx >= tracks.length) return;

      const removed = tracks[idx];
      if (removed.source === 'file') {
        URL.revokeObjectURL(removed.url);
        await deleteFileTrackFromDb(removed.id);
      } else if (removed.source === 'url') {
        tracks.splice(idx, 1);
        persistUrlTracks();
      }

      if (removed.source !== 'url') {
        tracks.splice(idx, 1);
      }

      if (tracks.length === 0) {
        audio.pause();
        audio.src = '';
        currentIndex = -1;
        trackTitleEl.textContent = 'No song loaded';
        trackArtistEl.textContent = 'Unknown Artist';
        trackDurationTextEl.textContent = '0:00';
        trackDurationBadgeEl.textContent = '0:00';
        durationTimeEl.textContent = '0:00';
        currentTimeEl.textContent = '0:00';
        seekSlider.value = 0;
        syncProgressFill(0);
        updatePlayButtonUI();
      } else if (idx === currentIndex) {
        const nextIdx = Math.min(idx, tracks.length - 1);
        loadTrack(nextIdx, !audio.paused);
      } else if (idx < currentIndex) {
        currentIndex -= 1;
      }

      renderPlaylist();
      return;
    }

    const li = event.target.closest('.playlist-item');
    if (li) {
      const idx = Number(li.dataset.index);
      if (Number.isInteger(idx)) {
        loadTrack(idx, true);
      }
    }
  });

  playlistSearch?.addEventListener('input', renderPlaylist);

  playPauseBtn?.addEventListener('click', playOrPause);
  nextBtn?.addEventListener('click', playNext);
  prevBtn?.addEventListener('click', playPrev);

  shuffleBtn?.addEventListener('click', () => {
    isShuffle = !isShuffle;
    shuffleBtn.classList.toggle('active', isShuffle);
  });

  repeatBtn?.addEventListener('click', () => {
    if (repeatMode === 'off') repeatMode = 'all';
    else if (repeatMode === 'all') repeatMode = 'one';
    else repeatMode = 'off';
    updateRepeatButtonUI();
  });

  audio.addEventListener('loadedmetadata', () => {
    const dur = Number.isFinite(audio.duration) ? audio.duration : 0;
    const formatted = formatTime(dur);
    seekSlider.max = dur || 100;
    durationTimeEl.textContent = formatted;
    trackDurationTextEl.textContent = formatted;
    trackDurationBadgeEl.textContent = formatted;

    if (tracks[currentIndex]) {
      tracks[currentIndex].duration = dur;
      if (tracks[currentIndex].source === 'url') {
        persistUrlTracks();
      }
      renderPlaylist();
    }
  });

  audio.addEventListener('timeupdate', () => {
    if (!isSeeking && Number.isFinite(audio.duration) && audio.duration > 0) {
      seekSlider.value = audio.currentTime;
      currentTimeEl.textContent = formatTime(audio.currentTime);
      syncProgressFill((audio.currentTime / audio.duration) * 100);
    }
  });

  seekSlider?.addEventListener('input', () => {
    isSeeking = true;
    const val = Number(seekSlider.value);
    const max = Number(seekSlider.max) || 100;
    currentTimeEl.textContent = formatTime(val);
    syncProgressFill((val / max) * 100);
  });

  seekSlider?.addEventListener('change', () => {
    audio.currentTime = Number(seekSlider.value);
    isSeeking = false;
  });

  audio.addEventListener('play', updatePlayButtonUI);
  audio.addEventListener('pause', updatePlayButtonUI);

  audio.addEventListener('ended', () => {
    if (repeatMode === 'one') {
      audio.currentTime = 0;
      audio.play().catch(() => {});
    } else {
      playNext();
    }
  });

  function applyVolume(vol) {
    audio.volume = vol;
    audio.muted = vol === 0;
    volumeValueEl.textContent = `${Math.round(vol * 100)}%`;
    muteBtn.textContent = vol === 0 ? 'Muted' : 'Volume';
    syncVolumeFill(vol);
  }

  volumeSlider?.addEventListener('input', () => {
    applyVolume(Number(volumeSlider.value));
  });

  muteBtn?.addEventListener('click', () => {
    audio.muted = !audio.muted;
    if (audio.muted) {
      muteBtn.textContent = 'Muted';
      volumeValueEl.textContent = '0%';
      syncVolumeFill(0);
    } else {
      const vol = Number(volumeSlider.value) || 0.8;
      audio.volume = vol;
      muteBtn.textContent = 'Volume';
      volumeValueEl.textContent = `${Math.round(vol * 100)}%`;
      syncVolumeFill(vol);
    }
  });

  async function initPlayer() {
    const savedUrlTracks = loadSavedUrlTracks();
    const savedFileTracks = await loadSavedFileTracksFromDb();
    tracks = [...defaultTracks, ...savedUrlTracks, ...savedFileTracks];

    const initialVol = Number(volumeSlider?.value || 0.8);
    applyVolume(initialVol);
    tracks.forEach(probeTrackDuration);
    loadTrack(0, false);
    updatePlayButtonUI();
    updateRepeatButtonUI();
    drawVisualizer();
  }

  initPlayer();

  window.addEventListener('beforeunload', () => {
    if (animId) cancelAnimationFrame(animId);
    tracks.forEach((t) => {
      if (t.source === 'file') URL.revokeObjectURL(t.url);
    });
  });
});