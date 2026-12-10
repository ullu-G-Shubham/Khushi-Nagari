import { GLOBAL_CONFIG } from "../config/globalConfig";
import { checkOptionalMediaExists, getMediaUrl } from "../utils/mediaHelper";

class PersistentAudioEngine {
  constructor() {
    this.audio = null;
    this.audioCtx = null;
    this.analyser = null;
    this.sourceNode = null;
    this.freqData = null;

    this.isPlaying = false;
    this.userWantsMusic = false;
    this.voicePauseCount = 0;
    this.isPausedForVoice = false;
    this.wasPlayingBeforeVoice = false;

    this.activeSceneTrack = "global"; // "welcome" | "global"
    this._currentTrackKey = "global";
    this._welcomeChecked = false;
    this._welcomeAvailable = false;
    this._trackSwapSeq = 0;

    this.hasError = false;
    this.baseVolume = 0.45;
    this.listeners = new Set();
    this.energyListeners = new Set();
    this.energyTimer = null;
    this.fadeInterval = null;
  }

  _configureAudioSession() {
    try {
      if (typeof navigator !== "undefined" && "audioSession" in navigator) {
        navigator.audioSession.type = "playback";
      }
    } catch {
      // Ignore if browser does not permit setting audioSession
    }
  }

  async _isWelcomeSongAvailable() {
    if (this._welcomeChecked) return this._welcomeAvailable;
    const rel =
      GLOBAL_CONFIG.media.welcomeSong || "main/02-welcome/welcome-song-1.mp3";
    const exists = await checkOptionalMediaExists(rel);
    this._welcomeChecked = true;
    this._welcomeAvailable = Boolean(exists);
    return this._welcomeAvailable;
  }

  async _resolveDesiredTrack(targetTrack) {
    const requested = targetTrack === "welcome" ? "welcome" : "global";
    if (requested === "welcome") {
      const ok = await this._isWelcomeSongAvailable();
      if (ok) {
        const rel =
          GLOBAL_CONFIG.media.welcomeSong ||
          "main/02-welcome/welcome-song-1.mp3";
        return { key: "welcome", url: getMediaUrl(rel) };
      }
    }
    return { key: "global", url: getMediaUrl(GLOBAL_CONFIG.media.bgSong) };
  }

  _ensureAudioElement(initialUrl) {
    if (this.audio) return this.audio;
    this._configureAudioSession();
    const audio = new Audio();
    audio.crossOrigin = "anonymous";
    audio.src = initialUrl || getMediaUrl(GLOBAL_CONFIG.media.bgSong);
    audio.loop = true;
    audio.preload = "auto";
    audio.volume = this.baseVolume;

    audio.addEventListener("play", () => {
      this.isPlaying = true;
      this.hasError = false;
      this._startEnergyLoop();
      this._notify();
    });

    audio.addEventListener("pause", () => {
      this.isPlaying = false;
      this._stopEnergyLoop();
      this._notify();
    });

    audio.addEventListener("error", () => {
      // If dedicated welcome track fails at runtime, silently fall back to global BG song
      if (this._currentTrackKey === "welcome") {
        this._welcomeChecked = true;
        this._welcomeAvailable = false;
        this._currentTrackKey = "global";
        const fallbackUrl = getMediaUrl(GLOBAL_CONFIG.media.bgSong);
        audio.src = fallbackUrl;
        audio.load();
        if (this.userWantsMusic && this.voicePauseCount === 0) {
          audio.play().catch(() => {});
        }
        return;
      }
      this.hasError = true;
      this.isPlaying = false;
      this._stopEnergyLoop();
      this._notify();
    });

    this.audio = audio;
    return audio;
  }

  _ensureAnalyser() {
    if (this.analyser || !this.audio) return;
    try {
      const AudioContextClass =
        window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      const ctx = new AudioContextClass();
      const source = ctx.createMediaElementSource(this.audio);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 64;
      analyser.smoothingTimeConstant = 0.82;
      source.connect(analyser);
      analyser.connect(ctx.destination);
      this.audioCtx = ctx;
      this.sourceNode = source;
      this.analyser = analyser;
      this.freqData = new Uint8Array(analyser.frequencyBinCount);
    } catch {
      // Graceful fallback if Web Audio API / CORS fails when file is missing
      this.analyser = null;
    }
  }

