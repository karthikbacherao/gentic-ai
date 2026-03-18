// Loads the compiled native addon.
// Build output: `build/Release/rnnoise.node`

const path = require('path');

function loadBinding() {
  // Resolve relative to this folder
  const bindingPath = path.join(__dirname, 'build', 'Release', 'rnnoise.node');
  // eslint-disable-next-line import/no-dynamic-require, global-require
  return require(bindingPath);
}

module.exports = loadBinding();

