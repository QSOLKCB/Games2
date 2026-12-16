// SPDX-License-Identifier: Apache-2.0
import { parseRegistry, launchPath } from './registry.js';

const byId = (id) => document.getElementById(id);
const cabinet = byId('cabinet');
const rack = byId('cartridge-rack');
const play = byId('play-link');
const art = byId('preview-art');
const fallback = byId('art-fallback');
const live = byId('cabinet-status');
const error = byId('registry-error');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let cartridges = [];
let selection = null;
let selectionToken = 0;
let loadToken = 0;
let insertionTimer = null;

const campaignLink = byId('campaign-link');
const campaigns = new Map([
  ['star-rail', ['The Evacuation Arc', '10 sorties', 'Protect the evacuation lanes from Oris to Solace.', 'Branching routes · timed barriers · flagship duels']],
  ['tower-defence', ['The Lighthouse Chain', '10 islands', 'Keep the beacons lit from Sunwake Bay to Last Meridian.', 'Six towers · 80 waves · endless survival']],
  ['star-command-rts', ['The Dawn Array', '10 sectors', 'Build a colony and race rival fleets to the uplinks.', 'Two doctrines · six unit types · skirmishes']],
  ['combined-arms-rts', ['The Copper March', '10 districts', 'Restore rail service from Slate Ferry to the coast.', 'Mobile Rigs · steel mills · forward Depots']],
  ['mech-rts', ['The Long Peal', '10 islands', 'Hold the bells from Dawn Anvil to the Last Peal.', '27 mech designs · heat tides · skirmishes']],
  ['scenario-foundry', ['The Tide Press', '10 charts', 'Restore the harbour atlas and deliver the last letters.', 'Three printers · ink trails · scenario editor']],
  ['worldconquest', ['The Meridian Compact', '10 charts', 'Lead the Wind League from Saltwind Sound to the council.', 'Trade pacts · contest odds · skirmishes']],
  ['future-detective', ['The Missing Hour', '10 cases', 'Trace a lost hour through the floating city of Vela.', 'Six stations · eight couriers · timeline puzzles']],
  ['kart-racer', ['The Ribbon Rally', '10 tracks', 'Race two laps from Clover Common to Starlight Summit.', 'Six drivers · drift bursts · two cups']],
  ['need4speed2', ['Meridian Grand Tour', '10 circuits', 'Compete for the Coastal and Highland League titles.', 'Four cars · slipstream · ghost trials']],
  ['bridge-command', ['The Lumen Sea', '10 sectors', 'Command Rill from First Light to the return of Sounder.', 'Four stations · orbital rescues · power routing']],
  ['wing-squadron', ['The Orchard Fleet', '10 sorties', 'Escort Lark from Glass Sunrise to Turn of the Year.', 'Free flight · wing orders · two routes per sortie']],
  ['mech-sim', ['The Tidelock Array', '10 districts', 'Rescue crews and restore the tide gates before high water.', 'Three walker frames · cab swivel · heat management']],
  ['voxel-sandbox', ['Sunworks', '10 charts', 'Bring power to the islands from Honey Wharf to Crown of Day.', 'Four recipes · floating circuits · creative workshop']],
  ['survival-frontier', ['Drift Almanac', '10 routes', 'Find stranded travelers from Linden Cove to Vesper Sound.', 'Campcraft · changing weather · 30-day expedition']],
  ['immersive-fps', ['The Listening Station', '10 decks', 'Recover stolen voices from Receiving Bell to The Listening Floor.', 'First-person dives · linked dials · machine encounters']],
  ['cyber-fps', ['Borrowed Sun', '10 districts', 'Return 42 prisms of daylight from Morning Lease to Common Light.', 'Rooftop runs · light curtains · decoys and slow motion']],
  ['futureshock', ['The Rain Engines', '10 basins', 'Restore 33 engines from Brass Horizon to A Sea of Sky.', 'Skimmer flight · machine patrols · sudden squalls']],
  ['tacticalresponse', ['The Lantern Trials', '10 trials', 'Record 35 scenes from House Lights to Closing Night.', 'Two robot helpers · light puzzles · 79 puppets']],
  ['boomer', ['The Ash Crown', '10 keeps', 'Recover 60 gold keys from Coal Gate to The Ash Crown.', 'Three spells · nine Titans · 20 secret vaults']],
  ['space-arena', ['Starfall Cup', '10 arenas', 'Gather shards, hold the gold relays and outfly three aces.', 'Inertial flight · bank shots · timed reflection']],
  ['squadcommand', ['Sunwake Rescue', '10 missions', 'Command four rescuers through the island chain. Bring every chick aboard.', 'Split squads · hold switches · refit crew']],
  ['street-duel', ['Skyline Championship', '10 courts', 'Outplay ten couriers across the city. Win two rounds on each court.', 'Aerial movement · combo links · ring counters']],
  ['arena-fighter', ['Flywheel Cup', '10 bouts', 'Take two rounds from each of ten rivals in changing arenas.', 'Guard heat · throws · signature moves']],
  ['coverfire', ['The Last Redoubt', '10 missions', 'Secure 63 defensive fronts and disable 233 rogue machines.', 'Destructible barricades · relocation · timed shield exposure']],
  ['rail-enforcers', ['The Clear Signal', '10 missions', 'Secure 74 stops, disable 204 rogue machines and scan 93 rescue beacons.', 'Nonlethal pulse · target discrimination · timed cover']],
  ['bubble-rescue', ['The Floating Sanctuary', '10 missions', 'Rescue 263 sky creatures across 72 roosts.', 'Capsules · carry creatures to safety · one-way ledges']],
  ['ninja-combat', ['The Dawn Accord', '10 missions', 'Relight 79 lanterns and defeat 31 wardens across the chain.', 'Airborne strikes · disc throwing and timed reflections']],
  ['fantasy-brawler', ['Crown of Echoes', '10 trials', 'Recover 68 seals and defeat 20 Colossi across the pilgrimage.', 'Solo or two-player local co-op · rune magic and revives']],
  ['stealth-dancer', ['Quiet transmission', '10 missions', 'Download 65 relays across night rooftops.', 'Mote decoys, trip beams and stealth or combat routes']],
  ['urban-vigilante', ['Last broadcast', '10 missions', 'Secure 75 streets and rescue civilians at 48 shelters.', 'Limited arc pulses, destructible barriers and supplies']],
  ['shadow-raiders', ['Obsidian raids', '10 raids', 'Clear 71 districts using strikes, heavy kicks, guards and dodges.', 'Five adversary classes and optional relics']],
  ['platformer', ['Relay gardens', '10 routes', 'Collect three coils, leap chasms and evade patrols across two districts.', 'Checkpoint flags and hidden gems']],
  ['strikepixel', ['Yard league', '10 fixtures', 'Win the league one match at a time. The final goes to 20 points.', 'Quick, arena and marathon matches']],
  ['narc', ['City campaign', '10 districts', '40 streets · 212 sectors. Link signals, rescue operators and find the exit.', 'Up to seven streets per district']],
  ['cyber-ninja', ['Foundry run', '10 routes', 'Break through 78 guarded lines to reach Crown Assembly.', 'Repair bays after warden fights']],
  ['pinball', ['Orbit cup', '10 tables', 'Beat targets from 2,000 to 15,000 points across ten layouts.', 'Separate records for each table']],
  ['neon-apex', ['Grand tour', '10 courses', 'Race 46.92 km from Saffron Coast to Last Light.', 'Separate records for each course']],
  ['starward-signal', ['Expedition', '10 charts', 'Recover up to twelve signals in a single flight and return to port.', 'Deep signals need three echoes']],
]);

