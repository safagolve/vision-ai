// Animal icon components — icon-style SVGs

type IconProps = { color: string };

export const DolphinIcon = ({ color }: IconProps) => (
  <svg width="64" height="64" viewBox="0 0 64 64" fill="none" stroke={color} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    <path d="M8 38 C12 22 24 14 40 18 C52 21 58 30 54 40 C50 50 36 54 22 48 C12 44 8 38 8 38Z" fill={color} fillOpacity="0.15"/>
    <path d="M30 18 C31 9 40 7 38 17" fill={color} fillOpacity="0.2"/>
    <path d="M8 38 L2 31 M8 38 L2 45"/>
    <path d="M54 40 L60 36"/>
    <ellipse cx="48" cy="24" rx="2.5" ry="2.5" fill={color} stroke="none"/>
    <circle cx="49" cy="23" r="0.9" fill="white" opacity="0.8" stroke="none"/>
    <path d="M12 44 C18 50 32 52 44 48" strokeWidth="0.9" opacity="0.5"/>
    <path d="M54 40 Q56 43 54 46" strokeWidth="1.1"/>
  </svg>
);

export const CheetahIcon = ({ color }: IconProps) => (
  <svg width="64" height="64" viewBox="0 0 64 64" fill="none" stroke={color} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    <path d="M10 40 C12 26 22 20 36 24 C48 27 54 36 50 44 C46 52 34 54 22 48 C14 44 10 40 10 40Z" fill={color} fillOpacity="0.15"/>
    <circle cx="48" cy="24" r="9" fill={color} fillOpacity="0.18"/>
    <path d="M42 18 L38 10 L46 17Z" fill={color} fillOpacity="0.45" stroke={color} strokeWidth="1"/>
    <path d="M52 18 L57 10 L58 17Z" fill={color} fillOpacity="0.45" stroke={color} strokeWidth="1"/>
    <ellipse cx="52" cy="22" r="2.2" fill={color} stroke="none"/>
    <circle cx="53" cy="21" r="0.8" fill="white" opacity="0.85" stroke="none"/>
    <path d="M56 27 L60 29 L56 32"/>
    <path d="M49 30 L47 38 M53 30 L55 38" strokeWidth="1" opacity="0.7"/>
    <path d="M12 46 L9 58 M19 48 L17 58 M36 47 L38 58 M43 44 L48 56" strokeWidth="2"/>
    <path d="M10 40 C4 32 2 22 6 16"/>
    <circle cx="24" cy="33" r="2.2" fill={color} stroke="none" opacity="0.65"/>
    <circle cx="32" cy="29" r="2.2" fill={color} stroke="none" opacity="0.65"/>
    <circle cx="20" cy="40" r="1.8" fill={color} stroke="none" opacity="0.65"/>
    <circle cx="40" cy="36" r="1.8" fill={color} stroke="none" opacity="0.65"/>
  </svg>
);

export const WolfIcon = ({ color }: IconProps) => (
  <svg width="64" height="64" viewBox="0 0 64 64" fill="none" stroke={color} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    <path d="M14 56 L14 40 C14 33 20 29 32 29 C44 29 50 33 50 40 L50 56" fill={color} fillOpacity="0.12"/>
    <ellipse cx="32" cy="20" rx="14" ry="12" fill={color} fillOpacity="0.18"/>
    <path d="M20 13 L15 3 L28 11Z" fill={color} fillOpacity="0.5" stroke={color} strokeWidth="1"/>
    <path d="M44 13 L49 3 L38 11Z" fill={color} fillOpacity="0.5" stroke={color} strokeWidth="1"/>
    <path d="M21 13 L18 6 L26 11Z" fill={color} fillOpacity="0.12" stroke="none"/>
    <path d="M43 13 L46 6 L40 11Z" fill={color} fillOpacity="0.12" stroke="none"/>
    <ellipse cx="32" cy="25" rx="7" ry="5" fill={color} fillOpacity="0.18" strokeWidth="1.2"/>
    <ellipse cx="32" cy="23" rx="3.5" ry="2.5" fill={color} fillOpacity="0.45"/>
    <ellipse cx="25" cy="18" rx="2.5" ry="2.5" fill={color} stroke="none"/>
    <circle cx="26" cy="17" r="0.9" fill="white" opacity="0.75" stroke="none"/>
    <ellipse cx="39" cy="18" rx="2.5" ry="2.5" fill={color} stroke="none"/>
    <circle cx="40" cy="17" r="0.9" fill="white" opacity="0.75" stroke="none"/>
    <path d="M29 28 L32 31 L35 28"/>
    <path d="M50 48 C56 42 60 34 58 26 C56 20 50 22 52 29" strokeWidth="1.8"/>
    <path d="M24 33 L22 40 M32 32 L32 40 M40 33 L42 40" strokeWidth="0.9" opacity="0.45"/>
  </svg>
);

