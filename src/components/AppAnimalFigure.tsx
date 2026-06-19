import React from 'react';
import { motion } from 'motion/react';

export type AnimalType = 
  | 'bear' | 'tiger' | 'koala' 
  | 'cat' | 'bird' | 'rooster' | 'pony' | 'deer' | 'fox' | 'rabbit';

export type ExpressionType = 'neutral' | 'happy' | 'focus' | 'tired' | 'excited';

interface AppAnimalFigureProps {
  type: AnimalType;
  expression?: ExpressionType;
  className?: string;
  headwear?: string;
  eyewear?: string;
  neckwear?: string;
  hat?: string;
  outfit?: string;
  accessory?: string;
}

const animalConfig: Record<AnimalType, { primary: string; secondary: string; bg: string; stroke: string }> = {
  bear: { primary: '#A27045', secondary: '#F4D4B5', bg: '#FDF5EC', stroke: '#4B2E1D' },
  tiger: { primary: '#FFEB85', secondary: '#FFFFFF', bg: '#FFFBE6', stroke: '#4B2E1D' },
  koala: { primary: '#9FA8B8', secondary: '#FADADD', bg: '#F4F7FA', stroke: '#4B2E1D' },
  cat: { primary: '#C08552', secondary: '#F3E5D8', bg: '#FAF3EC', stroke: '#4B2E1D' },
  bird: { primary: '#FFEB85', secondary: '#FFFFFF', bg: '#FFFBE6', stroke: '#4B2E1D' },
  rooster: { primary: '#FFFFFF', secondary: '#EE4444', bg: '#FFF5F5', stroke: '#4B2E1D' },
  pony: { primary: '#91613D', secondary: '#F2D3B8', bg: '#FAF3EC', stroke: '#4B2E1D' },
  deer: { primary: '#BC8A5F', secondary: '#FFFFFF', bg: '#FAF3EC', stroke: '#4B2E1D' },
  fox: { primary: '#E67E22', secondary: '#FFFFFF', bg: '#FEF9E7', stroke: '#4B2E1D' },
  rabbit: { primary: '#FADADD', secondary: '#FFFFFF', bg: '#FEF5F7', stroke: '#4B2E1D' },
};