function campaignFor(cartridge) {
  return launchPath(cartridge) && campaigns.get(cartridge.slug);
}
function cleared(slug) {
  try {
    const value = localStorage.getItem('games2.' + slug + '.cleared.v1');
    if (/^(?:[1-9]|10)$/.test(value)) return Number(value);
  } catch { /* Each game also supports session-only progress. */ }
  return 0;
}
function renderCampaign() {
  const campaign = selection && campaignFor(selection);
  byId('campaign').hidden = !campaign;
  campaignLink.removeAttribute('href');
  if (!campaign) return;
  const [name, length, detail] = campaign;
  const count = cleared(selection.slug);
  byId('campaign-name').textContent = name;
  byId('campaign-total').textContent = count + ' / 10 cleared';
  byId('campaign-detail').textContent = length + ' · ' + detail;
  byId('campaign-track').replaceChildren(...Array.from({length:10}, (_, i) => {
    const segment = document.createElement('span');
    segment.className = i < count ? 'cleared' : i === count ? 'current' : '';
    return segment;
  }));
  campaignLink.textContent = count === 10 ? 'Replay campaign' : count ? 'Continue · Stage ' + (count + 1) : 'Start campaign';
  if (cabinet.dataset.state === 'ready') campaignLink.href = launchPath(selection) + '#campaign';
}
function refreshProgress() {
  renderCampaign();
  for (const badge of rack.querySelectorAll('[data-progress]')) {
    badge.textContent = cleared(badge.dataset.progress) + '/10';
  }
}
window.addEventListener('pageshow', refreshProgress);
window.addEventListener('storage', refreshProgress);

