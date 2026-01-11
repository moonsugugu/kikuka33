
import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import type { Problem, FractionObject, UserAnswer, PlayerState } from './types';
import { 
    areEqual, 
    formatFraction,
    generateStage1Problem,
    generateStage2Problem,
    generateStage3Problem,
    isSimplifiedForm,
    randomInt
} from './utils/fractionUtils';

// Let TypeScript know html2canvas exists on the window object
declare var html2canvas: any;

// --- Naming Data ---
const PLAYER_NAMES_BY_LEVEL = {
    1: "슬라임 꿈나무",
    5: "분수 용사 슬라임",
    10: "분수 마스터"
};

const MONSTER_NAMES_BY_STAGE = {
    1: ["빨강 네모 슬라임", "초록 동글 슬라임", "파랑 뿔 슬라임"],
    2: ["주황 마름모 슬라임", "돌 골렘", "불의 정령"],
    3: ["보라 세모 슬라임", "갑옷 슬라임", "마법사 슬라임"],
    4: ["슬라임 킹", "어둠의 기사", "고대 드래곤"],
};

// --- New Visual Effect Components ---
const ATTACK_EFFECTS = [
    // 1. Comic Bam
    <svg key="bam" viewBox="0 0 100 100" className="w-full h-full">
        <path d="M10 10 L40 20 L30 40 L50 50 L40 60 L60 80 L90 90 L70 70 L80 50 L60 40 L90 20 L50 30 Z" fill="#f97316" />
        <text x="50" y="55" textAnchor="middle" fontSize="20" fontWeight="bold" fill="white" className="drop-shadow-lg">BAM!</text>
    </svg>,
    // 2. Slash
    <svg key="slash" viewBox="0 0 100 100" className="w-full h-full">
        <path d="M10 90 Q 50 50, 90 10" stroke="white" strokeWidth="8" fill="none" strokeLinecap="round" />
        <path d="M20 80 Q 50 50, 80 20" stroke="#fef08a" strokeWidth="4" fill="none" strokeLinecap="round" />
    </svg>,
    // 3. Starburst
    <svg key="star" viewBox="0 0 100 100" className="w-full h-full">
        <path d="M50 0 L61 39 L100 39 L69 61 L80 100 L50 75 L20 100 L31 61 L0 39 L39 39 Z" fill="#facc15" />
    </svg>
];

const AttackEffect: React.FC<{show: boolean; type: number}> = ({ show, type }) => (
    <div className={`absolute inset-0 flex items-center justify-center pointer-events-none transition-opacity duration-500 ${show ? 'opacity-100' : 'opacity-0'}`}>
        <div className={`w-48 h-48 transition-transform duration-500 ${show ? 'scale-125' : 'scale-50'}`}>
            {ATTACK_EFFECTS[type]}
        </div>
    </div>
);

const LevelUpAnimation: React.FC<{show: boolean}> = ({ show }) => (
     <div className={`absolute inset-0 flex items-center justify-center pointer-events-none transition-opacity duration-300 ${show ? 'opacity-100 z-50' : 'opacity-0'}`}>
        {show && <div className="absolute inset-0 bg-yellow-300" style={{animation: 'level-up-flash 1.5s ease-out'}}></div>}
        <div className="text-8xl font-black drop-shadow-[0_4px_4px_rgba(0,0,0,0.5)]" style={{ animation: show ? 'level-up-text-effect 1s forwards' : 'none' }}>
            LEVEL UP!
        </div>
    </div>
);

// --- Asset Components (Characters & Monsters) ---