  _startEnergyLoop() {
    if (this.energyTimer) return;
    this.energyTimer = window.setInterval(() => {
      let energy = 0.25;
      if (this.analyser && this.freqData && this.isPlaying) {
        try {
          this.analyser.getByteFrequencyData(this.freqData);
          const bassBins = 5;
          let sum = 0;
          for (let i = 0; i < bassBins; i += 1) {
            sum += this.freqData[i] || 0;
          }
          energy = Math.min(1, sum / (bassBins * 255));
        } catch {
          energy = 0.25;
        }
      } else if (this.isPlaying) {
        energy = 0.25 + 0.2 * Math.abs(Math.sin(Date.now() / 420));
      }
      this.energyListeners.forEach((cb) => cb(energy));
    }, 65);
  }

  _stopEnergyLoop() {
    if (this.energyTimer) {
      window.clearInterval(this.energyTimer);
      this.energyTimer = null;
    }
    this.energyListeners.forEach((cb) => cb(0));
  }

  _fadeVolumeTo(targetVol, durationMs = 350, onDone) {
    if (!this.audio) {
      onDone?.();
      return;
    }
    if (this.fadeInterval) {
      window.clearInterval(this.fadeInterval);
      this.fadeInterval = null;
    }
    const startVol = this.audio.volume;
    const steps = 10;
    const stepMs = Math.max(16, Math.floor(durationMs / steps));
    let currentStep = 0;

    this.fadeInterval = window.setInterval(() => {
      currentStep += 1;
      const ratio = currentStep / steps;
      const nextVol = startVol + (targetVol - startVol) * ratio;
      if (this.audio) {
        this.audio.volume = Math.max(0, Math.min(1, nextVol));
      }
      if (currentStep >= steps) {
        window.clearInterval(this.fadeInterval);
        this.fadeInterval = null;
        onDone?.();
      }
    }, stepMs);
  }

  async setSceneTrack(trackName = "global", { forcePlay = false } = {}) {
    const normalized = trackName === "welcome" ? "welcome" : "global";
    this.activeSceneTrack = normalized;
    if (forcePlay) {
      this.userWantsMusic = true;
    }

    this._trackSwapSeq += 1;
    const mySeq = this._trackSwapSeq;

    const resolved = await this._resolveDesiredTrack(normalized);
    if (mySeq !== this._trackSwapSeq) return;

    if (!this.audio) {
      this._currentTrackKey = resolved.key;
      if (forcePlay) {
        await this.playBgMusic();
      }
      return;
    }

    if (this._currentTrackKey === resolved.key) {
      if (forcePlay && this.audio.paused && this.voicePauseCount === 0) {
        await this.playBgMusic();
      }
      return;
    }

    const shouldPlayAfterSwap =
      (forcePlay || this.isPlaying || this.userWantsMusic) &&
      this.voicePauseCount === 0;

    if (!this.audio.paused) {
      await new Promise((resolve) => {
        this._fadeVolumeTo(0.01, 320, resolve);
      });
      if (mySeq !== this._trackSwapSeq) return;
      this.audio.pause();
    }

    this._currentTrackKey = resolved.key;
    this.audio.src = resolved.url;
    this.audio.load();

    if (shouldPlayAfterSwap && this.userWantsMusic && this.voicePauseCount === 0) {
      this._configureAudioSession();
      this._ensureAnalyser();
      if (this.audioCtx && this.audioCtx.state === "suspended") {
        try {
          await this.audioCtx.resume();
        } catch {
          // Ignore resume failure
        }
      }
      try {
        this.audio.volume = 0.04;
        await this.audio.play();
        if (mySeq !== this._trackSwapSeq) return;
        this.isPausedForVoice = false;
        this.hasError = false;
        this._fadeVolumeTo(this.baseVolume, 350);
        this._notify();
      } catch {
        this.isPlaying = false;
        this._notify();
      }
    }
  }

