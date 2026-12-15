# Orbital · microphone mode

Serve this directory over HTTPS or use localhost. WebGL 2 and Web Audio with AudioWorklet are required. No music is played by the page. Select **Tap to listen**, allow access, and play Daft Punk’s *Giorgio by Moroder* on external speakers.

The built-in reference is a 90-second spectral fingerprint derived from the [official Apple Music preview](https://music.apple.com/us/song/giorgio-by-moroder/617154360). The first match must overlap this passage. The + timer is relative to that sample. Beyond it, Following audio indicates continuation driven by live sound without further identity checks. Silence breaks the lock.

The sliders icon opens **Learn full track**, which indexes a complete uninterrupted play from speakers or a local copy of the studio recording. Learning through the microphone takes about 9:05 from sound onset. Start in a quiet room and keep the tab active. Saved fingerprints are specific to this browser and origin. Use **Settings → Forget saved fingerprint** to erase one. Audio samples stay in memory and never go to an audio output, network service or persistent storage. Only compact feature words are saved after opt-in learning and a match.

The worklet downmixes to 8 kHz. Each 40 ms, a 512-point FFT yields one 32-bit word describing changes in adjacent frequency bands. The matcher scans the reference for a 3.2 s window, checks the margin against other positions and requires two consistent offsets. Live frequency levels drive lighting, and the audio clock determines the position of the C++ camera. Background noise, headphones, edits, speed or pitch changes and reverberation can prevent recognition.

To rebuild the included WebAssembly and JS wrapper, run sh build.sh using Zig 0.13.0 on Linux. Set ZIG to the compiler path if needed. No build is required to run the published site.

## The crossing

The shoreline responds subtly to the pointer while waiting. The waveform inside the eclipse shows microphone input. After recognition, the foreground slips away and the eclipse expands into a passage of light. Thirty-two live frequency bands drive the pillars. The long-form flight changes elevation, lighting and speed at estimated musical cues. With the built-in reference, time is excerpt-relative. A learned full fingerprint enables the album timeline.

Move the pointer, tap the scene or press a key to reveal the controls. F toggles fullscreen on supported browsers, Space toggles the mic and Escape stops listening. Reduced-motion mode keeps the camera still.
