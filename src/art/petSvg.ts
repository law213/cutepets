import { BREED_VARIANTS, SPECIES } from '../game/data';
import type { EggTypeId, Mood, PetVariant, SpeciesId, Stage } from '../game/types';

type PetColors = { primary: string; secondary: string; accent: string; blush: string };

const STAGE_SCALE: Record<Stage, number> = {
  baby: 0.72,
  child: 0.88,
  adult: 1,
};

function zzzMarks(x = 28, y = -28): string {
  return `
    <g class="zzz" opacity="0.85">
      <text x="${x}" y="${y}" font-size="14" fill="#5c534c" font-family="Nunito,sans-serif" font-weight="800">z</text>
      <text x="${x + 10}" y="${y - 14}" font-size="11" fill="#5c534c" font-family="Nunito,sans-serif" font-weight="700" opacity="0.7">z</text>
      <text x="${x + 18}" y="${y - 26}" font-size="8" fill="#5c534c" font-family="Nunito,sans-serif" font-weight="700" opacity="0.5">z</text>
    </g>`;
}

function eyes(mood: Mood, cx = 0): string {
  if (mood === 'sleeping') {
    return `
      <path d="M${-18 + cx} -8 Q${-12 + cx} -4 ${-6 + cx} -8" fill="none" stroke="#3d2c29" stroke-width="2.5" stroke-linecap="round"/>
      <path d="M${6 + cx} -8 Q${12 + cx} -4 ${18 + cx} -8" fill="none" stroke="#3d2c29" stroke-width="2.5" stroke-linecap="round"/>
      ${zzzMarks(28, -28)}`;
  }
  if (mood === 'tired') {
    // Heavy lids, eyes closing, drifting Z's
    return `
      <ellipse cx="${-12 + cx}" cy="-6" rx="8" ry="5.5" fill="#3d2c29"/>
      <ellipse cx="${12 + cx}" cy="-6" rx="8" ry="5.5" fill="#3d2c29"/>
      <ellipse cx="${-10 + cx}" cy="-7.5" rx="2.4" ry="1.6" fill="#fff" opacity="0.85"/>
      <ellipse cx="${14 + cx}" cy="-7.5" rx="2.4" ry="1.6" fill="#fff" opacity="0.85"/>
      <path d="M${-20 + cx} -10 Q${-12 + cx} -14 ${-4 + cx} -10" fill="none" stroke="#3d2c29" stroke-width="2" stroke-linecap="round" opacity="0.55"/>
      <path d="M${4 + cx} -10 Q${12 + cx} -14 ${20 + cx} -10" fill="none" stroke="#3d2c29" stroke-width="2" stroke-linecap="round" opacity="0.55"/>
      <path d="M-7 12 Q0 14 7 12" fill="none" stroke="#3d2c29" stroke-width="2" stroke-linecap="round" opacity="0.7"/>
      ${zzzMarks(30, -30)}`;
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
  // Eyes only — mouth is the single Y-shaped muzzle drawn in bunbun()
  if (mood === 'sleeping') {
    return `
      <path d="M-22 -10 Q-14 -5 -6 -10" fill="none" stroke="#4a342c" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M6 -10 Q14 -5 22 -10" fill="none" stroke="#4a342c" stroke-width="2.4" stroke-linecap="round"/>
      ${zzzMarks(30, -34)}`;
  }
  if (mood === 'tired') {
    return `
      <ellipse cx="-14" cy="-7" rx="8" ry="5" fill="#4a342c"/>
      <ellipse cx="14" cy="-7" rx="8" ry="5" fill="#4a342c"/>
      <ellipse cx="-11" cy="-8.2" rx="2.6" ry="1.5" fill="#fff" opacity="0.85"/>
      <ellipse cx="17" cy="-8.2" rx="2.6" ry="1.5" fill="#fff" opacity="0.85"/>
      <path d="M-22 -11 Q-14 -15 -6 -11" fill="none" stroke="#4a342c" stroke-width="2" opacity="0.5"/>
      <path d="M6 -11 Q14 -15 22 -11" fill="none" stroke="#4a342c" stroke-width="2" opacity="0.5"/>
      ${zzzMarks(32, -36)}`;
  }

  const extras =
    mood === 'sick'
      ? `<circle cx="24" cy="-24" r="7" fill="#9ad4b4" opacity="0.75"/>`
      : mood === 'sad'
        ? `<path d="M-24 -2 Q-26 6 -22 11" fill="none" stroke="#7ec8e3" stroke-width="2" opacity="0.85"/>`
        : mood === 'ecstatic'
          ? `<ellipse cx="-20" cy="2" rx="6" ry="4.5" fill="var(--blush)" opacity="0.7"/>
             <ellipse cx="20" cy="2" rx="6" ry="4.5" fill="var(--blush)" opacity="0.7"/>`
          : mood === 'happy'
            ? `<ellipse cx="-19" cy="2" rx="5" ry="3.8" fill="var(--blush)" opacity="0.6"/>
               <ellipse cx="19" cy="2" rx="5" ry="3.8" fill="var(--blush)" opacity="0.6"/>`
            : '';

  const eyeY = mood === 'sad' ? -6 : -10;
  return `
    <ellipse cx="-15" cy="${eyeY}" rx="7.5" ry="9.5" fill="#3b2a24"/>
    <ellipse cx="15" cy="${eyeY}" rx="7.5" ry="9.5" fill="#3b2a24"/>
    <ellipse cx="-15" cy="${eyeY}" rx="5.2" ry="6.5" fill="#5c4034"/>
    <ellipse cx="15" cy="${eyeY}" rx="5.2" ry="6.5" fill="#5c4034"/>
    <ellipse cx="-12.8" cy="${eyeY - 2.8}" rx="2.8" ry="3.2" fill="#fff"/>
    <ellipse cx="17.2" cy="${eyeY - 2.8}" rx="2.8" ry="3.2" fill="#fff"/>
    <circle cx="-14.2" cy="${eyeY + 1.8}" r="1.15" fill="#fff" opacity="0.7"/>
    <circle cx="15.8" cy="${eyeY + 1.8}" r="1.15" fill="#fff" opacity="0.7"/>
    ${extras}`;
}

function bunbun(mood: Mood, stage: Stage, colors: PetColors, variant: PetVariant = 'classic'): string {
  const c = colors;
  const furMid = shade(c.primary, -18);
  const furDark = shade(c.primary, -36);
  const earPink = c.blush;
  const nosePink = shade(c.blush, -20);
  const uid = `b${Math.random().toString(36).slice(2, 8)}`;
  const isRainbow = variant === 'rainbow';
  const furGrad = isRainbow
    ? `<linearGradient id="${uid}-fur" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#ff8fab"/>
          <stop offset="25%" stop-color="#ffe066"/>
          <stop offset="50%" stop-color="#69db7c"/>
          <stop offset="75%" stop-color="#74c0fc"/>
          <stop offset="100%" stop-color="#b197fc"/>
        </linearGradient>
        <radialGradient id="${uid}-head" cx="45%" cy="35%" r="65%">
          <stop offset="0%" stop-color="#fff0f8"/>
          <stop offset="40%" stop-color="#ffb3c6"/>
          <stop offset="100%" stop-color="#7ec8e3"/>
        </radialGradient>`
    : `<linearGradient id="${uid}-fur" x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stop-color="${shade(c.primary, 40)}"/>
          <stop offset="40%" stop-color="${c.primary}"/>
          <stop offset="100%" stop-color="${furDark}"/>
        </linearGradient>
        <radialGradient id="${uid}-head" cx="45%" cy="35%" r="65%">
          <stop offset="0%" stop-color="${shade(c.primary, 50)}"/>
          <stop offset="55%" stop-color="${c.primary}"/>
          <stop offset="100%" stop-color="${furMid}"/>
        </radialGradient>`;
  return `
    <g class="pet-figure stage-${stage}">
      <defs>
        ${furGrad}
        <linearGradient id="${uid}-ear" x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0%" stop-color="${shade(c.primary, 45)}"/>
          <stop offset="55%" stop-color="${furMid}"/>
          <stop offset="100%" stop-color="${furDark}"/>
        </linearGradient>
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

      <!-- muzzle: oval nose + one compact rabbit mouth -->
      <ellipse cx="0" cy="6" rx="13" ry="10" fill="#faf6f1"/>
      <ellipse cx="-5" cy="5" rx="5" ry="4" fill="#fff" opacity="0.35"/>
      <ellipse cx="0" cy="3.8" rx="3.2" ry="2.4" fill="${nosePink}"/>
      <path d="${
        mood === 'sad' || mood === 'sick'
          ? 'M-4.5 10.5 L0 9 L4.5 10.5'
          : 'M-5 9.5 Q0 12.5 5 9.5'
      }" fill="none" stroke="#5a4036" stroke-width="1.55" stroke-linecap="round"/>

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

function puppup(mood: Mood, stage: Stage, colors: PetColors): string {
  const c = colors;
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

function kitkit(mood: Mood, stage: Stage, colors: PetColors): string {
  const c = colors;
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

function chirpy(mood: Mood, stage: Stage, colors: PetColors): string {
  const c = colors;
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

function dragoEyes(mood: Mood): string {
  if (mood === 'sleeping') {
    return `
      <path d="M-20 -10 Q-12 -5 -4 -10" fill="none" stroke="#3d2c29" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M4 -10 Q12 -5 20 -10" fill="none" stroke="#3d2c29" stroke-width="2.4" stroke-linecap="round"/>
      ${zzzMarks(28, -34)}`;
  }
  if (mood === 'tired') {
    return `
      <ellipse cx="-13" cy="-6" rx="8.5" ry="5.2" fill="#3d2c29"/>
      <ellipse cx="13" cy="-6" rx="8.5" ry="5.2" fill="#3d2c29"/>
      <ellipse cx="-10" cy="-7.5" rx="2.8" ry="1.7" fill="#fff" opacity="0.9"/>
      <ellipse cx="16" cy="-7.5" rx="2.8" ry="1.7" fill="#fff" opacity="0.9"/>
      <path d="M-22 -10 Q-13 -15 -4 -10" fill="none" stroke="#3d2c29" stroke-width="2.1" stroke-linecap="round" opacity="0.55"/>
      <path d="M4 -10 Q13 -15 22 -10" fill="none" stroke="#3d2c29" stroke-width="2.1" stroke-linecap="round" opacity="0.55"/>
      <path d="M-6 12 Q0 13.5 6 12" fill="none" stroke="#3d2c29" stroke-width="1.8" stroke-linecap="round" opacity="0.65"/>
      ${zzzMarks(30, -36)}`;
  }
  const extras =
    mood === 'sick'
      ? `<circle cx="26" cy="-24" r="7" fill="#9ad4b4" opacity="0.75"/>`
      : mood === 'sad'
        ? `<path d="M-26 -2 Q-28 6 -24 12" fill="none" stroke="#7ec8e3" stroke-width="2" opacity="0.85"/>`
        : mood === 'ecstatic' || mood === 'happy'
          ? `<ellipse cx="-22" cy="2" rx="5.5" ry="4" fill="var(--blush)" opacity="0.7"/>
             <ellipse cx="22" cy="2" rx="5.5" ry="4" fill="var(--blush)" opacity="0.7"/>`
          : '';
  const eyeY = mood === 'sad' ? -6 : -10;
  // Soft friendly eyes like the other pets — round dark pupils, lots of sparkle, gentle lids
  return `
    <ellipse cx="-13" cy="${eyeY}" rx="8.5" ry="10" fill="#3d2c29"/>
    <ellipse cx="13" cy="${eyeY}" rx="8.5" ry="10" fill="#3d2c29"/>
    <ellipse cx="-10" cy="${eyeY - 3}" rx="3.2" ry="3.6" fill="#fff"/>
    <ellipse cx="16" cy="${eyeY - 3}" rx="3.2" ry="3.6" fill="#fff"/>
    <circle cx="-14.5" cy="${eyeY + 2}" r="1.5" fill="#fff" opacity="0.8"/>
    <circle cx="11.5" cy="${eyeY + 2}" r="1.5" fill="#fff" opacity="0.8"/>
    ${extras}`;
}

function shade(hex: string, amount: number): string {
  const n = hex.replace('#', '');
  const num = parseInt(n.length === 3 ? n.split('').map((c) => c + c).join('') : n, 16);
  const r = Math.max(0, Math.min(255, ((num >> 16) & 255) + amount));
  const g = Math.max(0, Math.min(255, ((num >> 8) & 255) + amount));
  const b = Math.max(0, Math.min(255, (num & 255) + amount));
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`;
}

function drago(mood: Mood, stage: Stage, colors: PetColors, variant: PetVariant = 'classic'): string {
  const c = colors;
  const scaleDark = shade(c.primary, -28);
  const scaleDeep = shade(c.accent, -10);
  const belly = c.secondary;
  const wingMem = shade(c.primary, 40);
  const highlight = shade(c.primary, 55);
  const uid = `d${Math.random().toString(36).slice(2, 8)}`;
  const isRainbow = variant === 'rainbow';
  const isGolden = variant === 'golden';
  // Soft filled smile — no fangs, no linecap hooks at the corners
  const mouth =
    mood === 'sad' || mood === 'sick'
      ? `<path d="M-4.5 11.5 Q0 10 4.5 11.5" fill="none" stroke="#2a4034" stroke-width="1.4" stroke-linecap="round"/>`
      : `<path d="M-5 11 Q0 15.2 5 11 Q0 13.2 -5 11 Z" fill="#2a4034"/>`;

  const bodyGrad = isRainbow
    ? `<linearGradient id="${uid}-body" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#ff6b6b"/>
          <stop offset="18%" stop-color="#ffa94d"/>
          <stop offset="36%" stop-color="#ffd43b"/>
          <stop offset="54%" stop-color="#69db7c"/>
          <stop offset="72%" stop-color="#4dabf7"/>
          <stop offset="88%" stop-color="#9775fa"/>
          <stop offset="100%" stop-color="#f783ac"/>
        </linearGradient>
        <linearGradient id="${uid}-head" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#ffa8a8"/>
          <stop offset="35%" stop-color="#ffe066"/>
          <stop offset="65%" stop-color="#8ce99a"/>
          <stop offset="100%" stop-color="#74c0fc"/>
        </linearGradient>`
    : `<linearGradient id="${uid}-body" x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stop-color="${highlight}"/>
          <stop offset="45%" stop-color="${c.primary}"/>
          <stop offset="100%" stop-color="${scaleDark}"/>
        </linearGradient>
        <radialGradient id="${uid}-head" cx="40%" cy="30%" r="70%">
          <stop offset="0%" stop-color="${highlight}"/>
          <stop offset="55%" stop-color="${c.primary}"/>
          <stop offset="100%" stop-color="${scaleDark}"/>
        </radialGradient>`;

  return `
    <g class="pet-figure stage-${stage} drago-${variant}">
      <defs>
        ${bodyGrad}
        <linearGradient id="${uid}-wing" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${isRainbow ? '#ffd6e7' : wingMem}" stop-opacity="0.95"/>
          <stop offset="100%" stop-color="${c.accent}" stop-opacity="0.55"/>
        </linearGradient>
        <radialGradient id="${uid}-belly" cx="50%" cy="35%" r="60%">
          <stop offset="0%" stop-color="#fff"/>
          <stop offset="100%" stop-color="${c.secondary}"/>
        </radialGradient>
      </defs>

      <!-- spiked tail -->
      <path d="M34 22 Q58 8 62 32 Q48 28 34 30 Z" fill="${scaleDark}"/>
      <path d="M52 14 L58 4 L60 16 Z" fill="${c.accent}"/>
      <path d="M58 20 L64 12 L65 24 Z" fill="${scaleDeep}"/>
      <path d="M56 28 L62 22 L61 32 Z" fill="${c.accent}" opacity="0.85"/>

      <!-- back wings (folded cute bat-style) -->
      <g opacity="0.92">
        <path d="M-18 8 Q-48 -18 -52 16 Q-40 22 -22 20 Z" fill="url(#${uid}-wing)"/>
        <path d="M-20 10 Q-42 -6 -46 14" fill="none" stroke="${scaleDeep}" stroke-width="1.3" opacity="0.55"/>
        <path d="M-22 12 Q-38 2 -42 18" fill="none" stroke="${scaleDeep}" stroke-width="1.1" opacity="0.4"/>
        <path d="M18 8 Q48 -18 52 16 Q40 22 22 20 Z" fill="url(#${uid}-wing)"/>
        <path d="M20 10 Q42 -6 46 14" fill="none" stroke="${scaleDeep}" stroke-width="1.3" opacity="0.55"/>
        <path d="M22 12 Q38 2 42 18" fill="none" stroke="${scaleDeep}" stroke-width="1.1" opacity="0.4"/>
      </g>

      <!-- haunches + feet with tiny claws -->
      <ellipse cx="-26" cy="40" rx="16" ry="18" fill="${scaleDark}"/>
      <ellipse cx="26" cy="40" rx="16" ry="18" fill="${scaleDark}"/>
      <ellipse cx="-28" cy="52" rx="14" ry="8" fill="${scaleDeep}"/>
      <ellipse cx="28" cy="52" rx="14" ry="8" fill="${scaleDeep}"/>
      <ellipse cx="-28" cy="51" rx="9" ry="4.5" fill="${belly}" opacity="0.7"/>
      <ellipse cx="28" cy="51" rx="9" ry="4.5" fill="${belly}" opacity="0.7"/>
      <path d="M-34 54 L-36 58 M-28 55 L-28 59 M-22 54 L-20 58" stroke="#1e3328" stroke-width="1.3" stroke-linecap="round" opacity="0.55"/>
      <path d="M22 54 L20 58 M28 55 L28 59 M34 54 L36 58" stroke="#1e3328" stroke-width="1.3" stroke-linecap="round" opacity="0.55"/>

      <!-- round chubby body -->
      <ellipse cx="0" cy="28" rx="32" ry="26" fill="url(#${uid}-body)"/>
      <ellipse cx="0" cy="32" rx="18" ry="16" fill="url(#${uid}-belly)"/>
      <!-- soft belly scales -->
      <path d="M-8 26 Q0 28 8 26" fill="none" stroke="${c.accent}" stroke-width="1" opacity="0.25"/>
      <path d="M-10 32 Q0 34 10 32" fill="none" stroke="${c.accent}" stroke-width="1" opacity="0.22"/>
      <path d="M-8 38 Q0 40 8 38" fill="none" stroke="${c.accent}" stroke-width="1" opacity="0.2"/>

      <!-- front paws -->
      <ellipse cx="-12" cy="40" rx="8" ry="11" fill="${isRainbow ? 'url(#' + uid + '-body)' : c.primary}"/>
      <ellipse cx="12" cy="40" rx="8" ry="11" fill="${isRainbow ? 'url(#' + uid + '-body)' : c.primary}"/>
      <ellipse cx="-12" cy="46" rx="6.5" ry="5" fill="${belly}" opacity="0.85"/>
      <ellipse cx="12" cy="46" rx="6.5" ry="5" fill="${belly}" opacity="0.85"/>
      <path d="M-16 48 L-17 51 M-12 49 L-12 52 M-8 48 L-7 51" stroke="#1e3328" stroke-width="1.15" stroke-linecap="round" opacity="0.5"/>
      <path d="M8 48 L7 51 M12 49 L12 52 M16 48 L17 51" stroke="#1e3328" stroke-width="1.15" stroke-linecap="round" opacity="0.5"/>

      <!-- head crest / little horns -->
      <path d="M-6 -36 L0 -58 L6 -36 Z" fill="${c.accent}"/>
      <path d="M-2 -40 L0 -52 L2 -40 Z" fill="${highlight}" opacity="0.55"/>
      <path d="M-20 -24 L-26 -48 L-8 -30 Z" fill="${scaleDeep}"/>
      <path d="M-18 -28 L-22 -42 L-12 -32 Z" fill="${c.primary}" opacity="0.55"/>
      <path d="M20 -24 L26 -48 L8 -30 Z" fill="${scaleDeep}"/>
      <path d="M18 -28 L22 -42 L12 -32 Z" fill="${c.primary}" opacity="0.55"/>
      <!-- tiny side horns -->
      <path d="M-28 -8 L-36 -22 L-22 -12 Z" fill="${c.accent}" opacity="0.9"/>
      <path d="M28 -8 L36 -22 L22 -12 Z" fill="${c.accent}" opacity="0.9"/>

      <!-- head -->
      <ellipse cx="0" cy="-8" rx="30" ry="28" fill="url(#${uid}-head)"/>
      <!-- cheek scales -->
      <ellipse cx="-22" cy="2" rx="9" ry="8" fill="${scaleDark}" opacity="0.35"/>
      <ellipse cx="22" cy="2" rx="9" ry="8" fill="${scaleDark}" opacity="0.35"/>
      <ellipse cx="-10" cy="-22" rx="9" ry="6" fill="#fff" opacity="0.2"/>

      <!-- snout -->
      <ellipse cx="0" cy="8" rx="14" ry="11" fill="${belly}"/>
      <ellipse cx="-5" cy="6" rx="5" ry="4" fill="#fff" opacity="0.4"/>
      <!-- nostrils -->
      <ellipse cx="-4" cy="5" rx="2.2" ry="1.6" fill="#2a4034" opacity="0.55"/>
      <ellipse cx="4" cy="5" rx="2.2" ry="1.6" fill="#2a4034" opacity="0.55"/>
      <!-- single smooth mouth -->
      ${mouth}

      <!-- soft chin scales -->
      <circle cx="-16" cy="10" r="3.2" fill="${c.secondary}" opacity="0.75"/>
      <circle cx="16" cy="10" r="3.2" fill="${c.secondary}" opacity="0.75"/>

      ${
        isRainbow || isGolden
          ? `<g class="drago-sparkle" opacity="0.9">
              <path d="M-28 -20 L-26.5 -16 L-22.5 -14.5 L-26.5 -13 L-28 -9 L-29.5 -13 L-33.5 -14.5 L-29.5 -16 Z" fill="#fff"/>
              <path d="M30 -18 L31.2 -15 L34.2 -13.8 L31.2 -12.6 L30 -9.6 L28.8 -12.6 L25.8 -13.8 L28.8 -15 Z" fill="#fff" opacity="0.85"/>
              <circle cx="22" cy="24" r="1.4" fill="#fff"/>
              <circle cx="-18" cy="30" r="1.1" fill="#fff" opacity="0.8"/>
            </g>`
          : ''
      }

      ${dragoEyes(mood)}
    </g>`;
}

function fluffo(mood: Mood, stage: Stage, colors: PetColors): string {
  const c = colors;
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

export function renderPetSvg(
  species: SpeciesId,
  stage: Stage,
  mood: Mood,
  size = 220,
  variant?: PetVariant,
): string {
  const scale = STAGE_SCALE[stage];
  const morph = variant ?? 'classic';
  const colors =
    BREED_VARIANTS[species]?.[morph]?.colors ?? SPECIES[species]!.colors;
  const body =
    species === 'drago'
      ? drago(mood, stage, colors, morph)
      : species === 'bunbun'
        ? bunbun(mood, stage, colors, morph)
        : species === 'puppup'
          ? puppup(mood, stage, colors)
          : species === 'kitkit'
            ? kitkit(mood, stage, colors)
            : species === 'chirpy'
              ? chirpy(mood, stage, colors)
              : fluffo(mood, stage, colors);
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

function eggShell(fill: string, extra = ''): string {
  return `
    <ellipse cx="50" cy="68" rx="32" ry="40" fill="${fill}" stroke="rgba(0,0,0,0.08)" stroke-width="2"/>
    <ellipse cx="38" cy="48" rx="8" ry="12" fill="#fff" opacity="0.28"/>
    ${extra}`;
}

function commonEgg(uid: string): string {
  return `
    <defs>
      <linearGradient id="${uid}-g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#fff6ea"/>
        <stop offset="55%" stop-color="#f0d2b0"/>
        <stop offset="100%" stop-color="#d4a574"/>
      </linearGradient>
    </defs>
    ${eggShell(
      `url(#${uid}-g)`,
      `
      <ellipse cx="62" cy="72" rx="5" ry="4" fill="#c48a5a" opacity="0.55"/>
      <ellipse cx="40" cy="82" rx="4.5" ry="3.5" fill="#b87948" opacity="0.5"/>
      <ellipse cx="55" cy="55" rx="3.5" ry="3" fill="#c9956a" opacity="0.45"/>
      <ellipse cx="44" cy="64" rx="3" ry="2.5" fill="#a86b3c" opacity="0.4"/>
      <ellipse cx="58" cy="88" rx="3.2" ry="2.6" fill="#c48a5a" opacity="0.4"/>`,
    )}`;
}

function mossEgg(uid: string): string {
  return `
    <defs>
      <linearGradient id="${uid}-g" x1="0.2" y1="0" x2="0.9" y2="1">
        <stop offset="0%" stop-color="#d7f0c8"/>
        <stop offset="40%" stop-color="#7dcf6e"/>
        <stop offset="100%" stop-color="#3d8f45"/>
      </linearGradient>
      <radialGradient id="${uid}-moss" cx="50%" cy="40%" r="60%">
        <stop offset="0%" stop-color="#9ddd7a"/>
        <stop offset="100%" stop-color="#4a9a4e"/>
      </radialGradient>
    </defs>
    ${eggShell(`url(#${uid}-g)`)}
    <!-- moss tufts wrapping the shell -->
    <ellipse cx="28" cy="55" rx="10" ry="8" fill="url(#${uid}-moss)" opacity="0.95"/>
    <ellipse cx="72" cy="62" rx="11" ry="9" fill="#5faf55" opacity="0.9"/>
    <ellipse cx="50" cy="42" rx="14" ry="8" fill="#6fbf5f" opacity="0.85"/>
    <ellipse cx="36" cy="88" rx="12" ry="8" fill="#4e9a48" opacity="0.9"/>
    <ellipse cx="66" cy="90" rx="10" ry="7" fill="#5faf55" opacity="0.85"/>
    <ellipse cx="48" cy="98" rx="9" ry="6" fill="#3d8f45" opacity="0.8"/>
    <circle cx="32" cy="52" r="3" fill="#8fd87a"/>
    <circle cx="70" cy="58" r="2.5" fill="#a8e890"/>
    <circle cx="44" cy="40" r="2.2" fill="#c5f0a8"/>
    <circle cx="58" cy="44" r="1.8" fill="#8fd87a"/>
    <path d="M22 70 Q18 78 26 82" fill="none" stroke="#2e6b32" stroke-width="1.4" opacity="0.45"/>
    <path d="M78 74 Q84 80 76 86" fill="none" stroke="#2e6b32" stroke-width="1.4" opacity="0.4"/>
    <!-- tiny leaves -->
    <ellipse cx="24" cy="60" rx="5" ry="2.5" fill="#2e7d32" transform="rotate(-35 24 60)" opacity="0.7"/>
    <ellipse cx="76" cy="70" rx="5" ry="2.5" fill="#2e7d32" transform="rotate(30 76 70)" opacity="0.7"/>`;
}

function cloudEgg(uid: string): string {
  return `
    <defs>
      <linearGradient id="${uid}-g" x1="0" y1="0" x2="0.3" y2="1">
        <stop offset="0%" stop-color="#eaf7ff"/>
        <stop offset="45%" stop-color="#7ec8f0"/>
        <stop offset="100%" stop-color="#3a8fd4"/>
      </linearGradient>
    </defs>
    ${eggShell(`url(#${uid}-g)`)}
    <!-- soft sky bands -->
    <path d="M22 60 Q50 52 78 64" fill="none" stroke="#fff" stroke-width="3" opacity="0.35"/>
    <path d="M24 78 Q50 70 76 80" fill="none" stroke="#b3e5fc" stroke-width="2.5" opacity="0.55"/>
    <!-- cloud puffs around the egg -->
    <g class="egg-clouds" opacity="0.95">
      <ellipse cx="22" cy="48" rx="9" ry="6" fill="#fff"/>
      <ellipse cx="30" cy="46" rx="7" ry="5" fill="#fff"/>
      <ellipse cx="26" cy="52" rx="8" ry="5" fill="#f5fbff"/>
      <ellipse cx="78" cy="54" rx="10" ry="6.5" fill="#fff"/>
      <ellipse cx="70" cy="52" rx="7" ry="5" fill="#fff"/>
      <ellipse cx="74" cy="58" rx="8" ry="5" fill="#f5fbff"/>
      <ellipse cx="50" cy="38" rx="11" ry="6" fill="#fff" opacity="0.9"/>
      <ellipse cx="42" cy="40" rx="7" ry="4.5" fill="#fff"/>
      <ellipse cx="58" cy="40" rx="7" ry="4.5" fill="#fff"/>
    </g>
    <circle cx="40" cy="72" r="2" fill="#fff" opacity="0.5"/>
    <circle cx="60" cy="85" r="1.6" fill="#fff" opacity="0.45"/>`;
}

function crystalEgg(uid: string): string {
  return `
    <defs>
      <linearGradient id="${uid}-g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#f3e5f5"/>
        <stop offset="35%" stop-color="#ce93d8"/>
        <stop offset="70%" stop-color="#9c27b0"/>
        <stop offset="100%" stop-color="#6a1b9a"/>
      </linearGradient>
      <linearGradient id="${uid}-shine" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#fff" stop-opacity="0.85"/>
        <stop offset="40%" stop-color="#fff" stop-opacity="0.15"/>
        <stop offset="100%" stop-color="#fff" stop-opacity="0"/>
      </linearGradient>
      <linearGradient id="${uid}-facet" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#e1bee7" stop-opacity="0.7"/>
        <stop offset="100%" stop-color="#7b1fa2" stop-opacity="0.15"/>
      </linearGradient>
    </defs>
    ${eggShell(`url(#${uid}-g)`)}
    <!-- crystal facets -->
    <path d="M50 30 L70 55 L50 70 L30 55 Z" fill="url(#${uid}-facet)" opacity="0.55"/>
    <path d="M50 70 L72 78 L50 105 L28 78 Z" fill="#ab47bc" opacity="0.25"/>
    <path d="M30 55 L50 70 L28 78 Z" fill="#fff" opacity="0.12"/>
    <path d="M70 55 L50 70 L72 78 Z" fill="#4a148c" opacity="0.18"/>
    <!-- shimmer sweep -->
    <ellipse class="egg-shimmer" cx="40" cy="52" rx="10" ry="22" fill="url(#${uid}-shine)" transform="rotate(-18 40 52)"/>
    <!-- sparkles -->
    <g class="egg-sparkles">
      <path d="M68 48 L70 54 L76 56 L70 58 L68 64 L66 58 L60 56 L66 54 Z" fill="#fff" opacity="0.9"/>
      <path d="M34 78 L35.5 82 L39.5 83.5 L35.5 85 L34 89 L32.5 85 L28.5 83.5 L32.5 82 Z" fill="#f3e5f5" opacity="0.85"/>
      <circle cx="58" cy="88" r="1.8" fill="#fff" opacity="0.75"/>
      <circle cx="42" cy="44" r="1.4" fill="#fff" opacity="0.8"/>
    </g>`;
}

function rainbowEgg(uid: string): string {
  return `
    <defs>
      <linearGradient id="${uid}-g" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#ff6b6b"/>
        <stop offset="18%" stop-color="#ffa94d"/>
        <stop offset="36%" stop-color="#ffd43b"/>
        <stop offset="54%" stop-color="#69db7c"/>
        <stop offset="72%" stop-color="#4dabf7"/>
        <stop offset="88%" stop-color="#9775fa"/>
        <stop offset="100%" stop-color="#f783ac"/>
      </linearGradient>
      <radialGradient id="${uid}-glint" cx="35%" cy="30%" r="50%">
        <stop offset="0%" stop-color="#fff" stop-opacity="0.7"/>
        <stop offset="100%" stop-color="#fff" stop-opacity="0"/>
      </radialGradient>
    </defs>
    ${eggShell(`url(#${uid}-g)`)}
    <ellipse cx="40" cy="52" rx="14" ry="18" fill="url(#${uid}-glint)"/>
    <!-- glitter dots -->
    <g class="egg-glitter">
      <circle cx="62" cy="48" r="1.6" fill="#fff"/>
      <circle cx="70" cy="68" r="1.2" fill="#fff" opacity="0.9"/>
      <circle cx="38" cy="78" r="1.4" fill="#fff"/>
      <circle cx="55" cy="92" r="1.1" fill="#fff" opacity="0.85"/>
      <circle cx="44" cy="50" r="1" fill="#fff" opacity="0.8"/>
      <circle cx="60" cy="80" r="0.9" fill="#fff"/>
      <path d="M32 58 L33.2 61 L36.2 62.2 L33.2 63.4 L32 66.4 L30.8 63.4 L27.8 62.2 L30.8 61 Z" fill="#fff" opacity="0.95"/>
      <path d="M72 86 L73 88.5 L75.5 89.5 L73 90.5 L72 93 L71 90.5 L68.5 89.5 L71 88.5 Z" fill="#fff" opacity="0.9"/>
      <path d="M48 40 L48.8 42 L50.8 42.8 L48.8 43.6 L48 45.6 L47.2 43.6 L45.2 42.8 L47.2 42 Z" fill="#fff"/>
    </g>`;
}

const EGG_ART: Record<EggTypeId, (uid: string) => string> = {
  common: commonEgg,
  forest: mossEgg,
  sky: cloudEgg,
  crystal: crystalEgg,
  rainbow: rainbowEgg,
};

export function renderEggSvg(
  type: EggTypeId,
  wobble = false,
  size = 120,
): string {
  const uid = `e${Math.random().toString(36).slice(2, 8)}`;
  const art = (EGG_ART[type] ?? commonEgg)(uid);
  const fx =
    type === 'crystal' ? ' crystal' : type === 'rainbow' ? ' rainbow' : type === 'sky' ? ' sky' : type === 'forest' ? ' moss' : '';
  return `
    <svg class="egg-svg egg-${type}${fx}${wobble ? ' wobble' : ''}" viewBox="0 0 100 120" width="${size}" height="${size * 1.2}" aria-hidden="true">
      ${art}
    </svg>`;
}
