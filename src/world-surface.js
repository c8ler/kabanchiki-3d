export const BOSS_HITS = [5, 8, 12, 16, 20];
export const riverCenterAt = x => -14 + Math.sin(x * .105) * 2.3;
export const onRiverBridge = (x, z) => Math.abs(x) < 2.8 && Math.abs(z - riverCenterAt(x)) < 5.3;
export function riverDepthAt(x, z) {
  if (Math.abs(x)>46||onRiverBridge(x, z)) return 0;
  const distance = Math.abs(z - riverCenterAt(x));
  if (distance >= 4.2) return 0;
  const depth = 1.35 * (1 - distance / 4.2) ** 2;
  return Math.abs(x - 28) < 3 ? Math.min(.2, depth) : depth;
}
const smooth = n => { n = Math.max(0, Math.min(1, n)); return n * n * (3 - 2 * n); };
// Each bend tapers to zero at both ends, keeping spawn points and crossings aligned.
const ROUTE_SECTIONS = [
  [],
  [[-30, -9, 8, 2.4], [8, 24, 7, 2.7]],
  [[-30, -5, 9.5, 3.2], [-5, 15, 5, 1.2], [15, 34, -6.5, 2.1]],
  [[-30, -9, -8, 2.1], [-9, 12, 8.5, 3], [12, 32, -6, 1.5]],
  [[-30, -22, 2.8, .65], [-4, 14, -6.5, 2.1], [14, 33, 8.5, 2.8]],
  [[-30, -10, -10.5, 4.2], [-10, 12, 10.5, 4.5], [12, 33, -9, 3.5]],
  [[-15, 7, 9, 2.4], [7, 32, -10, 3.2]]
];

function routeSection(level, z) {
  return ROUTE_SECTIONS[level]?.find(([start, end]) => z > start && z < end);
}

function bendProgress(z, start, end) {
  return Math.sin(Math.PI * (z - start) / (end - start)) ** 2;
}

export function roadCenterAt(level, z) {
  const section = routeSection(level, z);
  return section ? section[2] * bendProgress(z, section[0], section[1]) : 0;
}

export function roadHalfWidthAt(z) {
  return 2.2 + Math.sin(z * .18) * .21 + Math.sin(z * .51) * .09;
}

export class WorldSurface {
  constructor(level, zones = [], basins = []) { this.level = level; this.zones = zones; this.basins = basins; }
  height(x, z) {
    if ((z < -30 && Math.abs(x) < 7) || Math.abs(x) > 46 || Math.abs(z) > 46) return 0;

    const section = routeSection(this.level, z);
    const progress = section ? bendProgress(z, section[0], section[1]) : 0;
    const distance = Math.abs(x - (section ? section[2] * progress : 0));
    const roadWeight = smooth((distance - 3.5) / 2);
    let foundationWeight = 1;
    if (this.level === 2) {
      foundationWeight = smooth((lakeRadiusAt(x, z) - 17) / 2);
      if (x <= -20) foundationWeight = Math.min(foundationWeight, smooth((Math.abs(z - lakeInletCenterAt(x)) - 6.4) / 2));
    }
    if (this.level === 4) foundationWeight = smooth((Math.abs(z - riverCenterAt(x)) - 6.4) / 2);
    for (const q of this.zones) {
      foundationWeight = Math.min(foundationWeight, smooth((Math.hypot(x - q.x, z - q.z) - q.r) / 4));
      if (foundationWeight === 0) return 0;
    }

    let height = .2 + .16 * Math.sin(x * .16 + this.level) * Math.cos(z * .13) + .1 * Math.sin((x + z) * .1);
    for (const b of this.basins) {
      const d = Math.hypot(x - b.x, z - b.z) / b.r;
      if (d < 1) height -= .52 * (1 - d * d) ** 2;
    }
    const relief = section ? section[3] * progress * (1 - smooth((distance - 3.5) / 12)) : 0;
    return (height * roadWeight + relief) * foundationWeight;
  }
}
// One shoreline definition for geometry, depth, vegetation and spawning.
export const LAKE_CENTER={x:-18,z:-17};
const shoreScale=a=>1+.08*Math.sin(a*3)+.045*Math.cos(a*5);
export function lakePointAt(angle,radius=13.6){const k=radius/13.6*shoreScale(angle);return {x:-18+Math.cos(angle)*12.2*k,z:-17+Math.sin(angle)*20.2*k}}
export function lakeRadiusAt(x,z){const dx=(x+18)/12.2,dz=(z+17)/20.2;return Math.hypot(dx,dz)/shoreScale(Math.atan2(dz,dx))*13.6}
export function lakeDepth(x,z){const k=Math.max(0,1-lakeRadiusAt(x,z)/13.6);return 2.4*k*k}

// The lake tributary uses the same width, bends and cross section as the river.
export const lakeInletCenterAt=x=>{const t=Math.max(0,Math.min(1,(x+46)/24));return -22+Math.sin((x+46)*.105)*2.3+t*3.5};
export const lakeInletHalfWidthAt=x=>4.2;
export function lakeInletDepthAt(x,z){if(x<-46||x>-22)return 0;const k=Math.max(0,1-Math.abs(z-lakeInletCenterAt(x))/4.2);return 1.35*k*k}
export const BRIDGE_DECK_HEIGHT=.28;
export const BRIDGE_RAIL_TOP=1.06;
export function bridgeRailBlocked(x,z,radius=.31){return Math.abs(z+14)<5.3+radius&&[-2.55,2.55].some(rail=>Math.abs(x-rail)<radius+.10)}
export const weatherDeadline=(season,level,seconds)=>seconds<300||level>=6?null:season==='winter'?'freeze':'carry';
export const rainFillLimit=stage=>[0,.45,.95,1.55,2.1][stage]||0;
export const rainFillRate=stage=>[0,1/65,1/25,1/14,1/9][stage]||0;
