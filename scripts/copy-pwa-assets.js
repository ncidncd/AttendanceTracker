const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const publicDir = path.join(root, 'public');
const distDir = path.join(root, 'dist');
const rootIcon = path.join(root, 'icon.png');
const distIcon = path.join(distDir, 'icon.png');

function copyRecursive(from, to) {
  if (!fs.existsSync(from)) return;
  const stat = fs.statSync(from);
  if (stat.isDirectory()) {
    fs.mkdirSync(to, { recursive: true });
    for (const entry of fs.readdirSync(from)) {
      copyRecursive(path.join(from, entry), path.join(to, entry));
    }
    return;
  }

  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.copyFileSync(from, to);
}

if (!fs.existsSync(distDir)) {
  console.warn('dist directory does not exist. Run npm run pwa:build first.');
  process.exit(0);
}

copyRecursive(publicDir, distDir);
copyRecursive(rootIcon, distIcon);

console.log('PWA public assets copied to dist.');