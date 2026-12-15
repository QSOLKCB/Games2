// SPDX-License-Identifier: Apache-2.0
// Digital driver. Browser trials also hold commands between observations.
import {TRACKS} from '../kart-racer/src/tracks.js';

export function drive(s) {
  const c=s.cars[0],track=TRACKS[s.stage];
  const curve=track.road.sample(c.distance+7);
  const d=c.distance%track.road.length;
  const f=track.features.find(f=>f.at>d&&f.at-d<38);
  const aim=!f ? 0 : f.kind==='mud' ? (f.x<0?2.8:-2.8) : f.x;
  const error=(aim-c.offset-c.lateralSpeed*.16)*.42+curve*c.speed*.32;
  return {steer:Math.abs(error)<.29?0:Math.sign(error),drift:Math.abs(curve)>.011,use:!!c.item};
}
