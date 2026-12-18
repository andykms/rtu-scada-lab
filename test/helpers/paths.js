const path = require('path');

/** Корень репозитория rtu-scada-lab */
const ROOT = path.resolve(__dirname, '../..');

/** Скомпилированное ядро Electron (npm run build:electron) */
const electronDist = path.join(ROOT, 'dist', 'electron');

/**
 * @param {string} relativePath — путь относительно dist/electron, например classes/data-types/number/number.class
 */
function requireElectron(relativePath) {
  const suffix = relativePath.endsWith('.js') ? '' : '.js';
  return require(path.join(electronDist, relativePath + suffix));
}

module.exports = {
  ROOT,
  electronDist,
  requireElectron,
};