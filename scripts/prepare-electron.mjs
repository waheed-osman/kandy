import fs from 'node:fs';

const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
const electronPkg = JSON.parse(
  fs.readFileSync('node_modules/electron/package.json', 'utf8')
);

pkg.version = '1.0.0';
pkg.description = 'Sweet Crush Match-3 Game for Windows';
pkg.author = 'Sweet Crush';
pkg.main = 'electron/main.cjs';
pkg.devDependencies = {
  ...(pkg.devDependencies ?? {}),
  electron: electronPkg.version,
};

fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2));
