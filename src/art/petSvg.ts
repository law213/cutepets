import { SPECIES } from '../game/data';
import type { Mood, SpeciesId, Stage } from '../game/types';

const STAGE_SCALE: Record<Stage, number> = {
  baby: 0.72,
  child: 0.88,
  adult: 1,
};

function eyes(mood: Mood, cx = 0): string {
  if (mood === 'sleeping') {
    return `
      <path d="M${-18 + cx} -8 Q${-12 + cx} -4 ${-6 + cx} -8" fill="none" stroke="#3d2c29" stroke-width="2.5" stroke-linecap="round"/>
      <path d="M${6 + cx} -8 Q${12 + cx} -4 ${18 + cx} -8" fill="none" stroke="#3d2c29" stroke-width="2.5" stroke-linecap="round"/>
      <text x="28" y="-28" font-size="14" opacity="0.7">z</text>
      <text x="36" y="-40" font-size="10" opacity="0.5">z</text>`;
  }
  if (mood === 'sick') {
    return `
      <ellipse cx="${-12 + cx}" cy="-6" rx="7" ry="8" fill="#3d2c29"/>
      <ellipse cx="${12 + cx}" cy="-6" rx="7" ry="8" fill="#3d2c29"/>
      <circle cx="${-10 + cx}" cy="-8" r="2.2" fill="#fff"/>
      <circle cx="${14 + cx}" cy="-8" r="2.2" fill="#fff"/>
      <path d="M-8 14 Q0 8 8 14" fill="none" stroke="#3d2c29" stroke-width="2" stroke-linecap="round"/>
      <circle cx="22" cy="-22" r="8" fill="#7dd3a8" opacity="0.7"/>`;
  }
  if (mood === 'sad') {
    return `
      <ellipse cx="${-12 + cx}" cy="-4" rx="7" ry="9" fill="#3d2c29"/>
      <ellipse cx="${12 + cx}" cy="-4" rx="7" ry="9" fill="#3d2c29"/>
      <circle cx="${-10 + cx}" cy="-6" r="2.4" fill="#fff"/>
      <circle cx="${14 + cx}" cy="-6" r="2.4" fill="#fff"/>
      <path d="M-8 16 Q0 10 8 16" fill="none" stroke="#3d2c29" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M-20 -2 Q-22 6 -18 10" fill="none" stroke="#7ec8e3" stroke-width="2" opacity="0.8"/>`;
  }
  const smile =
    mood === 'ecstatic'
      ? `<path d="M-10 10 Q0 22 10 10" fill="none" stroke="#3d2c29" stroke-width="2.5" stroke-linecap="round"/>
         <circle cx="-22" cy="4" r="5" fill="var(--blush)" opacity="0.85"/>
         <circle cx="22" cy="4" r="5" fill="var(--blush)" opacity="0.85"/>`
      : mood === 'happy'
        ? `<path d="M-9 10 Q0 18 9 10" fill="none" stroke="#3d2c29" stroke-width="2.4" stroke-linecap="round"/>
           <circle cx="-20" cy="4" r="4" fill="var(--blush)" opacity="0.75"/>
           <circle cx="20" cy="4" r="4" fill="var(--blush)" opacity="0.75"/>`
        : `<path d="M-8 12 Q0 16 8 12" fill="none" stroke="#3d2c29" stroke-width="2.2" stroke-linecap="round"/>`;

  return `
    <ellipse cx="${-12 + cx}" cy="-8" rx="8" ry="10" fill="#3d2c29"/>
    <ellipse cx="${12 + cx}" cy="-8" rx="8" ry="10" fill="#3d2c29"/>
    <circle cx="${-9 + cx}" cy="-11" r="3" fill="#fff"/>
    <circle cx="${15 + cx}" cy="-11" r="3" fill="#fff"/>
    <circle cx="${-10.5 + cx}" cy="-7" r="1.4" fill="#fff" opacity="0.7"/>
    <circle cx="${13.5 + cx}" cy="-7" r="1.4" fill="#fff" opacity="0.7"/>
    ${smile}`;
}

function bunbun(mood: Mood, stage: Stage): string {
  const c = SPECIES.bunbun!.colors;
  return `
    <g class="pet-figure stage-${stage}">
      <ellipse cx="-28" cy="-48" rx="14" ry="22" fill="${c.primary}" transform="rotate(-18 -28 -48)"/>
      <ellipse cx="28" cy="-48" rx="14" ry="22" fill="${c.primary}" transform="rotate(18 28 -48)"/>
      <ellipse cx="-28" cy="-48" rx="7" ry="14" fill="${c.secondary}" transform="rotate(-18 -28 -48)"/>
      <ellipse cx="28" cy="-48" rx="7" ry="14" fill="${c.secondary}" transform="rotate(18 28 -48)"/>
      <ellipse cx="0" cy="28" rx="36" ry="32" fill="${c.primary}"/>
      <ellipse cx="0" cy="32" rx="18" ry="16" fill="${c.secondary}"/>
      <circle cx="0" cy="-8" r="34" fill="${c.primary}"/>
      <ellipse cx="-22" cy="48" rx="12" ry="8" fill="${c.accent}"/>
      <ellipse cx="22" cy="48" rx="12" ry="8" fill="${c.accent}"/>
      <ellipse cx="0" cy="2" rx="6" ry="5" fill="${c.blush}"/>
      ${eyes(mood)}
    </g>`;
}

