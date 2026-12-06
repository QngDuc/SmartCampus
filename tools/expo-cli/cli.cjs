#!/usr/bin/env node

const { existsSync } = require('node:fs');
const { resolve } = require('node:path');

const appRoot = resolve(__dirname, '../../MyApp');
const expoCli = resolve(appRoot, 'node_modules/expo/bin/cli');

if (!existsSync(expoCli)) {
  console.error('Chạy npm install --prefix MyApp để cài Expo cho Smart Campus.');
  process.exit(1);
}

process.chdir(appRoot);
require(expoCli);
