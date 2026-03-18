## RNNoise native binding (optional)

This folder contains a small Node native addon that wraps **RNNoise** for server-side noise reduction.

### What it does
- Exposes a minimal API to process one RNNoise frame at a time.
- Intended to be used by `src/lib/websocket/server-nr.js` as the preferred backend when enabled.
- **Important:** In this codebase we use NR for *analysis only* (VAD RMS/activity detection), while audio forwarded to Gemini remains raw.

### Prereqs
- A C toolchain (Xcode Command Line Tools on macOS).
- `node-gyp` (comes via npm toolchain, typically via `npm i -g node-gyp` or via local `npx node-gyp`).
- Autotools for building RNNoise itself once (only needed when you want to regenerate the vendor `.o` files):
  - `autoconf`, `automake`, `libtool` (on macOS you can install via Homebrew: `brew install autoconf automake libtool`).

### RNNoise source (GitHub checkout)
This addon links RNNoise sources from a **vendored checkout** path:

- `apps/askable/vendor/rnnoise/`

To populate this directory in a fresh clone:

1. From the repo root, create the vendor directory if it does not exist:

   ```bash
   cd apps/askable
   mkdir -p vendor
   ```

2. Clone the official RNNoise repository into `vendor/rnnoise`:

   ```bash
   cd vendor
   git clone https://github.com/xiph/rnnoise.git rnnoise
   cd rnnoise
   ```

3. Download and unpack matching RNNoise model weights (required for a consistent build).  
   Go to the RNNoise models index (`https://media.xiph.org/rnnoise/models/`) in a browser and pick the tarball that matches the RNNoise source version you are using. For example:

   ```bash
   # Example – adjust filename to match the version you want:
   curl -L -O https://media.xiph.org/rnnoise/models/rnnoise_data-0b50c45.tar.gz
   tar xzf rnnoise_data-0b50c45.tar.gz
   ```

   This will extract `src/rnnoise_data.c`, `src/rnnoise_data.h`, and related model files into the RNNoise checkout.

4. Generate RNNoise build files and build the library once. From `apps/askable/vendor/rnnoise`:

   ```bash
   cd apps/askable/vendor/rnnoise
   ./autogen.sh        # downloads/validates rnnoise_data* and generates configure script
   ./configure
   make -j             # builds librnnoise and object files under src/
   ```

   After this step, RNNoise is fully built and the object files under `src/` are ready to be consumed by the native addon build (`binding.gyp` points at these sources/objects).

### Native addon build (rnnoise.node)
From `apps/askable/`:

```bash
npm i
npx node-gyp rebuild --directory src/lib/native/rnnoise
```

This produces `build/Release/rnnoise.node`.

> Note: The RNNoise Git checkout under `vendor/rnnoise` is used only as *source* for the native addon build.  
> It is not required to be a Git submodule; you can treat it as pure vendored code (and typically keep `.git/` inside `vendor/rnnoise` out of the main repo index).

### Runtime configuration
Set `ASKABLE_SERVER_NR_BACKEND=rnnoise` to prefer the native backend.
Optionally set `ASKABLE_RNNOISE_MODEL_PATH=/path/to/rnnoise_model` for custom model weights.

