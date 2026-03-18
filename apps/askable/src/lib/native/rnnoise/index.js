// Loads the compiled native addon.
//
// We support arch-specific prebuilt binaries:
//   build/Release/<platform>-<arch>/rnnoise.node
//
// Examples:
//   build/Release/linux-x64/rnnoise.node
//   build/Release/darwin-arm64/rnnoise.node
//
// Fallback to legacy layout:
//   build/Release/rnnoise.node
const path = require('path');
const fs = require('fs');

function loadBinding() {
  const platform = process.platform; // 'linux', 'darwin', ...
  const arch = process.arch; // 'x64', 'arm64', ...
  const platformArchDir = `${platform}-${arch}`;

  const candidates = [
    path.join(
      __dirname,
      'build',
      'Release',
      platformArchDir,
      'rnnoise.node',
    ),
    // legacy location:
    path.join(__dirname, 'build', 'Release', 'rnnoise.node'),
  ];

  for (const candidatePath of candidates) {
    if (fs.existsSync(candidatePath)) {
      // eslint-disable-next-line import/no-dynamic-require, global-require
      return require(candidatePath);
    }
  }

  throw new Error(
    `rnnoise native addon not found. Tried: ${candidates.join(', ')}`,
  );
}

module.exports = loadBinding();

