// SPDX-License-Identifier: Apache-2.0
import {fileURLToPath} from 'node:url';

export const game = {
  root: fileURLToPath(new URL('../', import.meta.url)),
  slug: 'street-duel',
  engineCommit: 'd6da91b91374d28bdd7c201d214f5618b247904c',
  modules: {
    'modules/combat2d/index.js': 'd24819bf1d3d7bca65a96625621c282038fae0f8',
    'modules/time/index.js': '60c1532aaaac36beceb3e81f1a935c59478976b2',
    'modules/motion2d/index.js': '56174c2bc135239ff8677bd337665df54f0df4e5',
    'modules/sprite2d/index.js': '30a62b8f07dcd3d71161f8730fae1bd89c08df76',
    'modules/chip-audio/index.js': '4b7f219deaf273fa7178558a3bb214bb003d8b6d',
  },
  files: [
    'index.html', 'style.css', 'LICENSE', 'NOTICE', 'src/app.js',
    'src/league.js', 'src/duel.js', 'src/controls.js', 'src/score.js',
    'src/heads.js', 'src/actors.js', 'src/skyline.js', 'src/display.js',
    'src/tour.js', 'src/offline.js',
  ],
};
