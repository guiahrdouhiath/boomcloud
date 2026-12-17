# Intro asset source

The runtime loads exactly 16 vanilla Minecraft explosion frames from `assets/particles/explosion_0.png` through `assets/particles/explosion_15.png`. They were downloaded from the public [InventivetalentDev/minecraft-assets](https://github.com/InventivetalentDev/minecraft-assets) repository, branch `1.21.4`, at `assets/minecraft/textures/particle/`.

All audio is generated procedurally through a single Web Audio API `AudioContext`: a 1.5-second filtered-noise fuse, a 1.2-second low-frequency explosion with filtered noise, and a short UI click. The runtime has no external audio assets or audio fetch requests.