const Character: React.FC<{level: number, attacking: boolean}> = ({ level, attacking }) => {
    const animationClass = attacking ? 'animate-bounce' : '';
    
    // Base color evolves with level tiers
    let bodyColor = "#60a5fa"; // Blue
    if (level >= 5) bodyColor = "#34d399";  // Green
    if (level >= 10) bodyColor = "#facc15"; // Yellow
    if (level >= 15) bodyColor = "#a855f7"; // Purple
    if (level >= 20) bodyColor = "#f59e0b"; // Orange

    return (
        <div className={`w-48 h-48 relative ${animationClass}`}>
            <svg viewBox="-10 -15 120 120" width="100%" height="100%">
                <defs>
                    <radialGradient id="auraGradient" cx="50%" cy="50%" r="50%" fx="50%" fy="50%">
                        <stop offset="0%" style={{ stopColor: 'rgba(255, 235, 59, 0.8)', stopOpacity: 1 }} />
                        <stop offset="100%" style={{ stopColor: 'rgba(255, 235, 59, 0)', stopOpacity: 0 }} />
                    </radialGradient>
                </defs>

                {/* Level 16+: Aura */}
                {level >= 16 && <circle cx="50" cy="50" r="55" fill="url(#auraGradient)" />}

                {/* Level 20+: Cape */}
                {level >= 20 && <path d="M20 50 C 10 90, 90 90, 80 50 L 50 60 Z" fill={level >= 24 ? "#b91c1c" : "#dc2626"} stroke={level >= 24 ? "#fef08a" : "none"} strokeWidth="2" />}

                {/* Base Slime Body */}
                <path d="M50,95 C77.61,95 100,72.61 100,45 C100,17.39 77.61,-5 50,-5 C22.39,-5 0,17.39 0,45 C0,72.61 22.39,95 50,95 Z" fill={bodyColor} />
                
                {/* Eyes & Mouth Expression */}
                <g>
                    <circle cx="35" cy="40" r={level >= 4 ? 6: 5} fill="white" />
                    <circle cx="65" cy="40" r={level >= 4 ? 6: 5} fill="white" />
                    { level >= 2 ?
                        <><path d="M25 32 L 40 38" stroke="white" strokeWidth="4" strokeLinecap="round"/><path d="M75 32 L 60 38" stroke="white" strokeWidth="4" strokeLinecap="round"/></>
                      : null
                    }
                    <path d={level >= 10 ? "M40 60 Q 50 75 60 60" : "M40 60 Q 50 70 60 60"} stroke="white" strokeWidth={level >= 10 ? "5" : "4"} fill="none" />
                </g>

                {/* Level 8+: Shield */}
                {level >= 8 && <ellipse cx="20" cy="55" rx={level >= 11 ? "18" : "15"} ry="22" fill={level >= 11 ? "#71717a" : "#a16207"} stroke="#404040" strokeWidth="2" />}
                {/* Level 17+: Shield Emblem */}
                {level >= 17 && <path d="M20 45 L 15 55 L 20 65 L 25 55 Z" fill="#facc15" stroke="#ca8a04" strokeWidth="1.5" />}

                {/* Level 5+: Weapon */}
                <g transform="translate(85, 40) rotate(25)">
                   {level >= 5 && level < 7 && <rect x="-5" y="0" width="10" height="35" fill="#a16207" rx="3" />}
                   {level >= 7 && level < 9 && <><path d="M0 0 L 5 25 L -5 25 Z" fill="#d1d5db" /><rect x="-2" y="25" width="4" height="8" fill="#a16207" /></>}
                   {level >= 9 && level < 15 && <><rect x="-4" y="0" width="8" height="30" fill="#d1d5db" rx="2" /><rect x="-10" y="25" width="20" height="6" fill="#9ca3af" rx="2" /></>}
                   {level >= 15 && level < 18 && <><rect x="-4" y="0" width="8" height="35" fill="#93c5fd" rx="2" stroke="#2563eb" strokeWidth="1" /><rect x="-12" y="30" width="24" height="7" fill="#60a5fa" rx="2" /></>}
                   {level >= 18 && level < 23 && <><rect x="-5" y="0" width="10" height="45" fill="#e5e7eb" rx="2.5" /><rect x="-15" y="40" width="30" height="8" fill="#9ca3af" rx="2" /></>}
                   {level >= 23 && <><rect x="-5" y="0" width="10" height="45" fill="#fca5a5" rx="2.5" stroke="#ef4444" strokeWidth="1" /><rect x="-15" y="40" width="30" height="8" fill="#b91c1c" rx="2" /></>}
                </g>

                {/* Level 3+: Headgear */}
                {level >= 3 && level < 6 && <rect x="25" y="15" width="50" height="8" fill="#dc2626" rx="4" transform="rotate(-10 50 15)" />}
                {level >= 6 && level < 10 && <path d="M20 25 C 20 10, 80 10, 80 25 L 70 25 C 70 15, 30 15, 30 25 Z" fill="#a16207" />}
                {level >= 10 && level < 14 && <path d="M15 30 C 15 5, 85 5, 85 30 L 80 30 A 30 25 0 0 0 20 30 Z" fill="#9ca3af" stroke="#52525b" strokeWidth="1.5" />}
                {level >= 14 && level < 18 && <path d="M15 30 C 15 5, 85 5, 85 30 L 80 30 A 30 25 0 0 0 20 30 Z" fill="#71717a" stroke="#404040" strokeWidth="1.5"><animate attributeName="fill" values="#71717a;#a1a1aa;#71717a" dur="2s" repeatCount="indefinite"/></path>}
                {level >= 18 && level < 21 && <path d="M15 30 C 15 5, 85 5, 85 30 L 80 30 A 30 25 0 0 0 20 30 Z" fill="#eab308" stroke="#a16207" strokeWidth="1.5" />}
                {level >= 21 && level < 25 && <path d="M15 25 L 25 5 L 40 20 L 50 0 L 60 20 L 75 5 L 85 25 Z" fill="#eab308" stroke="#a16207" strokeWidth="2" />}
                {level >= 25 && <path d="M15 25 L 25 5 L 40 20 L 50 0 L 60 20 L 75 5 L 85 25 Z" fill="#fcd34d" stroke="#f59e0b" strokeWidth="2" />}
                
                {/* Level 13+: Pauldrons */}
                {level >= 13 && <>
                  <path d="M0 40 C 10 25, 30 25, 30 45 Z" fill={level >= 19 ? "#eab308" : "#9ca3af"} stroke="#404040" strokeWidth="1.5"/>
                  <path d="M100 40 C 90 25, 70 25, 70 45 Z" fill={level >= 19 ? "#eab308" : "#9ca3af"} stroke="#404040" strokeWidth="1.5"/>
                </>}
            </svg>
        </div>
    );
}

