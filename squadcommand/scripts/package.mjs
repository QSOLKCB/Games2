// SPDX-License-Identifier: Apache-2.0
import {fileURLToPath} from 'node:url';

export const game = {
  root: fileURLToPath(new URL('../', import.meta.url)),
  slug: 'squadcommand',
  engineCommit: 'd6da91b91374d28bdd7c201d214f5618b247904c',
  modules: {
    'modules/navigation/index.js': 'a1eb1814db836b6a8c841d2d41552232e23fdf78',
    'modules/combat2d/index.js': 'd24819bf1d3d7bca65a96625621c282038fae0f8',
    'modules/time/index.js': '60c1532aaaac36beceb3e81f1a935c59478976b2',
    'modules/chip-audio/index.js': '4b7f219deaf273fa7178558a3bb214bb003d8b6d',
  },
  files: [
    'index.html', 'style.css', 'LICENSE', 'NOTICE', 'src/app.js',
    'src/crew.js', 'src/charts.js', 'src/routes.js', 'src/mission.js',
    'src/drones.js', 'src/controls.js', 'src/sound.js', 'src/terrain.js',
    'src/sprites.js', 'src/display.js', 'src/tour.js', 'src/offline.js',
  ],
};
