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

function bunnyEyes(mood: Mood): string {
  if (mood === 'sleeping') {
    return `
      <path d="M-22 -10 Q-14 -5 -6 -10" fill="none" stroke="#4a342c" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M6 -10 Q14 -5 22 -10" fill="none" stroke="#4a342c" stroke-width="2.4" stroke-linecap="round"/>
      <text x="30" y="-34" font-size="13" fill="#4a342c" opacity="0.65">z</text>
      <text x="38" y="-46" font-size="9" fill="#4a342c" opacity="0.45">z</text>`;
  }
  if (mood === 'sick') {
    return `
      <ellipse cx="-14" cy="-8" rx="7" ry="8.5" fill="#4a342c"/>
      <ellipse cx="14" cy="-8" rx="7" ry="8.5" fill="#4a342c"/>
      <circle cx="-12" cy="-10" r="2" fill="#fff"/>
      <circle cx="16" cy="-10" r="2" fill="#fff"/>
      <path d="M-7 12 Q0 7 7 12" fill="none" stroke="#4a342c" stroke-width="2" stroke-linecap="round"/>
      <circle cx="24" cy="-24" r="7" fill="#9ad4b4" opacity="0.75"/>`;
  }
  if (mood === 'sad') {
    return `
      <ellipse cx="-14" cy="-6" rx="7" ry="9" fill="#4a342c"/>
      <ellipse cx="14" cy="-6" rx="7" ry="9" fill="#4a342c"/>
      <circle cx="-12" cy="-8" r="2.2" fill="#fff"/>
      <circle cx="16" cy="-8" r="2.2" fill="#fff"/>
      <path d="M-8 14 Q0 9 8 14" fill="none" stroke="#4a342c" stroke-width="2.1" stroke-linecap="round"/>
      <path d="M-24 -2 Q-26 6 -22 11" fill="none" stroke="#7ec8e3" stroke-width="2" opacity="0.85"/>`;
  }
  const mouth =
    mood === 'ecstatic'
      ? `<path d="M-3 10 Q0 16 3 10" fill="none" stroke="#4a342c" stroke-width="1.8" stroke-linecap="round"/>
         <ellipse cx="-20" cy="2" rx="6" ry="4.5" fill="var(--blush)" opacity="0.7"/>
         <ellipse cx="20" cy="2" rx="6" ry="4.5" fill="var(--blush)" opacity="0.7"/>`
      : mood === 'happy'
        ? `<path d="M-2 10 Q0 14 2 10" fill="none" stroke="#4a342c" stroke-width="1.7" stroke-linecap="round"/>
           <ellipse cx="-19" cy="2" rx="5" ry="3.8" fill="var(--blush)" opacity="0.6"/>
           <ellipse cx="19" cy="2" rx="5" ry="3.8" fill="var(--blush)" opacity="0.6"/>`
        : `<path d="M-2 11 Q0 13 2 11" fill="none" stroke="#4a342c" stroke-width="1.6" stroke-linecap="round"/>`;

  return `
    <ellipse cx="-15" cy="-10" rx="7.5" ry="9.5" fill="#3b2a24"/>
    <ellipse cx="15" cy="-10" rx="7.5" ry="9.5" fill="#3b2a24"/>
    <ellipse cx="-15" cy="-10" rx="5.2" ry="6.5" fill="#5c4034"/>
    <ellipse cx="15" cy="-10" rx="5.2" ry="6.5" fill="#5c4034"/>
    <ellipse cx="-12.8" cy="-12.8" rx="2.8" ry="3.2" fill="#fff"/>
    <ellipse cx="17.2" cy="-12.8" rx="2.8" ry="3.2" fill="#fff"/>
    <circle cx="-14.2" cy="-8.2" r="1.15" fill="#fff" opacity="0.7"/>
    <circle cx="15.8" cy="-8.2" r="1.15" fill="#fff" opacity="0.7"/>
    ${mouth}`;
}