const MONSTER_DESIGNS = {
    1: [
        // Red Square Slime (Original)
        <svg key="s1-1" viewBox="0 0 100 100"><rect x="10" y="10" width="80" height="80" rx="15" fill="#fca5a5"></rect><rect x="30" y="30" width="15" height="25" fill="white"></rect><rect x="55" y="30" width="15" height="25" fill="white"></rect><rect x="25" y="65" width="50" height="10" fill="white" rx="5"></rect></svg>,
        // Green Gooey Slime
        <svg key="s1-2" viewBox="0 0 100 100"><path d="M50 90 C 20 90, 10 70, 10 50 C 10 20, 30 10, 50 10 C 70 10, 90 20, 90 50 C 90 70, 80 90, 50 90 Z" fill="#a7f3d0"></path><path d="M50 90 C 55 85, 60 85, 65 90 C 60 95, 55 95, 50 90 Z" fill="#bef264"></path><circle cx="40" cy="50" r="7" fill="black"></circle><circle cx="60" cy="50" r="7" fill="black"></circle><path d="M40 65 Q 50 75, 60 65" stroke="black" strokeWidth="3" fill="none"></path></svg>,
        // Blue Horned Slime
        <svg key="s1-3" viewBox="0 0 100 100"><path d="M20 80 C 10 40, 90 40, 80 80 Z" fill="#93c5fd"></path><path d="M30 35 L 20 20 L 40 30 Z" fill="#60a5fa"></path><path d="M70 35 L 80 20 L 60 30 Z" fill="#60a5fa"></path><rect x="35" y="50" width="30" height="15" fill="#2563eb" rx="5"></rect></svg>,
    ],
    2: [
         // Orange Diamond Slime (Original)
        <svg key="s2-1" viewBox="0 0 100 100"><path d="M50 10 L 90 50 L 50 90 L 10 50 Z" fill="#fdba74"></path><circle cx="40" cy="50" r="8" fill="white"></circle><circle cx="60" cy="50" r="8" fill="white"></circle><path d="M40 65 L 60 65" stroke="white" strokeWidth="4"></path></svg>,
        // Rocky Golem
        <svg key="s2-2" viewBox="0 0 100 100"><path d="M10 85 L 30 50 L 50 90 L 70 50 L 90 85 Z" fill="#a1a1aa"></path><path d="M30 50 L 40 20 L 60 20 L 70 50 Z" fill="#71717a"></path><rect x="45" y="30" width="10" height="10" fill="#ef4444"></rect></svg>,
        // Fiery Spirit
        <svg key="s2-3" viewBox="0 0 100 100"><path d="M50 90 C 20 70, 30 30, 50 10 C 70 30, 80 70, 50 90" fill="url(#fireGradient)"><animateTransform attributeName="transform" type="translate" values="0 0; 0 -5; 0 0" dur="1s" repeatCount="indefinite"/></path><defs><radialGradient id="fireGradient"><stop offset="0%" stopColor="#fef08a"/><stop offset="100%" stopColor="#f97316"/></radialGradient></defs><circle cx="45" cy="50" r="4" fill="white"></circle><circle cx="55" cy="50" r="4" fill="white"></circle></svg>
    ],
    3: [
        // Purple Triangle Slime (Original)
        <svg key="s3-1" viewBox="0 0 100 100"><path d="M20,80 L50,20 L80,80 Z" fill="#818cf8"></path><circle cx="50" cy="50" r="10" fill="white"></circle><path d="M40,20 L30,10" stroke="#a78bfa" strokeWidth="5"></path><path d="M60,20 L70,10" stroke="#a78bfa" strokeWidth="5"></path></svg>,
        // Armored Knight Slime
        <svg key="s3-2" viewBox="0 0 100 100"><path d="M50,95 C77.61,95 100,72.61 100,45 C100,17.39 77.61,-5 50,-5 C22.39,-5 0,17.39 0,45 C0,72.61 22.39,95 50,95 Z" fill="#c4b5fd"></path><path d="M20 30 H 80 V 50 H 20 Z" fill="#7e22ce"></path><rect x="47" y="35" width="6" height="10" fill="#4c1d95"></rect></svg>,
        // Mage Slime
        <svg key="s3-3" viewBox="0 0 100 100"><path d="M50,95 C77.61,95 100,72.61 100,45 C100,17.39 77.61,-5 50,-5 C22.39,-5 0,17.39 0,45 C0,72.61 22.39,95 50,95 Z" fill="#a78bfa"></path><path d="M50 0 L 10 30 H 90 Z" fill="#7c3aed"></path><path d="M45 10 L 55 10 L 50 20 Z" fill="#facc15"></path><circle cx="40" cy="50" r="6" fill="#fef08a"></circle><circle cx="60" cy="50" r="6" fill="#fef08a"></circle></svg>
    ],
    4: [
        // Winged Slime King (based on original)
        <svg key="s4-1" viewBox="0 0 100 100"><path d="M50,100 C83.14,100 110,73.14 110,40 C110,6.86 83.14,-20 50,-20 C16.86,-20 -10,6.86 -10,40 C-10,73.14 16.86,100 50,100 Z" fill="#c084fd"></path><path d="M5,40 C20,10 40,10 45,40 C40,35 20,35 5,40" fill="#a855f7"></path><path d="M95,40 C80,10 60,10 55,40 C60,35 80,35 95,40" fill="#a855f7"></path><path d="M25 25 L 40 20 L 50 0 L 60 20 L 75 25 Z" fill="#facc15" stroke="#f59e0b" strokeWidth="2"></path><circle cx="40" cy="50" r="6" fill="white"></circle><circle cx="60" cy="50" r="6" fill="white"></circle><path d="M40 65 Q 50 75, 60 65" stroke="white" strokeWidth="4" fill="none"></path></svg>,
        // Dark Knight
        <svg key="s4-2" viewBox="0 0 100 100"><g transform="translate(0, 5)"><path d="M50,95 C77.61,95 100,72.61 100,45 C100,17.39 77.61,-5 50,-5 C22.39,-5 0,17.39 0,45 C0,72.61 22.39,95 50,95 Z" fill="#404040"></path><path d="M10 30 H 90 V 55 H 10 Z" fill="#171717"></path><path d="M45 40 H 55 V 50 H 45 Z" fill="#dc2626"></path><path d="M-5 40 L 10 20 L 20 45 Z" fill="#52525b"></path><path d="M105 40 L 90 20 L 80 45 Z" fill="#52525b"></path><g transform="translate(90, 45) rotate(35)"><rect x="-5" y="0" width="10" height="50" fill="#7f1d1d" rx="3" stroke="#dc2626" strokeWidth="1.5" /><rect x="-15" y="45" width="30" height="8" fill="#450a0a" rx="2" /></g></g></svg>,
        // Ancient Dragon
        <svg key="s4-3" viewBox="0 0 100 100"><g transform="scale(0.9) translate(5, 10)"><path d="M60 90 C 20 90, 10 20, 40 10 L 50 30 L 60 10 C 90 20, 80 90, 40 90" fill="#166534"></path><path d="M10 50 C 0 30, 20 20, 30 40 Z" fill="#14532d"></path><path d="M90 50 C 100 30, 80 20, 70 40 Z" fill="#14532d"></path><path d="M40 10 L 30 0 L 45 5 Z" fill="#b91c1c"></path><path d="M60 10 L 70 0 L 55 5 Z" fill="#b91c1c"></path><path d="M20 80 C 10 70, 15 60, 25 60" stroke="#15803d" strokeWidth="5" fill="none"></path><rect x="45" y="40" width="10" height="15" fill="#fde047"></rect></g></svg>
    ]
};