export const PeacockIcon = ({ color }: IconProps) => (
  <svg width="64" height="64" viewBox="0 0 64 64" fill="none" stroke={color} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    <path d="M32 52 L14 20 M32 52 L20 14 M32 52 L26 11 M32 52 L32 10 M32 52 L38 11 M32 52 L44 14 M32 52 L50 20" strokeWidth="1" opacity="0.5"/>
    <circle cx="14" cy="20" r="3.5" fill={color} fillOpacity="0.25" strokeWidth="1"/>
    <circle cx="20" cy="14" r="3.5" fill={color} fillOpacity="0.25" strokeWidth="1"/>
    <circle cx="32" cy="10" r="3.5" fill={color} fillOpacity="0.25" strokeWidth="1"/>
    <circle cx="44" cy="14" r="3.5" fill={color} fillOpacity="0.25" strokeWidth="1"/>
    <circle cx="50" cy="20" r="3.5" fill={color} fillOpacity="0.25" strokeWidth="1"/>
    <circle cx="14" cy="20" r="1.5" fill={color} opacity="0.7" stroke="none"/>
    <circle cx="20" cy="14" r="1.5" fill={color} opacity="0.7" stroke="none"/>
    <circle cx="32" cy="10" r="1.5" fill={color} opacity="0.7" stroke="none"/>
    <circle cx="44" cy="14" r="1.5" fill={color} opacity="0.7" stroke="none"/>
    <circle cx="50" cy="20" r="1.5" fill={color} opacity="0.7" stroke="none"/>
    <ellipse cx="32" cy="50" rx="7" ry="9" fill={color} fillOpacity="0.2"/>
    <path d="M27 42 C27 36 29 31 32 29 C35 31 37 36 37 42" fill={color} fillOpacity="0.22" strokeWidth="1.2"/>
    <circle cx="32" cy="26" r="6" fill={color} fillOpacity="0.28"/>
    <path d="M29 21 L25 13 M32 20 L32 12 M35 21 L39 13" strokeWidth="1.2"/>
    <circle cx="25" cy="13" r="1.8" fill={color} stroke="none"/>
    <circle cx="32" cy="12" r="1.8" fill={color} stroke="none"/>
    <circle cx="39" cy="13" r="1.8" fill={color} stroke="none"/>
    <circle cx="34" cy="25" r="2" fill={color} stroke="none"/>
    <circle cx="35" cy="24" r="0.7" fill="white" opacity="0.85" stroke="none"/>
    <path d="M36 27 L40 28 L38 30Z" fill={color} fillOpacity="0.6" strokeWidth="0.9"/>
  </svg>
);