const statusNames = {
  concept: 'COMING SOON · CONCEPT',
  development: 'COMING SOON · IN DEVELOPMENT',
  playable: 'PLAYABLE PREVIEW',
  released: 'RELEASED',
};

function lockLaunch(label) {
  play.removeAttribute('href');
  play.setAttribute('aria-disabled', 'true');
  play.setAttribute('tabindex', '-1');
  byId('play-label').textContent = label;
}

function showFallback(cartridge, note) {
  art.hidden = true;
  art.removeAttribute('src');
  fallback.hidden = false;
  byId('fallback-title').textContent = cartridge?.title ?? 'Games2 Arcade';
  byId('fallback-note').textContent = note;
}

function showArtwork(cartridge, token) {
  showFallback(cartridge, 'Original cabinet art unavailable. Cartridge details remain available.');
  byId('art-caption').textContent = launchPath(cartridge) ? 'ORIGINAL CABINET ART · NOT A GAMEPLAY CAPTURE' : 'CONCEPT ART · NOT A PLAYABLE GAME';
  if (!cartridge.artwork) return;
  // Load a detached image so a slow response for an earlier selection cannot
  // replace the current cartridge's art or its error state.
  const candidate = new Image();
  candidate.onload = () => {
    if (token !== selectionToken) return;
    art.src = candidate.src;
    art.alt = `Original cabinet illustration for ${cartridge.title}${cartridge.subtitle ? `: ${cartridge.subtitle}` : ''}.`;
    art.hidden = false;
    fallback.hidden = true;
  };
  candidate.onerror = () => {
    if (token === selectionToken) showFallback(cartridge, 'Artwork unavailable. Cartridge information and controls remain available.');
  };
  candidate.src = new URL(cartridge.artwork, document.baseURI).href;
}

function renderFeatures(cartridge) {
  const features = byId('game-features');
  features.replaceChildren();
  const campaign = campaignFor(cartridge);
  const labels = campaign
    ? [campaign[3]]
    : launchPath(cartridge)
      ? ['Independent browser game', 'Open a separate game page']
      : ['An idea for a future game', 'No game build available yet'];
  for (const label of labels) {
    const item = document.createElement('li');
    const mark = document.createElement('span');
    mark.textContent = '+';
    mark.setAttribute('aria-hidden', 'true');
    item.append(mark, document.createTextNode(label));
    features.append(item);
  }
}

function settleSelection(cartridge, token) {
  if (token !== selectionToken) return;
  insertionTimer = null;
  const destination = launchPath(cartridge);
  cabinet.dataset.state = destination ? 'ready' : 'concept';
  if (destination) {
    play.href = destination;
    renderCampaign();
    play.removeAttribute('aria-disabled');
    play.removeAttribute('tabindex');
    byId('play-label').textContent = 'PLAY CARTRIDGE';
    byId('slot-caption').textContent = 'CARTRIDGE SEATED / READY';
    live.textContent = `${cartridge.title} is ready. Choose a campaign or press Play cartridge.`;
  } else {
    lockLaunch('NOT PLAYABLE YET');
    byId('slot-caption').textContent = 'CONCEPT LOADED / NO GAME BUILD';
    live.textContent = `${cartridge.title}: ${statusNames[cartridge.status].toLowerCase()}. This cartridge has no playable game yet.`;
  }
}

function choose(cartridge, index, { animate = true } = {}) {
  window.clearTimeout(insertionTimer);
  const token = ++selectionToken;
  selection = cartridge;
  lockLaunch('INSERTING…');
  cabinet.dataset.state = 'inserting';
  cabinet.dataset.cartridge = cartridge.slug;
  for (const button of rack.querySelectorAll('button[data-slug]')) button.setAttribute('aria-pressed', String(button.dataset.slug === cartridge.slug));
  byId('selected-title').textContent = cartridge.title;
  byId('selected-subtitle').textContent = cartridge.subtitle || 'AN ORIGINAL GAMES2 CARTRIDGE';
  byId('selected-genre').textContent = cartridge.genre;
  byId('selected-status').textContent = `${statusNames[cartridge.status]}${cartridge.releaseLabel ? ` — ${cartridge.releaseLabel}` : ''}`;
  byId('selected-description').textContent = cartridge.description;
  byId('selected-index').textContent = String(index + 1).padStart(2, '0');
  byId('preview-number').textContent = `${String(index + 1).padStart(2, '0')} / ${String(cartridges.length).padStart(2, '0')}`;
  byId('inserted-title').textContent = cartridge.title;
  byId('slot-caption').textContent = 'INSERTING CARTRIDGE…';
  live.textContent = `Inserting ${cartridge.title}…`;
  renderFeatures(cartridge);
  renderCampaign();
  showArtwork(cartridge, token);
  if (animate && !reducedMotion.matches) insertionTimer = window.setTimeout(() => settleSelection(cartridge, token), 360);
  else settleSelection(cartridge, token);
}