const Monster: React.FC<{ stage: number; monsterType: number, damaged: boolean }> = ({ stage, monsterType, damaged }) => {
    const stageDesigns = MONSTER_DESIGNS[stage as keyof typeof MONSTER_DESIGNS] || MONSTER_DESIGNS[1];
    const monsterSvg = stageDesigns[monsterType] || stageDesigns[0];
    const animationClass = damaged ? 'animate-ping opacity-50' : '';
    return <div className={`w-48 h-48 relative ${animationClass}`}>{monsterSvg}</div>;
};

// --- UI Components ---
const ProgressBar: React.FC<{ value: number; max: number; color: string; label: string }> = ({ value, max, color, label }) => (
    <div className="w-full bg-gray-700 rounded-full h-6 border-2 border-gray-500 overflow-hidden shadow-inner">
        <div 
            className={`${color} h-full rounded-full transition-all duration-500 ease-out flex items-center justify-center text-sm font-bold text-white text-shadow-sm`}
            style={{ width: `${Math.max(0, (value / max) * 100)}%` }}
        >
           {label}: {value} / {max}
        </div>
    </div>
);

const FractionInput: React.FC<{ 
    answer: UserAnswer, 
    onAnswerChange: (part: keyof UserAnswer, value: string) => void,
    isMixed: boolean,
    onSubmit: () => void,
}> = ({ answer, onAnswerChange, isMixed, onSubmit }) => {
    const wholeRef = useRef<HTMLInputElement>(null);
    const numRef = useRef<HTMLInputElement>(null);
    const denRef = useRef<HTMLInputElement>(null);

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, nextFieldRef?: React.RefObject<HTMLInputElement>) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            if (nextFieldRef?.current) {
                nextFieldRef.current.focus();
            } else {
                onSubmit();
            }
        }
    };
    
    return (
        <div className="flex items-center justify-center space-x-2 text-5xl">
            {isMixed && (
                <input
                    ref={wholeRef}
                    type="number"
                    value={answer.whole}
                    onChange={(e) => onAnswerChange('whole', e.target.value)}
                    onKeyDown={(e) => handleKeyDown(e, numRef)}
                    className="w-24 h-24 bg-white/20 rounded-lg text-center font-bold text-white focus:outline-none focus:ring-4 focus:ring-yellow-400"
                    aria-label="Whole number"
                />
            )}
            <div className="flex flex-col items-center">
                <input
                    ref={numRef}
                    type="number"
                    value={answer.numerator}
                    onChange={(e) => onAnswerChange('numerator', e.target.value)}
                    onKeyDown={(e) => handleKeyDown(e, denRef)}
                    className="w-24 h-24 bg-white/20 rounded-lg text-center font-bold text-white focus:outline-none focus:ring-4 focus:ring-yellow-400"
                    aria-label="Numerator"
                />
                <div className="w-28 h-1.5 bg-white my-2 rounded-full"></div>
                <input
                    ref={denRef}
                    type="number"
                    value={answer.denominator}
                    onChange={(e) => onAnswerChange('denominator', e.target.value)}
                    onKeyDown={(e) => handleKeyDown(e)}
                    className="w-24 h-24 bg-white/20 rounded-lg text-center font-bold text-white focus:outline-none focus:ring-4 focus:ring-yellow-400"
                    aria-label="Denominator"
                />
            </div>
        </div>
    );
};