  async playBgMusic() {
    this.userWantsMusic = true;
    this.voicePauseCount = 0;
    this.isPausedForVoice = false;
    this.wasPlayingBeforeVoice = false;

    const resolved = await this._resolveDesiredTrack(this.activeSceneTrack);
    this._configureAudioSession();
    const audio = this._ensureAudioElement(resolved.url);
    if (this._currentTrackKey !== resolved.key) {
      this._currentTrackKey = resolved.key;
      audio.src = resolved.url;
      audio.load();
    }

    this._ensureAnalyser();
    if (this.audioCtx && this.audioCtx.state === "suspended") {
      try {
        await this.audioCtx.resume();
      } catch {
        // Ignore resume failure
      }
    }
    try {
      audio.volume = this.baseVolume;
      await audio.play();
      this.isPausedForVoice = false;
      this.hasError = false;
      this._notify();
      return true;
    } catch {
      this.isPlaying = false;
      this._notify();
      return false;
    }
  }

  pauseBgMusic() {
    this.userWantsMusic = false;
    this.voicePauseCount = 0;
    this.isPausedForVoice = false;
    this.wasPlayingBeforeVoice = false;
    if (this.fadeInterval) {
      window.clearInterval(this.fadeInterval);
      this.fadeInterval = null;
    }
    if (this.audio && !this.audio.paused) {
      this.audio.pause();
    }
    this._notify();
  }

  async toggleBgMusic() {
    if (this.isPlaying) {
      this.pauseBgMusic();
      return false;
    }
    return this.playBgMusic();
  }

  pauseForVoice() {
    if (this.voicePauseCount === 0) {
      this.wasPlayingBeforeVoice = this.isPlaying || this.userWantsMusic;
    }
    this.voicePauseCount += 1;
    this.isPausedForVoice = true;

    if (!this.audio || this.audio.paused) {
      this._notify();
      return;
    }

    this._fadeVolumeTo(0.02, 240, () => {
      if (this.audio && !this.audio.paused && this.voicePauseCount > 0) {
        this.audio.pause();
      }
      this._notify();
    });
  }

  resumeAfterVoice() {
    this.voicePauseCount = Math.max(0, this.voicePauseCount - 1);
    if (this.voicePauseCount > 0) return;

    const shouldResume =
      (this.wasPlayingBeforeVoice || this.userWantsMusic) &&
      this.userWantsMusic;
    this.isPausedForVoice = false;
    this.wasPlayingBeforeVoice = false;

    if (shouldResume) {
      this._resumePlaybackSmoothly();
    }
    this._notify();
  }

  resetVoicePause() {
    this.voicePauseCount = 0;
    this.isPausedForVoice = false;
    this.wasPlayingBeforeVoice = false;

    if (this.userWantsMusic && (!this.audio || this.audio.paused)) {
      this._resumePlaybackSmoothly();
    }
    this._notify();
  }

  async _resumePlaybackSmoothly() {
    const resolved = await this._resolveDesiredTrack(this.activeSceneTrack);
    const audio = this._ensureAudioElement(resolved.url);
    if (this._currentTrackKey !== resolved.key) {
      this._currentTrackKey = resolved.key;
      audio.src = resolved.url;
      audio.load();
    }
    if (this.voicePauseCount > 0 || !this.userWantsMusic) return;

    if (this.audioCtx && this.audioCtx.state === "suspended") {
      try {
        await this.audioCtx.resume();
      } catch {
        // Ignore
      }
    }
    audio.volume = 0.05;
    audio
      .play()
      .then(() => {
        if (this.voicePauseCount === 0 && this.userWantsMusic) {
          this._fadeVolumeTo(this.baseVolume, 400);
        }
      })
      .catch(() => {});
  }

  getState() {
    return {
      isPlaying: this.isPlaying,
      isPausedForVoice: this.isPausedForVoice,
      hasError: this.hasError,
      activeSceneTrack: this.activeSceneTrack,
    };
  }

  subscribe(cb) {
    this.listeners.add(cb);
    cb(this.getState());
    return () => this.listeners.delete(cb);
  }

  subscribeEnergy(cb) {
    this.energyListeners.add(cb);
    return () => this.energyListeners.delete(cb);
  }

  _notify() {
    const snapshot = this.getState();
    this.listeners.forEach((cb) => cb(snapshot));
  }
}

export const audioEngine = new PersistentAudioEngine();