function makeCartridge(cartridge, index) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'cartridge';
  button.dataset.slug = cartridge.slug;
  button.dataset.status = cartridge.status;
  button.setAttribute('aria-pressed', 'false');
  button.setAttribute('aria-label', `${cartridge.title}${cartridge.subtitle ? `, ${cartridge.subtitle}` : ''}. ${statusNames[cartridge.status].toLowerCase()}. Select cartridge.`);
  const top = document.createElement('span');
  top.className = 'cartridge-top';
  top.setAttribute('aria-hidden', 'true');
  top.textContent = `GAMES2 / ${String(index + 1).padStart(2, '0')}`;
  const campaign = campaignFor(cartridge);
  if (campaign) {
    top.classList.add('campaign-badge');
    const count = document.createElement('span');
    count.dataset.progress = cartridge.slug;
    count.textContent = cleared(cartridge.slug) + '/10';
    top.replaceChildren(campaign[1], count);
  }
  const label = document.createElement('span');
  label.className = 'cartridge-label';
  const labelArt = document.createElement('span');
  labelArt.className = 'cartridge-art';
  labelArt.textContent = 'G2';
  labelArt.setAttribute('aria-hidden', 'true');
  if (cartridge.artwork) {
    const image = document.createElement('img');
    image.alt = '';
    image.loading = 'eager';
    image.src = new URL(cartridge.slug === 'strikepixel' ? './cabinet/assets/strikepixel-label.svg' : cartridge.artwork, document.baseURI).href;
    image.addEventListener('error', () => image.remove(), { once: true });
    labelArt.append(image);
  }
  const labelCopy = document.createElement('span');
  labelCopy.className = 'cartridge-copy';
  const genre = document.createElement('span');
  genre.className = 'cartridge-genre';
  genre.textContent = cartridge.genre;
  const title = document.createElement('strong');
  title.textContent = cartridge.title;
  const subtitle = document.createElement('span');
  subtitle.className = 'cartridge-subtitle';
  subtitle.textContent = cartridge.subtitle || 'GAMES2 ORIGINAL';
  labelCopy.append(genre, title, subtitle);
  label.append(labelArt, labelCopy);
  const bottom = document.createElement('span');
  bottom.className = 'cartridge-bottom';
  const status = document.createElement('span');
  status.className = 'cartridge-availability';
  status.textContent = statusNames[cartridge.status];
  const selected = document.createElement('span');
  selected.className = 'cartridge-indicator';
  selected.setAttribute('aria-hidden', 'true');
  selected.textContent = '↗';
  bottom.append(status, selected);
  button.append(top, label, bottom);
  button.addEventListener('click', () => choose(cartridge, index));
  return button;
}