function bunbun(mood: Mood, stage: Stage): string {
  const c = SPECIES.bunbun!.colors;
  const furMid = '#d4bda8';
  const furDark = '#b8977a';
  const earPink = '#e8a0b0';
  const nosePink = '#d9788c';
  const uid = `b${Math.random().toString(36).slice(2, 8)}`;
  return `
    <g class="pet-figure stage-${stage}">
      <defs>
        <linearGradient id="${uid}-fur" x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stop-color="#f3e6d8"/>
          <stop offset="40%" stop-color="${c.primary}"/>
          <stop offset="100%" stop-color="${furDark}"/>
        </linearGradient>
        <linearGradient id="${uid}-ear" x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0%" stop-color="#f7efe6"/>
          <stop offset="55%" stop-color="${furMid}"/>
          <stop offset="100%" stop-color="${furDark}"/>
        </linearGradient>
        <radialGradient id="${uid}-head" cx="45%" cy="35%" r="65%">
          <stop offset="0%" stop-color="#faf3eb"/>
          <stop offset="55%" stop-color="${c.primary}"/>
          <stop offset="100%" stop-color="${furMid}"/>
        </radialGradient>
        <radialGradient id="${uid}-belly" cx="50%" cy="40%" r="55%">
          <stop offset="0%" stop-color="#ffffff"/>
          <stop offset="100%" stop-color="${c.secondary}"/>
        </radialGradient>
      </defs>

      <!-- cotton tail (fluffy layered) -->
      <ellipse cx="40" cy="28" rx="13" ry="12" fill="#f5f0ea"/>
      <ellipse cx="42" cy="26" rx="8" ry="7" fill="#fff"/>
      <ellipse cx="37" cy="30" rx="5" ry="4" fill="#ebe4dc" opacity="0.8"/>

      <!-- haunches / hind legs -->
      <ellipse cx="-28" cy="38" rx="18" ry="22" fill="${furMid}"/>
      <ellipse cx="26" cy="38" rx="18" ry="22" fill="${furMid}"/>
      <ellipse cx="-30" cy="52" rx="18" ry="10" fill="${furDark}"/>
      <ellipse cx="28" cy="52" rx="18" ry="10" fill="${furDark}"/>
      <ellipse cx="-30" cy="51" rx="11" ry="5" fill="#f0e6dc" opacity="0.75"/>
      <ellipse cx="28" cy="51" rx="11" ry="5" fill="#f0e6dc" opacity="0.75"/>

      <!-- torso (longer, rabbit-like) -->
      <ellipse cx="-2" cy="26" rx="30" ry="26" fill="url(#${uid}-fur)"/>
      <ellipse cx="-2" cy="30" rx="18" ry="17" fill="url(#${uid}-belly)"/>

      <!-- front paws tucked -->
      <ellipse cx="-12" cy="40" rx="8" ry="12" fill="${furMid}"/>
      <ellipse cx="10" cy="40" rx="8" ry="12" fill="${furMid}"/>
      <ellipse cx="-12" cy="47" rx="7" ry="5" fill="#efe6dc"/>
      <ellipse cx="10" cy="47" rx="7" ry="5" fill="#efe6dc"/>
      <path d="M-16 48 L-14 50 M-12 49 L-12 51 M-8 48 L-10 50" stroke="${furDark}" stroke-width="1" opacity="0.45"/>
      <path d="M6 48 L8 50 M10 49 L10 51 M14 48 L12 50" stroke="${furDark}" stroke-width="1" opacity="0.45"/>

      <!-- tall tapered ears -->
      <g transform="translate(-20,-18) rotate(-8)">
        <path d="M0 8 C-10 -8 -11 -40 -4 -58 C0 -66 6 -66 9 -58 C14 -40 12 -8 4 8 Z" fill="url(#${uid}-ear)"/>
        <path d="M1 4 C-4 -8 -5 -36 0 -52 C2 -58 5 -58 6 -52 C10 -36 8 -8 3 4 Z" fill="${earPink}" opacity="0.88"/>
        <path d="M2 -8 C1 -22 2 -40 3 -48" fill="none" stroke="#d4889a" stroke-width="1.2" opacity="0.5"/>
      </g>
      <g transform="translate(18,-18) rotate(10)">
        <path d="M0 8 C-10 -8 -11 -40 -4 -58 C0 -66 6 -66 9 -58 C14 -40 12 -8 4 8 Z" fill="url(#${uid}-ear)"/>
        <path d="M1 4 C-4 -8 -5 -36 0 -52 C2 -58 5 -58 6 -52 C10 -36 8 -8 3 4 Z" fill="${earPink}" opacity="0.88"/>
        <path d="M2 -8 C1 -22 2 -40 3 -48" fill="none" stroke="#d4889a" stroke-width="1.2" opacity="0.5"/>
      </g>

      <!-- head (slightly longer muzzle plane) -->
      <ellipse cx="0" cy="-8" rx="30" ry="28" fill="url(#${uid}-head)"/>
      <!-- soft cheek ruffs -->
      <path d="M-28 -2 Q-38 6 -30 16 Q-22 10 -20 2 Z" fill="${furMid}" opacity="0.7"/>
      <path d="M28 -2 Q38 6 30 16 Q22 10 20 2 Z" fill="${furMid}" opacity="0.7"/>
      <ellipse cx="-22" cy="4" rx="10" ry="9" fill="${c.primary}" opacity="0.45"/>
      <ellipse cx="22" cy="4" rx="10" ry="9" fill="${c.primary}" opacity="0.45"/>

      <!-- brow ridge / fur break -->
      <path d="M-18 -18 Q0 -24 18 -18" fill="none" stroke="${furMid}" stroke-width="3" opacity="0.35"/>
      <ellipse cx="-10" cy="-20" rx="9" ry="6" fill="#fff" opacity="0.22"/>

      <!-- muzzle -->
      <ellipse cx="0" cy="6" rx="13" ry="10" fill="#faf6f1"/>
      <ellipse cx="-5" cy="5" rx="5" ry="4" fill="#fff" opacity="0.35"/>
      <!-- Y-shaped rabbit nose -->
      <ellipse cx="0" cy="3.5" rx="4.2" ry="3.2" fill="${nosePink}"/>
      <path d="M0 6.2 L0 11.5" stroke="#5a4036" stroke-width="1.5" stroke-linecap="round"/>
      <path d="M0 11.5 Q-5.5 15 -9 13.2" fill="none" stroke="#5a4036" stroke-width="1.35" stroke-linecap="round"/>
      <path d="M0 11.5 Q5.5 15 9 13.2" fill="none" stroke="#5a4036" stroke-width="1.35" stroke-linecap="round"/>

      <!-- whiskers -->
      <path d="M-11 5 Q-26 1 -40 2" fill="none" stroke="#5a4036" stroke-width="1.05" opacity="0.4"/>
      <path d="M-11 8 Q-28 9 -40 13" fill="none" stroke="#5a4036" stroke-width="1.05" opacity="0.38"/>
      <path d="M-10 3 Q-24 -3 -36 -8" fill="none" stroke="#5a4036" stroke-width="1" opacity="0.32"/>
      <path d="M11 5 Q26 1 40 2" fill="none" stroke="#5a4036" stroke-width="1.05" opacity="0.4"/>
      <path d="M11 8 Q28 9 40 13" fill="none" stroke="#5a4036" stroke-width="1.05" opacity="0.38"/>
      <path d="M10 3 Q24 -3 36 -8" fill="none" stroke="#5a4036" stroke-width="1" opacity="0.32"/>

      ${bunnyEyes(mood)}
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
    <svg class="pet-svg" viewBox="-80 -90 160 180" width="${size}" height="${size}" style="--blush:${colors.blush}" aria-hidden="true">
      <defs>
        <filter id="softShadow-${species}" x="-30%" y="-30%" width="160%" height="160%">
          <feDropShadow dx="0" dy="6" stdDeviation="4" flood-opacity="0.18"/>
        </filter>
      </defs>
      <g filter="url(#softShadow-${species})" transform="scale(${scale})">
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