function puppup(mood: Mood, stage: Stage): string {
  const c = SPECIES.puppup!.colors;
  return `
    <g class="pet-figure stage-${stage}">
      <ellipse cx="-34" cy="-30" rx="12" ry="18" fill="${c.primary}" transform="rotate(-35 -34 -30)"/>
      <ellipse cx="34" cy="-30" rx="12" ry="18" fill="${c.primary}" transform="rotate(35 34 -30)"/>
      <ellipse cx="0" cy="30" rx="38" ry="30" fill="${c.primary}"/>
      <ellipse cx="0" cy="34" rx="16" ry="14" fill="${c.secondary}"/>
      <circle cx="0" cy="-6" r="34" fill="${c.primary}"/>
      <ellipse cx="0" cy="6" rx="14" ry="10" fill="${c.secondary}"/>
      <ellipse cx="0" cy="8" rx="8" ry="6" fill="${c.accent}" opacity="0.55"/>
      <circle cx="-6" cy="4" r="2.2" fill="#3d2c29"/>
      <circle cx="6" cy="4" r="2.2" fill="#3d2c29"/>
      <ellipse cx="-24" cy="48" rx="12" ry="8" fill="${c.accent}"/>
      <ellipse cx="24" cy="48" rx="12" ry="8" fill="${c.accent}"/>
      <path d="M30 20 Q48 10 42 36 Q36 28 30 20" fill="${c.accent}"/>
      ${eyes(mood)}
    </g>`;
}

function kitkit(mood: Mood, stage: Stage): string {
  const c = SPECIES.kitkit!.colors;
  return `
    <g class="pet-figure stage-${stage}">
      <path d="M-32 -20 L-38 -58 L-12 -36 Z" fill="${c.primary}"/>
      <path d="M32 -20 L38 -58 L12 -36 Z" fill="${c.primary}"/>
      <path d="M-30 -26 L-34 -48 L-16 -34 Z" fill="${c.blush}" opacity="0.7"/>
      <path d="M30 -26 L34 -48 L16 -34 Z" fill="${c.blush}" opacity="0.7"/>
      <ellipse cx="0" cy="30" rx="34" ry="28" fill="${c.primary}"/>
      <circle cx="0" cy="-4" r="33" fill="${c.primary}"/>
      <ellipse cx="0" cy="8" rx="10" ry="7" fill="${c.secondary}"/>
      <path d="M0 8 L-8 14 M0 8 L8 14 M0 8 L0 16" stroke="${c.accent}" stroke-width="1.5" fill="none"/>
      <path d="M-40 0 Q-55 4 -62 0" stroke="${c.accent}" stroke-width="1.5" fill="none" opacity="0.6"/>
      <path d="M40 0 Q55 4 62 0" stroke="${c.accent}" stroke-width="1.5" fill="none" opacity="0.6"/>
      <path d="M28 24 Q50 8 46 40 Q36 32 28 24" fill="${c.accent}"/>
      <ellipse cx="-20" cy="48" rx="11" ry="7" fill="${c.accent}"/>
      <ellipse cx="20" cy="48" rx="11" ry="7" fill="${c.accent}"/>
      ${eyes(mood)}
    </g>`;
}

function chirpy(mood: Mood, stage: Stage): string {
  const c = SPECIES.chirpy!.colors;
  return `
    <g class="pet-figure stage-${stage}">
      <ellipse cx="0" cy="20" rx="32" ry="28" fill="${c.primary}"/>
      <circle cx="0" cy="-10" r="26" fill="${c.primary}"/>
      <path d="M-8 0 L8 0 L0 14 Z" fill="${c.secondary}"/>
      <path d="M-30 8 Q-55 -10 -48 20 Q-38 14 -30 8" fill="${c.accent}"/>
      <path d="M30 8 Q55 -10 48 20 Q38 14 30 8" fill="${c.accent}"/>
      <ellipse cx="-14" cy="42" rx="8" ry="6" fill="${c.secondary}"/>
      <ellipse cx="14" cy="42" rx="8" ry="6" fill="${c.secondary}"/>
      <path d="M18 -30 Q28 -48 8 -40" fill="${c.accent}"/>
      ${eyes(mood)}
    </g>`;
}

