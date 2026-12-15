// SPDX-License-Identifier: Apache-2.0
import {fileURLToPath} from 'node:url';

export const game = {
  root: fileURLToPath(new URL('../', import.meta.url)),
  slug: 'mech-sim',
  engineCommit: 'd6da91b91374d28bdd7c201d214f5618b247904c',
  dependencies: {
    'modules/collision/index.js': ['math'],
    'modules/geometry/index.js': ['collision'],
  },
  modules: {
    'modules/time/index.js': '60c1532aaaac36beceb3e81f1a935c59478976b2',
    'modules/math/index.js': '45e5fc4d6c6daa472a89fa59c80e6fd70b2c1455',
    'modules/collision/index.js': '60975e1e1d5914f0610de2e3ed3cbb241ce7f571',
    'modules/navigation/index.js': 'a1eb1814db836b6a8c841d2d41552232e23fdf78',
    'modules/geometry/index.js': '921ec893482a37e2503886ef42af3cd0bb2baca4',
    'modules/chip-audio/index.js': '4b7f219deaf273fa7178558a3bb214bb003d8b6d',
  },
  files: [
    'index.html', 'style.css', 'LICENSE', 'NOTICE',
    'src/main.js', 'src/input.js', 'src/game.js', 'src/missions.js',
    'src/art.js', 'src/audio.js', 'src/tour.js', 'src/offline.js',
  ],
};
