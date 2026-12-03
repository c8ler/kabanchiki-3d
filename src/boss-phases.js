const hitsPerPhase = [1, 2, 3, 3, 3];

export function bossPhase(hits, difficulty) {
 return Math.min(3, Math.floor(hits / hitsPerPhase[difficulty]));
}

export const bossPhaseRules = [
 {speed: 1.55, fireDelay: Infinity, spread: []},
 {speed: 1.85, fireDelay: 4.5, spread: [0]},
 {speed: 3.25, fireDelay: 2.8, spread: [-.19, .19]},
 {speed: 6.7, fireDelay: 1.65, spread: [-.38, 0, .38]}
];

export function bonusWeatherStage(elapsed) {
 return Math.max(0, 4 - Math.floor(elapsed / 105));
}

export const METEOR_IMPACT = 480;
export const METEOR_AFTERMATH = 5;
