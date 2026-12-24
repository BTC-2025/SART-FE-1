import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();

function walkFiles(dir, exts = ['.ts', '.tsx', '.js', '.jsx', '.mjs']) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (['node_modules', '.next', '.git', 'src'].includes(entry.name) && dir.endsWith('src')) {
        // skip accidental nested src/src if present
        if (entry.name === 'src') continue;
      }
      if (!['node_modules', '.next', '.git'].includes(entry.name)) {
        out.push(...walkFiles(full, exts));
      }
    } else if (exts.some((e) => entry.name.endsWith(e))) {
      out.push(full);
    }
  }
  return out;
}

test('No hardcoded third-party sk-live keys or fuel.indianapi.in in src/app/api', () => {
  const apiFiles = walkFiles(path.join(ROOT, 'src', 'app', 'api'));
  assert.ok(apiFiles.length > 0, 'Expected API route files to exist');
  for (const file of apiFiles) {
    const content = fs.readFileSync(file, 'utf8');
    assert.equal(
      content.includes('fuel.indianapi.in'),
      false,
      `Found fuel.indianapi.in in ${path.relative(ROOT, file)}`
    );
    assert.equal(
      /sk-live-[A-Za-z0-9]{16,}/.test(content),
      false,
      `Found hardcoded sk-live key in ${path.relative(ROOT, file)}`
    );
  }
});

test('Standalone Admin & SuperAdmin integration is intact (no SART-AD-1-main dependency)', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  assert.equal(pkg.scripts.dev.includes('run-with-admin'), false, 'dev script should not depend on run-with-admin');
  assert.equal(pkg.scripts.start.includes('run-with-admin'), false, 'start script should not depend on run-with-admin');

  const requiredDeps = ['axios', 'react-router-dom', 'react-toastify', 'recharts', 'mongoose', 'jsonwebtoken'];
  for (const dep of requiredDeps) {
    assert.ok(pkg.dependencies[dep], `Missing required dependency: ${dep}`);
  }

  const requiredFiles = [
    'src/components/KanchiraAdmin.tsx',
    'src/app/AdminSart/page.tsx',
    'src/app/SuperAdmin/page.tsx',
    'src/app/api/[...segments]/route.js',
    'src/admin-pages/SuperAdminPanel/SuperAdminPage.jsx',
  ];
  for (const rel of requiredFiles) {
    assert.ok(fs.existsSync(path.join(ROOT, rel)), `Missing required standalone file: ${rel}`);
  }

  const nextConfig = fs.readFileSync(path.join(ROOT, 'next.config.mjs'), 'utf8');
  assert.ok(nextConfig.includes('/AdminSart/api/:path*'), 'next.config.mjs must rewrite /AdminSart/api/:path*');
  assert.ok(nextConfig.includes('/superadmin/:path*'), 'next.config.mjs must rewrite /superadmin/:path*');
});

test('Core API routes and Planning Trip components exist', () => {
  const required = [
    'src/app/api/tours/route.ts',
    'src/app/api/fuel-prices/route.ts',
    'src/app/api/rental/bookings/route.ts',
    'src/app/api/used-vehicles/route.ts',
    'src/app/api/fastag/plans/route.ts',
    'src/components/trains/TourBuilderView.tsx',
    'src/app/FastTag/page.tsx',
  ];
  for (const rel of required) {
    assert.ok(fs.existsSync(path.join(ROOT, rel)), `Missing ${rel}`);
  }

  const tourContent = fs.readFileSync(path.join(ROOT, 'src/components/trains/TourBuilderView.tsx'), 'utf8');
  assert.ok(tourContent.includes('Planning Trip'), 'TourBuilderView should use Planning Trip title');
  assert.ok(tourContent.includes('Trip ID:'), 'TourBuilderView should display Trip ID after booking');
  assert.ok(tourContent.includes('Booked By:'), 'TourBuilderView should display booked user details');
});

test('Layout.js does not expose removed Special Coupons sidebar item', () => {
  const layout = fs.readFileSync(path.join(ROOT, 'src/components/Layout.js'), 'utf8');
  assert.equal(layout.includes('Special Coupons'), false, 'Special Coupons should be removed from Layout.js');
});