function drago(mood: Mood, stage: Stage): string {
  const c = SPECIES.drago!.colors;
  return `
    <g class="pet-figure stage-${stage}">
      <path d="M-8 -40 L0 -62 L8 -40 Z" fill="${c.accent}"/>
      <path d="M-22 -28 L-28 -52 L-8 -34 Z" fill="${c.accent}"/>
      <path d="M22 -28 L28 -52 L8 -34 Z" fill="${c.accent}"/>
      <ellipse cx="0" cy="28" rx="36" ry="30" fill="${c.primary}"/>
      <circle cx="0" cy="-4" r="32" fill="${c.primary}"/>
      <ellipse cx="0" cy="10" rx="14" ry="10" fill="${c.secondary}"/>
      <path d="M32 16 Q58 0 50 36 Q40 28 32 16" fill="${c.accent}"/>
      <circle cx="-18" cy="8" r="4" fill="${c.secondary}" opacity="0.8"/>
      <circle cx="18" cy="8" r="4" fill="${c.secondary}" opacity="0.8"/>
      <ellipse cx="-22" cy="48" rx="12" ry="8" fill="${c.accent}"/>
      <ellipse cx="22" cy="48" rx="12" ry="8" fill="${c.accent}"/>
      <path d="M-4 14 Q0 20 4 14" fill="#e76f51" opacity="0.7"/>
      ${eyes(mood)}
    </g>`;
}

function fluffo(mood: Mood, stage: Stage): string {
  const c = SPECIES.fluffo!.colors;
  return `
    <g class="pet-figure stage-${stage}">
      <path d="M-30 -18 L-42 -58 L-8 -34 Z" fill="${c.primary}"/>
      <path d="M30 -18 L42 -58 L8 -34 Z" fill="${c.primary}"/>
      <path d="M-28 -24 L-36 -48 L-14 -32 Z" fill="${c.secondary}"/>
      <path d="M28 -24 L36 -48 L14 -32 Z" fill="${c.secondary}"/>
      <ellipse cx="0" cy="28" rx="34" ry="28" fill="${c.primary}"/>
      <circle cx="0" cy="-4" r="32" fill="${c.primary}"/>
      <ellipse cx="0" cy="8" rx="12" ry="10" fill="${c.secondary}"/>
      <ellipse cx="0" cy="6" rx="5" ry="4" fill="#3d2c29"/>
      <path d="M34 18 Q56 -4 52 34 Q42 26 34 18" fill="${c.primary}"/>
      <path d="M38 14 Q50 0 48 22" fill="${c.secondary}"/>
      <ellipse cx="-20" cy="48" rx="11" ry="7" fill="${c.accent}"/>
      <ellipse cx="20" cy="48" rx="11" ry="7" fill="${c.accent}"/>
      ${eyes(mood)}
    </g>`;
}

const RENDERERS: Record<SpeciesId, (mood: Mood, stage: Stage) => string> = {
  bunbun,
  puppup,
  kitkit,
  chirpy,
  drago,
  fluffo,
};

export function renderPetSvg(
  species: SpeciesId,
  stage: Stage,
  mood: Mood,
  size = 220,
): string {
  const scale = STAGE_SCALE[stage];
  const colors = SPECIES[species]!.colors;
  const body = RENDERERS[species](mood, stage);
  return `
    <svg class="pet-svg" viewBox="-80 -80 160 160" width="${size}" height="${size}" style="--blush:${colors.blush}" aria-hidden="true">
      <defs>
        <filter id="softShadow" x="-30%" y="-30%" width="160%" height="160%">
          <feDropShadow dx="0" dy="6" stdDeviation="4" flood-opacity="0.18"/>
        </filter>
      </defs>
      <g filter="url(#softShadow)" transform="scale(${scale})">
        ${body}
      </g>
    </svg>`;
}

export function renderEggSvg(
  colors: [string, string, string],
  wobble = false,
  size = 120,
): string {
  return `
    <svg class="egg-svg ${wobble ? 'wobble' : ''}" viewBox="0 0 100 120" width="${size}" height="${size * 1.2}" aria-hidden="true">
      <defs>
        <linearGradient id="eggGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${colors[0]}"/>
          <stop offset="55%" stop-color="${colors[1]}"/>
          <stop offset="100%" stop-color="${colors[2]}"/>
        </linearGradient>
      </defs>
      <ellipse cx="50" cy="68" rx="32" ry="40" fill="url(#eggGrad)" stroke="rgba(0,0,0,0.08)" stroke-width="2"/>
      <ellipse cx="38" cy="48" rx="8" ry="12" fill="#fff" opacity="0.35"/>
      <circle cx="62" cy="72" r="5" fill="${colors[2]}" opacity="0.45"/>
      <circle cx="40" cy="80" r="4" fill="${colors[0]}" opacity="0.55"/>
      <circle cx="55" cy="55" r="3.5" fill="${colors[2]}" opacity="0.4"/>
    </svg>`;
}