export const RoosterIcon = ({ color }: IconProps) => (
  <svg width="64" height="64" viewBox="0 0 64 64" fill="none" stroke={color} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    <ellipse cx="26" cy="44" rx="13" ry="14" fill={color} fillOpacity="0.18"/>
    <path d="M38 36 C44 26 50 16 48 8 C46 2 42 4 40 10 C42 18 38 26 36 32" fill={color} fillOpacity="0.2" strokeWidth="1.2"/>
    <path d="M40 38 C48 30 56 22 56 12 C56 5 52 5 50 11 C50 20 44 28 40 34" fill={color} fillOpacity="0.13" strokeWidth="1.1"/>
    <path d="M22 30 C20 23 22 16 28 14 C34 12 38 16 38 23 L36 30" fill={color} fillOpacity="0.22" strokeWidth="1.3"/>
    <circle cx="28" cy="14" r="8" fill={color} fillOpacity="0.28"/>
    <path d="M23 8 C23 3 27 1 30 5 C33 1 37 3 37 8 C35 6 32 8 30 5 C28 8 25 6 23 8Z" fill={color} fillOpacity="0.75" strokeWidth="0.9"/>
    <path d="M25 19 C23 23 22 27 24 29" strokeWidth="2.2" strokeLinecap="round"/>
    <path d="M29 20 C27 25 26 29 28 31" strokeWidth="2.2" strokeLinecap="round"/>
    <path d="M34 14 L40 13 L38 17 L34 16Z" fill={color} fillOpacity="0.6"/>
    <circle cx="30" cy="12" r="2.5" fill={color} stroke="none"/>
    <circle cx="31" cy="11" r="0.9" fill="white" opacity="0.85" stroke="none"/>
    <path d="M16 40 C20 37 25 40 26 44 M15 45 C19 42 25 44 26 48" strokeWidth="0.8" opacity="0.5"/>
    <path d="M22 57 L20 64" strokeWidth="2.2"/>
    <path d="M20 64 L16 66 M20 64 L23 66" strokeWidth="1.5"/>
    <path d="M34 57 L36 64" strokeWidth="2.2"/>
    <path d="M36 64 L32 66 M36 64 L39 66" strokeWidth="1.5"/>
  </svg>
);

export const OwlIcon = ({ color }: IconProps) => (
  <svg width="64" height="64" viewBox="0 0 64 64" fill="none" stroke={color} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    <path d="M10 58 C10 42 16 34 32 32 C48 34 54 42 54 58" fill={color} fillOpacity="0.15"/>
    <path d="M10 58 C8 46 10 36 16 32 C12 38 12 48 14 56" fill={color} fillOpacity="0.1" stroke="none"/>
    <path d="M54 58 C56 46 54 36 48 32 C52 38 52 48 50 56" fill={color} fillOpacity="0.1" stroke="none"/>
    <path d="M11 40 C13 38 15 38 17 40 M11 45 C13 43 16 43 18 45 M11 50 C13 48 17 48 19 50" strokeWidth="0.9" opacity="0.45"/>
    <path d="M53 40 C51 38 49 38 47 40 M53 45 C51 43 48 43 46 45 M53 50 C51 48 47 48 45 50" strokeWidth="0.9" opacity="0.45"/>
    <ellipse cx="32" cy="20" rx="14" ry="13" fill={color} fillOpacity="0.2"/>
    <path d="M20 11 L15 2 L25 9Z" fill={color} fillOpacity="0.55" stroke={color} strokeWidth="1"/>
    <path d="M44 11 L49 2 L41 9Z" fill={color} fillOpacity="0.55" stroke={color} strokeWidth="1"/>
    <circle cx="23" cy="21" r="7" fill={color} fillOpacity="0.12" strokeWidth="1.4"/>
    <circle cx="41" cy="21" r="7" fill={color} fillOpacity="0.12" strokeWidth="1.4"/>
    <circle cx="23" cy="21" r="5" fill={color} fillOpacity="0.55"/>
    <circle cx="41" cy="21" r="5" fill={color} fillOpacity="0.55"/>
    <circle cx="25" cy="19" r="2" fill="white" opacity="0.9" stroke="none"/>
    <circle cx="43" cy="19" r="2" fill="white" opacity="0.9" stroke="none"/>
    <circle cx="23" cy="21" r="2" fill={color} fillOpacity="0.9" stroke="none"/>
    <circle cx="41" cy="21" r="2" fill={color} fillOpacity="0.9" stroke="none"/>
    <path d="M29 27 L32 31 L35 27Z" fill={color} fillOpacity="0.7"/>
    <path d="M18 38 C22 36 26 38 32 36 C38 38 42 36 46 38" strokeWidth="0.85" opacity="0.35"/>
    <path d="M17 44 C21 42 27 44 32 42 C37 44 43 42 47 44" strokeWidth="0.85" opacity="0.25"/>
    <path d="M22 58 L20 64" strokeWidth="2.2"/>
    <path d="M20 64 L16 66 M20 64 L20 66 M20 64 L24 66" strokeWidth="1.5"/>
    <path d="M42 58 L44 64" strokeWidth="2.2"/>
    <path d="M44 64 L40 66 M44 64 L44 66 M44 64 L48 66" strokeWidth="1.5"/>
  </svg>
);
