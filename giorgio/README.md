# Orbital

Open index.html in a WebGL 2 browser. For Spotify, serve the directory over HTTPS or run python3 -m http.server 4141 and open http://localhost:4141/. The official Spotify player loads only after pressing Play track. Spotify determines playback availability and preview length. The recording is not bundled. Local audio stays on the device. Solar Transit is an original 64-second Web Audio demo.

Space toggles playback and the arrow keys skip five seconds when focus is outside the controls. Move the pointer for parallax. Use the bottom progress strip to seek. The strip is decorative, not a measured waveform.

world.cpp generates a repeating triangle mesh and evaluates camera, lighting and pulse cues at the playback time. Spotify events supply timestamps, with interpolation between events and an approximate 113 BPM pulse. The choreography uses estimated section timings for the studio track. Local playback and the demo also feed real frequency levels to the shaders. render.js draws the sky, lake, terrain and floating lights using WebGL 2. music.js handles sound and playback.

To rebuild the included WebAssembly and offline wrapper, run sh build.sh using Zig 0.13.0 on Linux. Set ZIG to the compiler path if needed. No build is required to play.
