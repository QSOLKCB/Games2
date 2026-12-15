// SPDX-License-Identifier: Apache-2.0
import {fileURLToPath} from 'node:url';

export const game = {
  root: fileURLToPath(new URL('../', import.meta.url)),
  slug: 'need4speed2',
  engineCommit: 'd6da91b91374d28bdd7c201d214f5618b247904c',
  dependencies: {
    'modules/road-arcade/index.js': ['math'],
    'modules/terrain/index.js': ['math'],
    'modules/scenic3d/index.js': ['math', 'terrain'],
  },
  modules: {
    'modules/time/index.js': '60c1532aaaac36beceb3e81f1a935c59478976b2',
    'modules/math/index.js': '45e5fc4d6c6daa472a89fa59c80e6fd70b2c1455',
    'modules/road-arcade/index.js': '48dea1329eabcfe5a24f7931ca3c1c26a83ac231',
    'modules/chip-audio/index.js': '4b7f219deaf273fa7178558a3bb214bb003d8b6d',
    'modules/terrain/index.js': 'bf717a82272c69e16f58875d009da7b6567edbd2',
    'modules/scenic3d/index.js': '1eaeb9ba5cf08aea3d3a4a21cc56dbd79f48d3f8',
    'modules/vehicle-audio/index.js': 'dbed558a9a85e6cd6a21a09417e1535b47ad61cd',
  },
  files: [
    'index.html', 'style.css', 'LICENSE', 'NOTICE',
    'src/main.js', 'src/input.js', 'src/game.js', 'src/tracks.js', 'src/records.js',
    'src/art.js', 'src/audio.js', 'src/tour.js', 'src/offline.js',
  ],
};