export default function AppAnimalFigure({ 
  type, 
  expression = 'neutral', 
  className = "",
  headwear = 'none',
  eyewear = 'none',
  neckwear = 'none',
  hat = 'none',
  outfit = 'none',
  accessory = 'none'
}: AppAnimalFigureProps) {
  const config = animalConfig[type] || animalConfig.bear;
  const { primary, secondary, bg, stroke } = config;

  const renderFeatures = () => {
    switch (type) {
      case 'bear':
        return (
          <g>
            <path d="M50 20 Q85 25 85 55 Q85 85 50 90 Q15 85 15 55 Q15 25 50 20Z" fill={primary} stroke={stroke} strokeWidth="3" />
            <path d="M 18 38 Q 28 12 42 28 Z" fill={primary} stroke={stroke} strokeWidth="3" />
            <path d="M 82 38 Q 72 12 58 28 Z" fill={primary} stroke={stroke} strokeWidth="3" />
            <path d="M 22 36 Q 28 18 36 28 Z" fill={secondary} />
            <path d="M 78 36 Q 72 18 64 28 Z" fill={secondary} />
            <ellipse cx="50" cy="70" rx="20" ry="15" fill={secondary} stroke={stroke} strokeWidth="1.5" />
          </g>
        );
      case 'tiger':
        return (
          <g>
            <path d="M50 18 Q85 22 85 55 Q85 85 50 90 Q15 85 15 55 Q15 22 50 18Z" fill={primary} stroke={stroke} strokeWidth="3" />
            <path d="M 18 38 Q 28 12 42 28 Z" fill={primary} stroke={stroke} strokeWidth="3" />
            <path d="M 82 38 Q 72 12 58 28 Z" fill={primary} stroke={stroke} strokeWidth="3" />
            <path d="M 22 36 Q 28 18 36 28 Z" fill={secondary} />
            <path d="M 78 36 Q 72 18 64 28 Z" fill={secondary} />
            <path d="M45 18 L45 28 M50 18 L50 32 M55 18 L55 28" stroke={stroke} strokeWidth="2.5" strokeLinecap="round" />
            <path d="M15 50 L30 55 M15 65 L28 62" stroke={stroke} strokeWidth="2.5" strokeLinecap="round" />
            <path d="M85 50 L70 55 M85 65 L72 62" stroke={stroke} strokeWidth="2.5" strokeLinecap="round" />
            <ellipse cx="50" cy="72" rx="15" ry="10" fill="#FFFFFF" stroke={stroke} strokeWidth="1.5" />
          </g>
        );
      case 'koala':
        return (
          <g>
            <path d="M50 25 Q82 30 82 55 Q82 85 50 90 Q18 85 18 55 Q18 30 50 25Z" fill={primary} stroke={stroke} strokeWidth="3" />
            <circle cx="21" cy="45" r="10" fill={primary} stroke={stroke} strokeWidth="3" />
            <circle cx="79" cy="45" r="10" fill={primary} stroke={stroke} strokeWidth="3" />
            <circle cx="21" cy="45" r="5" fill={secondary} />
            <circle cx="79" cy="45" r="5" fill={secondary} />
            <ellipse cx="50" cy="58" rx="10" ry="15" fill="#424242" stroke={stroke} strokeWidth="1" />
          </g>
        );
      case 'cat':
        return (
          <g>
            <path d="M50 20 Q85 25 85 55 Q85 85 50 90 Q15 85 15 55 Q15 25 50 20Z" fill={primary} stroke={stroke} strokeWidth="3" />
            <path d="M 20 38 Q 32 10 48 35 Z" fill={primary} stroke={stroke} strokeWidth="3" />
            <path d="M 80 38 Q 68 10 52 35 Z" fill={primary} stroke={stroke} strokeWidth="3" />
            <path d="M 26 36 Q 32 18 40 34 Z" fill={secondary} />
            <path d="M 74 36 Q 68 18 60 34 Z" fill={secondary} />
            <path d="M42 22 L58 22 M45 28 L55 28 M48 34 L52 34" stroke={stroke} strokeWidth="2" strokeLinecap="round" opacity="0.4" />
            <ellipse cx="50" cy="72" rx="15" ry="10" fill={secondary} stroke={stroke} strokeWidth="1.5" />
            <g stroke={stroke} strokeWidth="1" opacity="0.6">
              <line x1="22" y1="65" x2="10" y2="60" /><line x1="22" y1="70" x2="10" y2="70" /><line x1="22" y1="75" x2="10" y2="80" />
              <line x1="78" y1="65" x2="90" y2="60" /><line x1="78" y1="70" x2="90" y2="70" /><line x1="78" y1="75" x2="90" y2="80" />
            </g>
          </g>
        );
      case 'bird':
        return (
          <g>
            <circle cx="50" cy="55" r="40" fill={primary} stroke={stroke} strokeWidth="3" />
            <path d="M48 20 Q50 5 55 20" fill={primary} stroke={stroke} strokeWidth="2.5" />
            <ellipse cx="50" cy="65" rx="10" ry="6" fill="#F9B34C" stroke={stroke} strokeWidth="2" />
          </g>
        );
      case 'rooster':
        return (
          <g>
            <circle cx="50" cy="65" r="35" fill="#FFFFFF" stroke={stroke} strokeWidth="3" />
            <path d="M50 35 Q40 10 50 20 Q60 10 50 35" fill="#EE4444" stroke={stroke} strokeWidth="2.5" />
            <path d="M45 68 L50 78 L55 68 Z" fill="#F9B34C" stroke={stroke} strokeWidth="2" />
            <path d="M47 80 Q50 88 53 80" fill="#EE4444" />
          </g>
        );
      case 'pony':
        return (
          <g>
            <ellipse cx="50" cy="55" rx="35" ry="40" fill={primary} stroke={stroke} strokeWidth="3" />
            <path d="M30 35 L25 15 L40 30 Z" fill="#F2D3B8" stroke={stroke} strokeWidth="2.5" />
            <path d="M70 35 L75 15 L60 30 Z" fill="#F2D3B8" stroke={stroke} strokeWidth="2.5" />
            <path d="M38 15 Q50 5 62 18 L60 40 L40 40 Z" fill="#6D432A" stroke={stroke} strokeWidth="1.5" />
            <ellipse cx="50" cy="80" rx="28" ry="18" fill="#F2D3B8" stroke={stroke} strokeWidth="2" />
            <circle cx="45" cy="78" r="1.5" fill={stroke} />
            <circle cx="55" cy="78" r="1.5" fill={stroke} />
          </g>
        );
      case 'deer':
        return (
          <g>
            <path d="M50 25 Q82 30 82 60 Q82 90 50 95 Q18 90 18 60 Q18 30 50 25Z" fill={primary} stroke={stroke} strokeWidth="3" />
            <path d="M35 22 L28 10 M32 15 L35 8" stroke={stroke} strokeWidth="2.5" strokeLinecap="round" />
            <path d="M65 22 L72 10 M68 15 L65 8" stroke={stroke} strokeWidth="2.5" strokeLinecap="round" />
            <path d="M18 55 Q30 75 50 75 Q70 75 82 55 L82 80 Q50 95 18 80 Z" fill={secondary} />
            <ellipse cx="50" cy="82" rx="6" ry="4" fill={stroke} />
          </g>
        );
      case 'fox':
        return (
          <g>
            <path d="M50 22 Q90 25 85 60 Q80 90 50 95 Q20 90 15 60 Q10 25 50 22Z" fill={primary} stroke={stroke} strokeWidth="3" />
            <path d="M 15 35 L 5 10 L 35 30 Z" fill={primary} stroke={stroke} strokeWidth="3" />
            <path d="M 85 35 L 95 10 L 65 30 Z" fill={primary} stroke={stroke} strokeWidth="3" />
            <path d="M 12 25 L 8 15 L 20 25 Z" fill="#FFFFFF" />
            <path d="M 88 25 L 92 15 L 80 25 Z" fill="#FFFFFF" />
            <path d="M15 55 Q30 85 50 85 Q70 85 85 55 L80 85 Q50 98 20 85 Z" fill="#FFFFFF" />
            <ellipse cx="50" cy="80" rx="5" ry="3" fill={stroke} />
          </g>
        );
      case 'rabbit':
        return (
          <g>
            <ellipse cx="50" cy="65" rx="35" ry="32" fill={primary} stroke={stroke} strokeWidth="3" />
            <ellipse cx="32" cy="30" rx="10" ry="25" fill={primary} stroke={stroke} strokeWidth="2.5" transform="rotate(-10 32 30)" />
            <ellipse cx="68" cy="30" rx="10" ry="25" fill={primary} stroke={stroke} strokeWidth="2.5" transform="rotate(10 68 30)" />
            <ellipse cx="32" cy="30" rx="4" ry="15" fill={secondary} transform="rotate(-10 32 30)" />
            <ellipse cx="68" cy="30" rx="4" ry="15" fill={secondary} transform="rotate(10 68 30)" />
            <ellipse cx="50" cy="82" rx="12" ry="8" fill={secondary} stroke={stroke} strokeWidth="1" />
            <path d="M48 78 L50 82 L52 78" stroke={stroke} strokeWidth="1.5" fill="none" />
          </g>
        );
      default:
        return null;
    }
  };

  const renderEyes = () => {
    switch (expression) {
      case 'happy':
      case 'excited':
        return (
          <g>
            <path d="M28 55 Q35 48 42 55" stroke={stroke} strokeWidth="3" fill="none" strokeLinecap="round" />
            <path d="M58 55 Q65 48 72 55" stroke={stroke} strokeWidth="3" fill="none" strokeLinecap="round" />
            {expression === 'excited' && (
              <g>
                <circle cx="35" cy="55" r="1.5" fill="white" />
                <circle cx="65" cy="55" r="1.5" fill="white" />
              </g>
            )}
          </g>
        );
      case 'focus':
        return (
          <g>
            <path d="M28 53 L42 53" stroke={stroke} strokeWidth="3.5" strokeLinecap="round" />
            <path d="M58 53 L72 53" stroke={stroke} strokeWidth="3.5" strokeLinecap="round" />
            <circle cx="35" cy="58" r="3" fill={stroke} />
            <circle cx="65" cy="58" r="3" fill={stroke} />
          </g>
        );
      case 'tired':
        return (
          <g>
            <path d="M28 58 Q35 65 42 58" stroke={stroke} strokeWidth="3" fill="none" strokeLinecap="round" />
            <path d="M58 58 Q65 65 72 58" stroke={stroke} strokeWidth="3" fill="none" strokeLinecap="round" />
          </g>
        );
      default:
        return (
          <g>
            <circle cx="35" cy="55" r="3.5" fill={stroke} />
            <circle cx="65" cy="55" r="3.5" fill={stroke} />
          </g>
        );
    }
  };

  const renderMouth = () => {
    if (['bird', 'rooster'].includes(type)) return null;
    
    switch (expression) {
      case 'happy':
        return <path d="M40 76 Q50 85 60 76" stroke={stroke} strokeWidth="3" fill="none" strokeLinecap="round" />;
      case 'excited':
        return <path d="M40 76 Q50 90 60 76 Z" fill="#EE4444" stroke={stroke} strokeWidth="2.5" />;
      case 'tired':
        return <path d="M44 78 Q50 74 56 78" stroke={stroke} strokeWidth="2.5" fill="none" strokeLinecap="round" opacity="0.8" />;
      case 'focus':
        return <line x1="44" y1="78" x2="56" y2="78" stroke={stroke} strokeWidth="3" strokeLinecap="round" />;
      default:
        return <path d="M45 76 Q50 80 55 76" stroke={stroke} strokeWidth="2.5" fill="none" strokeLinecap="round" />;
    }
  };

  const renderBlush = () => {
    // If user has equipped rosy_cheeks, hide default blush to prevent duplication
    const activeEyewear = eyewear || accessory;
    if (activeEyewear === 'rosy_cheeks') return null;
    return (
      <g>
        <circle cx="25" cy={70} r="6" fill="#F3A7B9" opacity="0.6" />
        <circle cx="75" cy={70} r="6" fill="#F3A7B9" opacity="0.6" />
      </g>
    );
  };

  const renderBackpackBody = () => {
    const activeNeckwear = neckwear || outfit;
    if (activeNeckwear !== 'tiny_backpack') return null;
    return (
      <g id="accessory-backpack-body">
        {/* Yellow/amber school backpack body behind the animal’s features/body shape */}
        <path d="M12,65 C12,56 26,56 26,65 L28,83 C28,88 23,90 17,90 C11,90 10,88 10,83 Z" fill="#F59E0B" stroke="#4B2E1D" strokeWidth="2.5" />
        {/* Outer Pocket */}
        <path d="M11,76 L27,76" stroke="#4B2E1D" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M13,80 Q19,85 25,80" fill="none" stroke="#4B2E1D" strokeWidth="2.2" strokeLinecap="round" />
        {/* Top Handle hoop */}
        <path d="M16,59 Q19,51 22,59" fill="none" stroke="#4B2E1D" strokeWidth="2" strokeLinecap="round" />
      </g>
    );
  };

  const renderHeadwear = () => {
    const activeHeadwear = headwear || hat;
    if (!activeHeadwear || activeHeadwear === 'none') return null;

    // Define slight offsets for different companion heads to sit beautifully
    let yOffset = 0;
    if (type === 'bird') yOffset = -5;
    if (type === 'rabbit') yOffset = 6;
    if (type === 'koala') yOffset = 2;
    if (type === 'tiger') yOffset = -1;

    const transform = `translate(0, ${yOffset})`;

    switch (activeHeadwear) {
      case 'sprout_leaf':
        return (
          <g id="accessory-sprout-leaf" transform={transform}>
            {/* Animating the sprout leaf bouncing/wagging gently */}
            <animateTransform
              attributeName="transform"
              type="rotate"
              values="-2 50 22; 2 50 22; -2 50 22"
              dur="2s"
              repeatCount="indefinite"
              additive="sum"
            />
            {/* Stem curving up */}
            <path d="M50,22 Q50,6 57,9" fill="none" stroke="#16A34A" strokeWidth="3" strokeLinecap="round" />
            {/* Left Leaf */}
            <path d="M50,15 C42,8 50,11 50,15 Z" fill="#4ADE80" stroke="#16A34A" strokeWidth="1.5" />
            {/* Right Leaf */}
            <path d="M54,12 C62,6 57,11 54,12 Z" fill="#4ADE80" stroke="#16A34A" strokeWidth="1.5" />
          </g>
        );
      case 'strawberry_beret':
        return (
          <g id="accessory-strawberry-beret" transform={transform}>
            {/* Main beret shape */}
            <path d="M28,24 C30,12 70,12 72,24 C74,27 70,31 50,31 C30,31 26,27 28,24 Z" fill="#FB7185" stroke="#4B2E1D" strokeWidth="2.5" />
            {/* Plump strawberry seeds */}
            <circle cx="38" cy="22" r="1.2" fill="#FFFFFF" />
            <circle cx="48" cy="20" r="1.2" fill="#FFFFFF" />
            <circle cx="58" cy="21" r="1.2" fill="#FFFFFF" />
            <circle cx="43" cy="26" r="1.2" fill="#FFFFFF" />
            <circle cx="53" cy="25" r="1.2" fill="#FFFFFF" />
            <circle cx="63" cy="24" r="1.2" fill="#FFFFFF" />
            {/* Stem and green leaves */}
            <path d="M50,14 Q52,8 55,10" fill="none" stroke="#15803D" strokeWidth="2" strokeLinecap="round" />
            <ellipse cx="51" cy="13" rx="3.5" ry="1.8" fill="#22C55E" transform="rotate(-15 51 13)" />
          </g>
        );
      case 'frog_bucket_hat':
        return (
          <g id="accessory-frog-hat" transform={transform}>
            {/* Green bucket hat base dome */}
            <path d="M28,26 C30,11 70,11 72,26" fill="#22C55E" stroke="#4B2E1D" strokeWidth="2.5" />
            {/* Brim path */}
            <path d="M20,26 Q50,22 80,26 C84,31 76,32 50,31 C24,32 16,31 20,26 Z" fill="#22C55E" stroke="#4B2E1D" strokeWidth="2.5" />
            {/* Eyes on top */}
            <circle cx="38" cy="12" r="7.5" fill="#22C55E" stroke="#4B2E1D" strokeWidth="2.5" />
            <circle cx="38" cy="12" r="4" fill="#FFFFFF" stroke="#4B2E1D" strokeWidth="1" />
            <circle cx="38" cy="12" r="1.8" fill="#000000" />
            <circle cx="62" cy="12" r="7.5" fill="#22C55E" stroke="#4B2E1D" strokeWidth="2.5" />
            <circle cx="62" cy="12" r="4" fill="#FFFFFF" stroke="#4B2E1D" strokeWidth="1" />
            <circle cx="62" cy="12" r="1.8" fill="#000000" />
          </g>
        );
      case 'sleepy_nightcap':
        return (
          <g id="accessory-sleepy-nightcap" transform={transform}>
            {/* Blue slouchy nightcap */}
            <path d="M30,24 C32,10 60,8 65,11 C70,14 62,28 76,31 C81,33 81,39 74,40 C67,41 55,30 50,26 C45,23 30,26 30,24 Z" fill="#60A5FA" stroke="#4B2E1D" strokeWidth="2.5" />
            {/* White Stripes */}
            <path d="M38,18 Q46,13 54,16" fill="none" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" opacity="0.9" />
            <path d="M46,24 Q55,20 62,24" fill="none" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" opacity="0.9" />
            {/* Soft fuzzy pom-pom */}
            <circle cx="75" cy="38" r="6" fill="#FFFFFF" stroke="#4B2E1D" strokeWidth="2" />
          </g>
        );
      case 'cap':
        return (
          <g id="accessory-sporty-cap" transform={transform}>
            {/* Classic baseball cap with curved brim pointing slightly upward */}
            <path d="M30,24 C30,10 70,10 70,24 C70,26 62,28 50,28 C38,28 30,26 30,24 Z" fill="#93C5FD" stroke="#4B2E1D" strokeWidth="2.2" />
            <path d="M38,24 C38,15 62,15 62,24 Z" fill="#FFFFFF" stroke="#4B2E1D" strokeWidth="1.5" />
            <path d="M22,23 C22,23 35,17 50,17 C65,17 78,23 78,23 C81,25 75,27 50,27 C25,27 19,25 22,23 Z" fill="#FFFFFF" stroke="#4B2E1D" strokeWidth="2.2" />
            <circle cx="50" cy="11" r="2.5" fill="#FFFFFF" stroke="#4B2E1D" strokeWidth="1.5" />
          </g>
        );
      case 'beanie':
        return (
          <g id="accessory-chill-beanie" transform={transform}>
            {/* Soft ribbed knit beanie slightly slouchy with thick folded brim */}
            <path d="M28,22 C30,6 40,4 52,6 C64,4 68,10 72,22 Z" fill="#64748B" stroke="#4B2E1D" strokeWidth="2.2" />
            {/* Vertical ribbed lines on dome */}
            <path d="M38,20 L38,10 M44,20 L44,8 M50,20 L50,7 M56,20 L56,8 M62,20 L62,10" stroke="#475569" strokeWidth="2.2" strokeLinecap="round" />
            {/* Folded thick brim */}
            <path d="M26,24 C26,20 74,20 74,24 Q74,28 50,28 Q26,28 26,24 Z" fill="#94A3B8" stroke="#4B2E1D" strokeWidth="2.2" />
            {/* Rib lines on brim */}
            <path d="M32,24 L32,27 M38,24 L38,27 M44,24 L44,27 M50,24 L50,27 M56,24 L56,27 M62,24 L62,27 M68,24 L68,27" stroke="#475569" strokeWidth="1.5" strokeLinecap="round" />
          </g>
        );
      case 'beret':
        return (
          <g id="accessory-artist-beret" transform={`${transform} rotate(8, 50, 22)`}>
            {/* Round flat-crowned hat tilted slightly with tiny fabric stem in center */}
            <path d="M24,24 Q24,14 48,14 Q72,14 74,22 C76,27 68,28 50,28 C32,28 24,28 24,24 Z" fill="#C084FC" stroke="#4B2E1D" strokeWidth="2.2" />
            <path d="M49,14 Q48,9 47,10" fill="none" stroke="#A855F7" strokeWidth="2.5" strokeLinecap="round" />
            <path d="M32,24 Q50,27 68,24" fill="none" stroke="#4B2E1D" strokeWidth="1.5" strokeLinecap="round" opacity="0.6" />
          </g>
        );
      case 'headphones':
        return (
          <g id="accessory-focus-buds" transform={transform}>
            {/* Oversized over-ear headphones connected by curved plastic band across the top */}
            <path d="M18,44 C18,14 82,14 82,44" fill="none" stroke="#4B2E1D" strokeWidth="4.5" strokeLinecap="round" />
            <path d="M18,44 C18,14 82,14 82,44" fill="none" stroke="#C7D2FE" strokeWidth="2" strokeLinecap="round" />
            {/* Left cushioning */}
            <rect x="13" y="44" width="8" height="24" rx="4" fill="#818CF8" stroke="#4B2E1D" strokeWidth="2.2" />
            <rect x="19" y="47" width="2" height="18" rx="1" fill="#4F46E5" />
            {/* Right cushioning */}
            <rect x="79" y="44" width="8" height="24" rx="4" fill="#818CF8" stroke="#4B2E1D" strokeWidth="2.2" />
            <rect x="79" y="47" width="2" height="18" rx="1" fill="#4F46E5" />
          </g>
        );
      case 'wizard':
        return (
          <g id="accessory-wisdom-hat" transform={transform}>
            {/* Pointed wizard hat, wrinkled tip, deep velvet purple base with glowing yellow stars */}
            <path d="M14,24 C14,21 86,21 86,24 C86,27 75,29 50,29 C25,29 14,27 14,24 Z" fill="#5B21B6" stroke="#4B2E1D" strokeWidth="2.5" />
            <path d="M28,23 C28,21 34,13 40,11 C42,8 52,2 58,4 C55,8 48,9 47,13 C52,15 62,18 62,23 Z" fill="#4C1D95" stroke="#4B2E1D" strokeWidth="2.2" />
            {/* Glowing yellow stars */}
            <polygon points="36,18 37,20 39,20 37.5,21 38,23 36,22 34,23 34.5,21 33,20 35,20" fill="#FBBF24" />
            <polygon points="46,14 47,15.5 48.5,15.5 47.2,16.5 47.6,18 46,17 44.4,18 44.8,16.5 43.5,15.5 45,15.5" fill="#FBBF24" />
            <polygon points="54,11 54.8,12 55.8,12 55,12.8 55.3,13.8 54,13 52.7,13.8 53,12.8 52.2,12 53.2,12" fill="#FBBF24" />
          </g>
        );
      case 'crown':
        return (
          <g id="accessory-scholar-crown" transform={transform}>
            {/* Chunky gold circular crown with rubies, sapphires, and emeralds */}
            <defs>
              <linearGradient id="crown-gold" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#D97706" />
                <stop offset="25%" stopColor="#F59E0B" />
                <stop offset="50%" stopColor="#FCD34D" />
                <stop offset="75%" stopColor="#F59E0B" />
                <stop offset="100%" stopColor="#D97706" />
              </linearGradient>
            </defs>
            <path d="M25,18 L36,22 L50,14 L64,22 L75,18 L75,24 C75,27 50,30 25,27 Z" fill="url(#crown-gold)" stroke="#4B2E1D" strokeWidth="2.2" />
            {/* Embed gems */}
            {/* Left gem: sapphire (blue) */}
            <circle cx="38" cy="23" r="2.5" fill="#3B82F6" stroke="#4B2E1D" strokeWidth="1" />
            {/* Center gem: ruby (red) */}
            <polygon points="48,23 50,20 52,23 50,26" fill="#EF4444" stroke="#4B2E1D" strokeWidth="1" />
            {/* Right gem: emerald (green) */}
            <polygon points="60,23 62,21 64,23 62,25" fill="#10B981" stroke="#4B2E1D" strokeWidth="1" />
          </g>
        );
      default:
        return null;
    }
  };

  const renderEyewear = () => {
    const activeEyewear = eyewear || accessory;
    if (!activeEyewear || activeEyewear === 'none') return null;

    switch (activeEyewear) {
      case 'round_glasses':
        return (
          <g id="accessory-round-glasses">
            {/* Large chic wire spectacles over the eyes */}
            <circle cx="35" cy="55" r="12" fill="none" stroke="#1E293B" strokeWidth="2.5" />
            <circle cx="65" cy="55" r="12" fill="none" stroke="#1E293B" strokeWidth="2.5" />
            {/* Bridge */}
            <path d="M47,55 Q50,51 53,55" fill="none" stroke="#1E293B" strokeWidth="2.5" strokeLinecap="round" />
            {/* Side bars */}
            <path d="M23,55 H15" stroke="#1E293B" strokeWidth="2" strokeLinecap="round" />
            <path d="M77,55 H85" stroke="#1E293B" strokeWidth="2" strokeLinecap="round" />
          </g>
        );
      case 'star_shades':
        return (
          <g id="accessory-star-shades">
            {/* Star-Shaped Sunglasses */}
            <path d="M 35,42 L 38.5,49 L 46,50 L 40.5,55 L 42.5,62.5 L 35,58.5 L 27.5,62.5 L 29.5,55 L 24,50 L 31.5,49 Z" fill="#F43F5E" fillOpacity="0.85" stroke="#E11D48" strokeWidth="2" />
            <polygon points="34,45 37,50 31,50" fill="#FFFFFF" opacity="0.6" />

            <path d="M 65,42 L 68.5,49 L 76,50 L 70.5,55 L 72.5,62.5 L 65,58.5 L 57.5,62.5 L 59.5,55 L 54,50 L 61.5,49 Z" fill="#F43F5E" fillOpacity="0.85" stroke="#E11D48" strokeWidth="2" />
            <polygon points="64,45 67,50 61,50" fill="#FFFFFF" opacity="0.6" />

            <path d="M46,54 H54" stroke="#F43F5E" strokeWidth="3" strokeLinecap="round" />
          </g>
        );
      case 'rosy_cheeks':
        return (
          <g id="accessory-rosy-cheeks">
            {/* Soft high contrast rosy cheeks */}
            <ellipse cx="23" cy="67" rx="8" ry="5.5" fill="#FDA4AF" opacity="0.85" />
            <ellipse cx="77" cy="67" rx="8" ry="5.5" fill="#FDA4AF" opacity="0.85" />
          </g>
        );
      case 'glasses':
        return (
          <g id="accessory-reading-glasses">
            {/* Round reading glasses with thick amber/tortoiseshell frames */}
            <circle cx="35" cy="55" r="11" fill="none" stroke="#D97706" strokeWidth="3.2" />
            <circle cx="65" cy="55" r="11" fill="none" stroke="#D97706" strokeWidth="3.2" />
            {/* Bridge */}
            <path d="M46,55 Q50,51 54,55" fill="none" stroke="#D97706" strokeWidth="3" strokeLinecap="round" />
            {/* Temple arms */}
            <path d="M24,55 L16,53" stroke="#D97706" strokeWidth="2.2" strokeLinecap="round" />
            <path d="M76,55 L84,53" stroke="#D97706" strokeWidth="2.2" strokeLinecap="round" />
            {/* Lens highlight glares */}
            <path d="M30,50 L34,46" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" opacity="0.6" />
            <path d="M60,50 L64,46" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" opacity="0.6" />
          </g>
        );
      case 'pencil':
        return (
          <g id="accessory-sketch-pencil" transform="translate(18, 30) rotate(-35)">
            {/* Yellow wooden pencil with pink eraser tucked behind companion's ear */}
            <rect x="-3" y="-12" width="6" height="20" fill="#FBBF24" stroke="#4B2E1D" strokeWidth="1.5" />
            <polygon points="-3,-12 3,-12 0,-18" fill="#FDE047" stroke="#4B2E1D" strokeWidth="1.5" />
            <polygon points="-1,-16 1,-16 0,-18" fill="#4B2E1D" />
            <rect x="-3" y="8" width="6" height="3" fill="#94A3B8" stroke="#4B2E1D" strokeWidth="1.2" />
            <rect x="-3" y="11" width="6" height="5" rx="1.2" fill="#FDA4AF" stroke="#4B2E1D" strokeWidth="1.5" />
            <line x1="-1" y1="-12" x2="-1" y2="8" stroke="#D97706" strokeWidth="0.8" />
          </g>
        );
      case 'coffee':
        return (
          <g id="accessory-energy-mug">
            {/* Aromatic ceramic mug on coaster next to companion with animated steam */}
            <ellipse cx="85" cy="100" rx="9" ry="3" fill="#E2E8F0" opacity="0.8" />
            <path d="M78,88 L92,88 Q92,100 85,100 Q78,100 78,88 Z" fill="#0D9488" stroke="#4B2E1D" strokeWidth="1.8" />
            <ellipse cx="85" cy="88" rx="7" ry="2.2" fill="#5EEAD4" stroke="#4B2E1D" strokeWidth="1.5" />
            <ellipse cx="85" cy="88.5" rx="5.5" ry="1.4" fill="#78350F" />
            <path d="M78,91 C73,91 73,97 78,97" fill="none" stroke="#4B2E1D" strokeWidth="1.8" />
            {/* Steam lines */}
            <path d="M82,83 Q84,79 82,75 M85,84 Q87,80 85,76 M88,83 Q90,79 88,75" fill="none" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" opacity="0.8">
              <animate attributeName="opacity" values="0.3;0.9;0.3" dur="2.2s" repeatCount="indefinite" />
            </path>
          </g>
        );
      case 'book':
        return (
          <g id="accessory-old-tome">
            {/* Heavy classic textbook lying flat on floor next to companion */}
            <rect x="6" y="94" width="22" height="6" rx="1.5" fill="#451A03" stroke="#4B2E1D" strokeWidth="1.8" />
            <rect x="7" y="91" width="20" height="4" fill="#FEF9C3" stroke="#4B2E1D" strokeWidth="1.2" />
            <line x1="8" y1="93" x2="26" y2="93" stroke="#EAB308" strokeWidth="0.8" opacity="0.6" />
            <rect x="5" y="89" width="22" height="2" rx="0.5" fill="#78350F" stroke="#4B2E1D" strokeWidth="1.5" />
            <circle cx="16" cy="90" r="1.2" fill="#FBBF24" />
            <path d="M22,92 Q24,96 22,103" fill="none" stroke="#EF4444" strokeWidth="1.8" strokeLinecap="round" />
          </g>
        );
      case 'lamp':
        return (
          <g id="accessory-smart-lamp">
            {/* Articulated desk lamp casting warm study light area onto desk */}
            <ellipse cx="86" cy="100" rx="6" ry="1.8" fill="#64748B" stroke="#4B2E1D" strokeWidth="1.5" />
            <path d="M86,99 L89,88 L83,81" fill="none" stroke="#4B2E1D" strokeWidth="2" strokeLinecap="round" />
            <circle cx="89" cy="88" r="1.5" fill="#94A3B8" stroke="#4B2E1D" strokeWidth="1" />
            <path d="M80,77 L87,83 L83,88 L76,82 Z" fill="#FBBF24" stroke="#4B2E1D" strokeWidth="1.5" />
            {/* Light glow casting */}
            <polygon points="79,84 62,104 74,105 82,87" fill="#FEF08A" opacity="0.3" />
            <polygon points="79,84 65,104 71,104 82,87" fill="#FEF08A" opacity="0.4" />
          </g>
        );
      case 'globe':
        return (
          <g id="accessory-study-globe">
            {/* Small earth globe on wooden stand with continents */}
            <ellipse cx="15" cy="100" rx="6" ry="1.5" fill="#B45309" stroke="#4B2E1D" strokeWidth="1.5" />
            <line x1="15" y1="98" x2="15" y2="100" stroke="#4B2E1D" strokeWidth="2.2" strokeLinecap="round" />
            <path d="M7,88 C7,96 23,96 23,88" fill="none" stroke="#B45309" strokeWidth="1.8" />
            <circle cx="15" cy="88" r="7.5" fill="#A5F3FC" stroke="#4B2E1D" strokeWidth="1.8" />
            <path d="M12,85 Q13,83 15,84 Q16,86 14,88 Z" fill="#4ADE80" />
            <path d="M17,89 Q19,89 18,91 Q16,93 14,92 Z" fill="#4ADE80" />
            <path d="M12,91 Q11,93 11,94 Q13,94 13,92 Z" fill="#4ADE80" />
            <path d="M15,80.5 Q18,88 15,95.5" fill="none" stroke="#4B2E1D" strokeWidth="0.8" opacity="0.3" />
            <path d="M7.5,88 Q15,91 22.5,88" fill="none" stroke="#4B2E1D" strokeWidth="0.8" opacity="0.3" />
          </g>
        );
      case 'star':
        return (
          <g id="accessory-shining-star">
            {/* Glowing shining star floating beside companion */}
            <circle cx="16" cy="40" r="14" fill="#FEF08A" opacity="0.25" />
            <circle cx="16" cy="40" r="8" fill="#FFFFFF" opacity="0.4" />
            <circle cx="8" cy="32" r="1.2" fill="#FEF08A" />
            <circle cx="24" cy="48" r="1.2" fill="#FEF08A" />
            <polygon points="16,33 18,37.5 22.5,37.5 19,40.5 20.5,45 16,42.5 11.5,45 13,40.5 9.5,37.5 14,37.5" fill="#FBBF24" stroke="#4B2E1D" strokeWidth="1.8" />
            <polygon points="16,35 17.2,38 20.2,38 17.8,40 18.8,43 16,41.2 13.2,43 14.2,40 11.8,38 14.8,38" fill="#FFF59D" />
          </g>
        );
      default:
        return null;
    }
  };

  const renderNeckwear = () => {
    const activeNeckwear = neckwear || outfit;
    if (!activeNeckwear || activeNeckwear === 'none') return null;

    switch (activeNeckwear) {
      case 'red_scarf':
        return (
          <g id="accessory-red-scarf">
            {/* Wrapped cozy red winter scarf */}
            <path d="M26,81 C38,87 62,87 74,81 C78,85 75,90 70,92 C58,95 42,95 30,92 C25,90 22,85 26,81 Z" fill="#EF4444" stroke="#4B2E1D" strokeWidth="2" />
            {/* Hanging scarf tail with fringe */}
            <path d="M60,88 C62,106 58,106 58,107" stroke="#EF4444" strokeWidth="6" strokeLinecap="butt" />
            <path d="M67,86 C69,103 65,103 65,104" stroke="#EF4444" strokeWidth="6" strokeLinecap="butt" />
            {/* Fringes */}
            <path d="M55,107 L55,109 M58,107 L58,109 M61,107 L61,109 M62,104 L62,106 M65,104 L65,106 M68,104 L68,106" stroke="#FBBF24" strokeWidth="1.2" />
          </g>
        );
      case 'polka_bowtie':
        return (
          <g id="accessory-polka-bowtie">
            {/* Formal royal blue bowtie with white polka dots */}
            {/* Left wing */}
            <path d="M46,84 L28,74 C26,78 26,88 28,92 Z" fill="#3B82F6" stroke="#4B2E1D" strokeWidth="2" />
            <circle cx="34" cy="80" r="1.8" fill="#FFFFFF" />
            <circle cx="33" cy="86" r="1.8" fill="#FFFFFF" />
            <circle cx="41" cy="83" r="1.2" fill="#FFFFFF" />

            {/* Right wing */}
            <path d="M54,84 L72,74 C74,78 74,88 72,92 Z" fill="#3B82F6" stroke="#4B2E1D" strokeWidth="2" />
            <circle cx="66" cy="80" r="1.8" fill="#FFFFFF" />
            <circle cx="67" cy="86" r="1.8" fill="#FFFFFF" />
            <circle cx="59" cy="83" r="1.2" fill="#FFFFFF" />

            {/* Center knot */}
            <rect x="45" y="79" width="10" height="10" rx="3" fill="#3B82F6" stroke="#4B2E1D" strokeWidth="2" />
            <circle cx="50" cy="84" r="1.8" fill="#FFFFFF" />
          </g>
        );
      case 'tiny_backpack':
        return (
          <g id="accessory-backpack-straps">
            {/* Cute school backpack straps wrapping the shoulders in front */}
            <path d="M25,66 C32,70 26,82 22,86" fill="none" stroke="#D97706" strokeWidth="3" strokeLinecap="round" />
            <path d="M28,68 C35,72 29,84 25,88" fill="none" stroke="#D97706" strokeWidth="3" strokeLinecap="round" opacity="0.6" />
          </g>
        );
      case 'sweatshirt':
        return (
          <g id="accessory-cozy-hoodie">
            {/* Cozy thick hoodie with drawstrings */}
            <path d="M24,80 C18,92 24,106 50,106 C76,106 82,92 76,80 C70,84 50,85 24,80 Z" fill="#93C5FD" stroke="#4B2E1D" strokeWidth="2.2" />
            <path d="M22,78 Q50,90 78,78" fill="none" stroke="#60A5FA" strokeWidth="5.5" strokeLinecap="round" />
            <path d="M22,78 Q50,90 78,78" fill="none" stroke="#4B2E1D" strokeWidth="1.2" strokeLinecap="round" opacity="0.4" />
            <path d="M42,83 L42,95" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />
            <circle cx="42" cy="95" r="2" fill="#E2E8F0" />
            <path d="M58,83 L58,95" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />
            <circle cx="58" cy="95" r="2" fill="#E2E8F0" />
            <path d="M36,94 L64,94 L60,104 L40,104 Z" fill="#60A5FA" stroke="#4B2E1D" strokeWidth="1.8" />
          </g>
        );
      case 'vest':
        return (
          <g id="accessory-safari-vest">
            {/* Safari vest in crisp light khaki with four bulge pockets */}
            <path d="M25,82 C22,94 25,106 50,106 C75,106 78,94 75,82 Z" fill="#E2C9A1" stroke="#4B2E1D" strokeWidth="2.2" />
            <path d="M44,82 L50,92 L56,82 Z" fill="#F8FAFC" stroke="#4B2E1D" strokeWidth="1.8" />
            <line x1="50" y1="92" x2="50" y2="106" stroke="#4B2E1D" strokeWidth="1.8" />
            <path d="M25,82 C22,94 25,106 44,106 L44,82 Z" fill="#D7B882" stroke="#4B2E1D" strokeWidth="1.8" />
            <path d="M75,82 C78,94 75,106 56,106 L56,82 Z" fill="#D7B882" stroke="#4B2E1D" strokeWidth="1.8" />
            {/* Chest pockets */}
            <rect x="28" y="85" width="6" height="6" rx="1.2" fill="#C5A46D" stroke="#4B2E1D" strokeWidth="1.2" />
            <rect x="66" y="85" width="6" height="6" rx="1.2" fill="#C5A46D" stroke="#4B2E1D" strokeWidth="1.2" />
            {/* Lower pockets */}
            <rect x="27" y="94" width="8" height="8" rx="1.5" fill="#C5A46D" stroke="#4B2E1D" strokeWidth="1.2" />
            <rect x="65" y="94" width="8" height="8" rx="1.5" fill="#C5A46D" stroke="#4B2E1D" strokeWidth="1.2" />
            {/* Zipper detail */}
            <rect x="48" y="86" width="4" height="6" rx="1" fill="#94A3B8" stroke="#4B2E1D" strokeWidth="1" />
          </g>
        );
      case 'overall':
        return (
          <g id="accessory-craft-overalls">
            {/* Denim overall bib covers chest, brass buttons and stitched pocket */}
            <path d="M25,82 C22,94 25,106 50,106 C75,106 78,94 75,82 Z" fill="#FFFFFF" stroke="#4B2E1D" strokeWidth="2.2" />
            <path d="M32,86 L68,86 L72,106 L28,106 Z" fill="#4682B4" stroke="#4B2E1D" strokeWidth="2.2" />
            <path d="M26,82 L34,86" stroke="#4B2E1D" strokeWidth="4.5" strokeLinecap="round" />
            <path d="M26,82 L34,86" stroke="#2B5D88" strokeWidth="2.5" strokeLinecap="round" />
            <path d="M74,82 L66,86" stroke="#4B2E1D" strokeWidth="4.5" strokeLinecap="round" />
            <path d="M74,82 L66,86" stroke="#2B5D88" strokeWidth="2.5" strokeLinecap="round" />
            <circle cx="34" cy="88" r="2" fill="#EAB308" stroke="#4B2E1D" strokeWidth="1" />
            <circle cx="66" cy="88" r="2" fill="#EAB308" stroke="#4B2E1D" strokeWidth="1" />
            <path d="M42,91 L58,91 L56,100 L44,100 Z" fill="#2B5D88" stroke="#4B2E1D" strokeWidth="1.8" />
            <path d="M44,93 L56,93 L54,98 L46,98 Z" fill="none" stroke="#FFFFFF" strokeWidth="1.2" strokeDasharray="1.5,1.5" opacity="0.8" />
          </g>
        );
      case 'kimono':
        return (
          <g id="accessory-zen-robe">
            {/* Flowing kimono zen-robe wrapped in a V-shape, earthy tones */}
            <path d="M24,82 C18,94 22,106 50,106 C78,106 82,94 76,82 Z" fill="#A3B899" stroke="#4B2E1D" strokeWidth="2.2" />
            <path d="M24,82 L50,96" stroke="#4B2E1D" strokeWidth="2.5" strokeLinecap="round" />
            <path d="M76,82 L42,101" stroke="#4B2E1D" strokeWidth="2.5" strokeLinecap="round" />
            <rect x="34" y="98" width="32" height="6" rx="1.5" fill="#E6D5B8" stroke="#4B2E1D" strokeWidth="2" />
          </g>
        );
      case 'cape':
        return (
          <g id="accessory-hero-cape">
            {/* Majestic flowing dynamic cape billowing out, neck knot and movement lines */}
            <path d="M28,80 C10,85 4,105 16,108 C32,110 46,102 50,105 C54,102 68,110 84,108 C96,105 90,85 72,80 Z" fill="#DC2626" stroke="#4B2E1D" strokeWidth="2.2" />
            <path d="M16,108 C25,108 30,102 40,103 M60,103 C70,102 75,108 84,108" fill="none" stroke="#B91C1C" strokeWidth="1.5" />
            <circle cx="50" cy="81" r="3" fill="#FBBF24" stroke="#4B2E1D" strokeWidth="1.5" />
            <path d="M46,81 Q50,84 54,81" fill="none" stroke="#4B2E1D" strokeWidth="2" />
            <path d="M22,88 Q14,97 22,102 M78,88 Q86,97 78,102" fill="none" stroke="#F87171" strokeWidth="1.8" strokeLinecap="round" />
          </g>
        );
      case 'suit':
        return (
          <g id="accessory-logic-suit">
            {/* Tailwind blazer over crisp white shirt with necktie */}
            <path d="M25,82 C22,94 25,106 50,106 C75,106 78,94 75,82 Z" fill="#1E293B" stroke="#4B2E1D" strokeWidth="2.2" />
            <polygon points="40,82 50,94 60,82" fill="#FFFFFF" stroke="#4B2E1D" strokeWidth="1.8" />
            <line x1="50" y1="94" x2="50" y2="106" stroke="#E2E8F0" strokeWidth="1.5" />
            <path d="M25,82 L42,94 L44,106" fill="none" stroke="#4B2E1D" strokeWidth="2" strokeLinecap="round" />
            <path d="M75,82 L58,94 L56,106" fill="none" stroke="#4B2E1D" strokeWidth="2" strokeLinecap="round" />
            <polygon points="48,88 52,88 53,98 50,101 47,98" fill="#EF4444" stroke="#4B2E1D" strokeWidth="1" />
            <circle cx="50" cy="89" r="1.8" fill="#B91C1C" />
          </g>
        );
      default:
        return null;
    }
  };

  return (
    <div className={`relative flex items-center justify-center rounded-3xl overflow-hidden ${className}`} style={{ backgroundColor: bg }}>
      <svg viewBox="0 0 100 110" style={{ width: '85%', height: '85%' }}>
        {renderBackpackBody()}
        {renderFeatures()}
        {renderBlush()}
        {renderEyes()}
        {renderMouth()}
        {renderEyewear()}
        {renderNeckwear()}
        {renderHeadwear()}
      </svg>
    </div>
  );
}
