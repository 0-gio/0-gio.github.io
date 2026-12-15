#!/bin/sh
set -eu
export ZIG_GLOBAL_CACHE_DIR=/tmp/zig-cache
"${ZIG:-zig}" c++ -std=c++17 -target wasm32-freestanding -nostdlib -fno-exceptions -fno-rtti -O3 -Wl,--strip-all -Wl,--no-entry -Wl,--export=terrain -Wl,--export=faces -Wl,--export=size -Wl,--export=count -Wl,--export=scene  world.cpp -o world.wasm
printf "const wasm='%s';\n" "$(base64 -w0 world.wasm)" > wasm.js