const FractionDisplay: React.FC<{ fraction: FractionObject }> = ({ fraction }) => {
    const improper = {
        numerator: fraction.whole * fraction.denominator + fraction.numerator,
        denominator: fraction.denominator
    };

    if (fraction.whole > 0 && fraction.numerator > 0) { // Mixed number
        return (
            <div className="flex items-center text-6xl text-white space-x-3">
                <span className="font-bold">{fraction.whole}</span>
                <div className="flex flex-col items-center">
                    <span className="font-bold">{fraction.numerator}</span>
                    <div className="w-16 h-1 bg-white my-1 rounded-full"></div>
                    <span className="font-bold">{fraction.denominator}</span>
                </div>
            </div>
        );
    } else if (fraction.whole > 0 && fraction.numerator === 0) { // Natural number
        return <span className="text-6xl font-bold text-white">{fraction.whole}</span>;
    } else { // Proper fraction
        return (
             <div className="flex flex-col items-center text-6xl text-white">
                <span className="font-bold">{fraction.numerator}</span>
                <div className="w-16 h-1 bg-white my-1 rounded-full"></div>
                <span className="font-bold">{fraction.denominator}</span>
            </div>
        )
    }
};

// --- Main App Component ---
export default function App() {
    const [gameState, setGameState] = useState<'start' | 'playing' | 'gameover' | 'cleared'>('start');
    const [player, setPlayer] = useState<PlayerState>({ level: 1, xp: 0, xpToNextLevel: 10, hp: 100, maxHp: 100 });
    const [currentProblem, setCurrentProblem] = useState<Problem | null>(null);
    const [userAnswer, setUserAnswer] = useState<UserAnswer>({ whole: '', numerator: '', denominator: '' });
    const [feedback, setFeedback] = useState<'correct' | 'incorrect' | 'half_correct' | ''>('');
    const [shake, setShake] = useState(false);
    const [attack, setAttack] = useState(false);
    const [attackType, setAttackType] = useState(0);
    const [monsterDamaged, setMonsterDamaged] = useState(false);
    const [showLevelUp, setShowLevelUp] = useState(false);
    const [monsterName, setMonsterName] = useState('');

    const bgmRef = useRef<HTMLAudioElement>(null);
    const [isMuted, setIsMuted] = useState(false);
    
    const playSfx = useCallback((sound: 'correct' | 'incorrect' | 'attack' | 'level-up') => {
        if (isMuted) return;
        const sfxUrls = {
            'correct': 'https://cdn.jsdelivr.net/gh/webdevcody/code-racer/assets/audio/checkpoint.mp3',
            'incorrect': 'https://cdn.jsdelivr.net/gh/webdevcody/code-racer/assets/audio/error.mp3',
            'attack': 'https://cdn.jsdelivr.net/gh/k-devel/public-assets/assets/sounds/sword-hit.mp3',
            'level-up': 'https://cdn.jsdelivr.net/gh/k-devel/public-assets/assets/sounds/level-up.mp3',
        };
        const audio = new Audio(sfxUrls[sound]);
        audio.play().catch(e => console.error(`SFX play for "${sound}" failed:`, e));
    }, [isMuted]);

    const getPlayerName = (level: number): string => {
        let name = PLAYER_NAMES_BY_LEVEL[1];
        if (level >= 10) name = PLAYER_NAMES_BY_LEVEL[10];
        else if (level >= 5) name = PLAYER_NAMES_BY_LEVEL[5];
        return name;
    }

    const getXpForNextLevel = (level: number): number => {
        if (level < 2) return 10; // 1 problems
        if (level < 4) return 20; // 2 problems
        if (level < 6) return 30; // 3 problems
        if (level < 9) return 50; // 5 problems
        return 50; // 5 problems for level 9 to 10
    };

    const generateProblem = useCallback((playerLevel: number): Problem => {
        let stage: number;
        let problemGenerator: () => Omit<Problem, 'stage' | 'monsterHp' | 'monsterType'>;
        let monsterHp: number;

        if (playerLevel <= 2) {
            stage = 1;
            problemGenerator = generateStage1Problem;
            monsterHp = 30 + randomInt(-5, 5);
        } else if (playerLevel <= 5) {
            stage = 2;
            problemGenerator = generateStage2Problem;
            monsterHp = 50 + randomInt(-10, 10);
        } else if (playerLevel <= 8) {
            stage = 3;
            problemGenerator = generateStage3Problem;
            monsterHp = 80 + randomInt(-15, 15);
        } else {
            stage = 4;
            // For level 9 and 10, mix it up
            const rand = Math.random();
            if (rand < 0.33) problemGenerator = generateStage1Problem;
            else if (rand < 0.66) problemGenerator = generateStage2Problem;
            else problemGenerator = generateStage3Problem;
            monsterHp = 120 + randomInt(-20, 20);
        }

        const monsterType = randomInt(0, MONSTER_DESIGNS[stage as keyof typeof MONSTER_DESIGNS].length - 1);
        const stageMonsters = MONSTER_NAMES_BY_STAGE[stage as keyof typeof MONSTER_NAMES_BY_STAGE];
        setMonsterName(stageMonsters[monsterType] || '몬스터');

        return {
            ...problemGenerator(),
            stage,
            monsterType,
            monsterHp
        };
    }, []);
    
    const startGame = useCallback(() => {
        const newProblem = generateProblem(1);
        setCurrentProblem(newProblem);
        setPlayer({
            level: 1,
            xp: 0,
            xpToNextLevel: getXpForNextLevel(1),
            hp: 100,
            maxHp: 100
        });
        setGameState('playing');
        if (bgmRef.current) {
            bgmRef.current.volume = 0.3;
            bgmRef.current.play().catch(e => console.error("BGM play failed:", e));
        }
    }, [generateProblem]);

    const nextProblem = useCallback((p: PlayerState) => {
        if (p.level >= 10) {
            setGameState('cleared');
            return;
        }
        const newProblem = generateProblem(p.level);
        setCurrentProblem(newProblem);
        setUserAnswer({ whole: '', numerator: '', denominator: '' });
        setFeedback('');
    }, [generateProblem]);
    
    const handleSubmit = () => {
        if (!currentProblem) return;

        const answerObject: FractionObject = {
            whole: parseInt(userAnswer.whole) || 0,
            numerator: parseInt(userAnswer.numerator) || 0,
            denominator: parseInt(userAnswer.denominator) || 1
        };

        if (areEqual(answerObject, currentProblem.solution)) {
            const isAnswerSimplified = isSimplifiedForm(answerObject);
            const xpGained = isAnswerSimplified ? 10 : 5;

            setFeedback(isAnswerSimplified ? 'correct' : 'half_correct');
            playSfx('correct');
            
            setTimeout(() => {
                setAttack(true);
                setAttackType(randomInt(0, ATTACK_EFFECTS.length - 1));
                playSfx('attack');
            }, 500);
            setTimeout(() => setMonsterDamaged(true), 600);
            
            setTimeout(() => {
                setAttack(false);
                setMonsterDamaged(false);
                
                let newPlayerState = { ...player };
                newPlayerState.xp += xpGained; 

                while (newPlayerState.xp >= newPlayerState.xpToNextLevel) {
                    newPlayerState.level += 1;
                    newPlayerState.xp -= newPlayerState.xpToNextLevel;
                    newPlayerState.xpToNextLevel = getXpForNextLevel(newPlayerState.level);
                    newPlayerState.maxHp += 10;
                    newPlayerState.hp = newPlayerState.maxHp;
                    setShowLevelUp(true);
                    playSfx('level-up');
                    setTimeout(() => setShowLevelUp(false), 2000);
                }
                
                setPlayer(newPlayerState);
                nextProblem(newPlayerState);

            }, 1500); // Wait for attack animation to finish

        } else {
            setFeedback('incorrect');
            playSfx('incorrect');
            setShake(true);
            const damage = randomInt(5, 15);
            setPlayer(p => {
                const newHp = p.hp - damage;
                if (newHp <= 0) {
                    setGameState('gameover');
                    return { ...p, hp: 0 };
                }
                return { ...p, hp: newHp };
            });
            setTimeout(() => setShake(false), 400);
        }
    };
    
    const handleCapture = () => {
        const element = document.getElementById('root');
        if (element) {
            html2canvas(element, { 
              backgroundColor: null, // Transparent background
              useCORS: true // For loading external images/assets
            }).then((canvas: any) => {
                const link = document.createElement('a');
                link.download = `분수-마스터-레벨${player.level}.png`;
                link.href = canvas.toDataURL('image/png');
                link.click();
            });
        }
    };

    const toggleMute = () => {
        setIsMuted(prev => {
            const newMuted = !prev;
            if (bgmRef.current) {
                bgmRef.current.muted = newMuted;
            }
            return newMuted;
        });
    };
    
    useEffect(() => {
        if (gameState === 'playing' && bgmRef.current && bgmRef.current.paused) {
            bgmRef.current.play().catch(e => console.error("BGM replay failed:", e));
        }
    }, [gameState]);


    const renderGameContent = () => {
        switch (gameState) {
            case 'start':
                return (
                    <div className="text-center text-white">
                        <h1 className="text-6xl md:text-8xl font-black mb-4 drop-shadow-lg">분수 팡팡 곱셈 마스터</h1>
                        <p className="text-2xl md:text-3xl mb-8">슬라임 용사와 함께 분수 곱셈을 마스터하세요!</p>
                        <button onClick={startGame} className="bg-yellow-500 text-slate-900 font-bold text-3xl py-4 px-10 rounded-full shadow-lg transition-transform transform hover:scale-110">
                            게임 시작
                        </button>
                    </div>
                );
            case 'gameover':
                 return (
                    <div className="text-center text-white bg-black/50 p-10 rounded-2xl">
                        <h2 className="text-7xl font-black text-red-500 mb-4">게임 오버</h2>
                        <p className="text-3xl mb-8">용사님이 쓰러졌습니다! 다시 도전해보세요.</p>
                        <p className="text-2xl mb-8">최종 레벨: {player.level}</p>
                        <button onClick={startGame} className="bg-yellow-500 text-slate-900 font-bold text-3xl py-4 px-10 rounded-full shadow-lg transition-transform transform hover:scale-110">
                            다시 시작
                        </button>
                    </div>
                );
             case 'cleared':
                 return (
                    <div className="text-center text-white bg-gradient-to-br from-blue-500 to-purple-600 p-10 rounded-2xl shadow-2xl border-4 border-yellow-300">
                        <h2 className="text-7xl font-black text-yellow-300 mb-4 animate-pulse">게임 클리어!</h2>
                        <p className="text-3xl mb-2">축하합니다! 분수 곱셈 마스터가 되셨습니다!</p>
                        <p className="text-2xl mb-8">최종 레벨: {player.level}</p>
                        <div className="flex justify-center space-x-4">
                            <button onClick={startGame} className="bg-green-500 text-white font-bold text-2xl py-3 px-8 rounded-full shadow-lg transition-transform transform hover:scale-110">
                                다시 플레이
                            </button>
                            <button onClick={handleCapture} className="bg-blue-500 text-white font-bold text-2xl py-3 px-8 rounded-full shadow-lg transition-transform transform hover:scale-110">
                                결과 저장
                            </button>
                        </div>
                    </div>
                );
            case 'playing':
                if (!currentProblem) return <div>Loading...</div>;
                 return (
                    <div className="w-full max-w-7xl mx-auto flex flex-col items-center p-4 space-y-4">
                        {/* Battle Scene */}
                        <div className="w-full flex justify-around items-end mb-4 relative">
                           {/* Player Area */}
                           <div className="flex flex-col items-center space-y-2 w-1/3">
                                <h3 className="text-2xl font-bold text-white drop-shadow-md">{getPlayerName(player.level)} (Lv. {player.level})</h3>
                                <Character level={player.level} attacking={attack} />
                                <div className="w-full max-w-xs">
                                    <ProgressBar value={player.hp} max={player.maxHp} color="bg-green-500" label="HP" />
                                    <ProgressBar value={player.xp} max={player.xpToNextLevel} color="bg-blue-500" label="XP" />
                                </div>
                            </div>
                           
                           <div className="text-7xl font-bold text-white drop-shadow-md">VS</div>

                           {/* Monster Area */}
                           <div className="flex flex-col items-center space-y-2 w-1/3">
                               <h3 className="text-2xl font-bold text-white drop-shadow-md">{monsterName}</h3>
                               <Monster stage={currentProblem.stage} monsterType={currentProblem.monsterType} damaged={monsterDamaged}/>
                               <div className="w-full max-w-xs">
                                  <ProgressBar value={currentProblem.monsterHp} max={currentProblem.monsterHp} color="bg-red-500" label="HP" />
                               </div>
                           </div>
                           <AttackEffect show={attack} type={attackType} />
                           <LevelUpAnimation show={showLevelUp} />
                        </div>

                        {/* Question Area */}
                        <div className="w-full bg-slate-800/50 p-6 rounded-2xl border-4 border-slate-600 shadow-lg">
                            <div className="flex items-center justify-center space-x-6 text-white text-6xl font-bold mb-6">
                                <FractionDisplay fraction={currentProblem.operands[0]} />
                                <span>{currentProblem.operator}</span>
                                <FractionDisplay fraction={currentProblem.operands[1]} />
                                <span>=</span>
                                <FractionInput 
                                    answer={userAnswer}
                                    onAnswerChange={(part, value) => setUserAnswer(prev => ({...prev, [part]: value}))}
                                    isMixed={currentProblem.solution.whole > 0}
                                    onSubmit={handleSubmit}
                                />
                            </div>
                        </div>

                        {/* Control Area */}
                        <div className="flex space-x-4">
                            <button onClick={handleSubmit} className="bg-green-600 hover:bg-green-500 text-white font-bold py-4 px-12 rounded-lg text-2xl transition-transform transform hover:scale-105 shadow-md">
                                정답 확인
                            </button>
                        </div>
                        {feedback && (
                            <p className={`text-3xl font-bold mt-2 ${
                                feedback === 'correct' ? 'text-green-400' :
                                feedback === 'half_correct' ? 'text-yellow-400' : 'text-red-400'
                            }`}>
                                {feedback === 'correct' && '정답입니다!'}
                                {feedback === 'half_correct' && '정답! 약분이 필요해요! (경험치 50% 획득)'}
                                {feedback === 'incorrect' && '오답입니다! 다시 시도해보세요.'}
                            </p>
                        )}
                    </div>
                 );
        }
    };

    return (
        <main className={`min-h-screen bg-gradient-to-b from-slate-900 to-indigo-900 flex items-center justify-center p-4 transition-transform duration-300 ${shake ? 'shake-animation' : ''}`}>
             <audio ref={bgmRef} src="https://cdn.jsdelivr.net/gh/k-devel/public-assets/assets/sounds/fantasy-bgm.mp3" loop />
            <button onClick={toggleMute} className="absolute top-4 right-4 text-white text-3xl z-50">
                {isMuted ? '🔇' : '🔊'}
            </button>
            {renderGameContent()}
        </main>
    );
}