async function loadCatalogue(recoverFocus = false) {
  const request = ++loadToken;
  ++selectionToken;
  window.clearTimeout(insertionTimer);
  selection = null;
  renderCampaign();
  byId('campaign-count').textContent = 'Campaigns';
  cabinet.dataset.state = 'loading';
  error.hidden = true;
  rack.replaceChildren();
  lockLaunch('PLEASE WAIT');
  live.textContent = 'Reading the cartridge catalogue…';
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 10000);
  try {
    const response = await fetch(new URL('./cartridges.json', document.baseURI), { cache: 'no-cache', signal: controller.signal });
    if (!response.ok) throw new Error(`Catalogue request returned HTTP ${response.status}.`);
    const registry = parseRegistry(await response.text());
    if (request !== loadToken) return;
    cartridges = [...registry.cartridges].sort((a, b) => a.order - b.order || a.title.localeCompare(b.title));
    if (cartridges.length === 0) throw new Error('The catalogue contains no cartridges.');
    cartridges.forEach((cartridge, index) => rack.append(makeCartridge(cartridge, index)));
    const count = cartridges.filter(campaignFor).length;
    byId('campaign-count').textContent = count + ' campaigns · ' + (count * 10) + ' stages';
    const playable = cartridges.filter((cartridge) => launchPath(cartridge)).length;
    const concepts = cartridges.filter((cartridge) => cartridge.status === 'concept').length;
    const developing = cartridges.length - playable - concepts;
    byId('rack-summary').textContent = [`${String(playable).padStart(2, '0')} PLAYABLE`, `${String(concepts).padStart(2, '0')} CONCEPT${concepts === 1 ? '' : 'S'}`, ...(developing ? [`${String(developing).padStart(2, '0')} IN DEVELOPMENT`] : [])].join(' / ');
    const first = Math.max(0, cartridges.findIndex((cartridge) => launchPath(cartridge)));
    choose(cartridges[first], first, { animate: false });
    if (recoverFocus) rack.querySelector(`[data-slug="${cartridges[first].slug}"]`)?.focus();
  } catch (cause) {
    if (request !== loadToken) return;
    ++selectionToken;
    cartridges = [];
    selection = null;
    cabinet.dataset.state = 'error';
    lockLaunch('CATALOGUE UNAVAILABLE');
    showFallback(null, 'Reload the catalogue to try again.');
    byId('selected-status').textContent = 'CATALOGUE UNAVAILABLE';
    byId('selected-title').textContent = 'Please try again.';
    byId('selected-subtitle').textContent = 'THE ARCADE WILL BE RIGHT HERE.';
    byId('selected-description').textContent = 'No cartridge has been loaded. Reload the catalogue to recover.';
    byId('selected-genre').textContent = 'CONNECTION / CATALOGUE CHECK';
    byId('game-features').replaceChildren();
    byId('inserted-title').textContent = 'NO CARTRIDGE';
    byId('slot-caption').textContent = 'RELOAD CATALOGUE TO CONTINUE';
    byId('registry-error-detail').textContent = cause?.name === 'AbortError' ? 'The catalogue took too long to respond. Check the connection, then reload it.' : 'The catalogue is missing, could not be read, or did not pass validation. Reload it to try again.';
    byId('rack-summary').textContent = 'CATALOGUE UNAVAILABLE';
    error.hidden = false;
    live.textContent = 'No cartridge loaded. Play is unavailable. Use Reload catalogue to try again.';
    if (recoverFocus) byId('retry-registry').focus();
  } finally {
    window.clearTimeout(timeout);
  }
}

// Upgrade an existing cartridge before navigation, including pre-campaign
// installations whose already-cached page has no controllerchange listener.
async function updateInstalled(destination) {
  const scope = new URL(destination, document.baseURI);
  const registration = await navigator.serviceWorker.getRegistration(scope.href);
  if (registration?.scope !== scope.href ||
      registration.active?.scriptURL !== new URL('service-worker.js', scope).href) return;
  if (!registration.installing) await registration.update();
  const worker = registration.installing || registration.waiting || registration.active;
  if (!worker || ['activated', 'redundant'].includes(worker.state)) return;
  await new Promise(resolve => {
    function changed() {
      if (worker.state === 'activated' || worker.state === 'redundant') {
        worker.removeEventListener('statechange', changed);
        resolve();
      }
    }
    worker.addEventListener('statechange', changed);
    changed();
  });
}

let launchToken = 0;
async function launch(event) {
  const destination = selection && launchPath(selection);
  if (cabinet.dataset.state !== 'ready' || !destination) {
    event.preventDefault();
    return;
  }
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey ||
      !navigator.onLine || !('serviceWorker' in navigator)) return;
  event.preventDefault();
  const target = event.currentTarget.href;
  const token = ++launchToken, selected = selectionToken;
  live.textContent = 'Checking for updates…';
  let timeout;
  try {
    await Promise.race([updateInstalled(destination),
      new Promise(resolve => { timeout = window.setTimeout(resolve, 6000); })]);
  } catch { /* A failed check must not block an installed game. */ }
  finally { window.clearTimeout(timeout); }
  if (token === launchToken && selected === selectionToken && cabinet.dataset.state === 'ready') {
    live.textContent = 'Opening ' + selection.title + '…';
    location.assign(target);
  }
}
window.addEventListener('pagehide', () => { launchToken++; });
play.addEventListener('click', launch);
campaignLink.addEventListener('click', launch);
byId('retry-registry').addEventListener('click', () => loadCatalogue(true));
reducedMotion.addEventListener('change', () => {
  if (reducedMotion.matches && selection && insertionTimer !== null) {
    window.clearTimeout(insertionTimer);
    settleSelection(selection, selectionToken);
  }
});
loadCatalogue();
