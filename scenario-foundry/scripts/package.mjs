// SPDX-License-Identifier: Apache-2.0
import {fileURLToPath} from 'node:url';

export const game = {
  root: fileURLToPath(new URL('../', import.meta.url)),
  slug: 'scenario-foundry',
  engineCommit: 'd6da91b91374d28bdd7c201d214f5618b247904c',
  modules: {
    'modules/time/index.js': '60c1532aaaac36beceb3e81f1a935c59478976b2',
    'modules/chip-audio/index.js': '4b7f219deaf273fa7178558a3bb214bb003d8b6d',
  },
  files: [
    'index.html', 'style.css', 'LICENSE', 'NOTICE',
    'src/main.js', 'src/input.js', 'src/game.js', 'src/scenarios.js', 'src/format.js',
    'src/editor.js', 'src/render.js', 'src/art.js',
    'src/audio.js', 'src/tour.js', 'src/offline.js',
  ],
};
