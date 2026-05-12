import { useState, useEffect, useRef, useCallback } from "react";
import { Analytics } from "@vercel/analytics/react";

const HOLES = 9;

const playSound = (type) => {
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    const audioCtx = new AudioContext();
    const oscillator = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(audioCtx.destination);

    if (type === 'hit') {
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(800, audioCtx.currentTime);
      oscillator.frequency.exponentialRampToValueAtTime(300, audioCtx.currentTime + 0.1);
      gainNode.gain.setValueAtTime(1, audioCtx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.1);
      oscillator.start();
      oscillator.stop(audioCtx.currentTime + 0.1);
    } else if (type === 'happy') {
      // Simulate a series of claps using noise-like bursts
      for (let i = 0; i < 4; i++) {
        const time = audioCtx.currentTime + i * 0.2;
        const bufferSize = audioCtx.sampleRate * 0.1;
        const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let j = 0; j < bufferSize; j++) { data[j] = Math.random() * 2 - 1; }
        
        const noise = audioCtx.createBufferSource();
        noise.buffer = buffer;
        
        const filter = audioCtx.createBiquadFilter();
        filter.type = 'highpass';
        filter.frequency.setValueAtTime(1000, time);
        
        const g = audioCtx.createGain();
        g.gain.setValueAtTime(0.5, time);
        g.gain.exponentialRampToValueAtTime(0.01, time + 0.1);
        
        noise.connect(filter);
        filter.connect(g);
        g.connect(audioCtx.destination);
        noise.start(time);
        noise.stop(time + 0.1);
      }
    } else if (type === 'sad') {
      oscillator.type = 'sawtooth';
      oscillator.frequency.setValueAtTime(400, audioCtx.currentTime);
      oscillator.frequency.exponentialRampToValueAtTime(100, audioCtx.currentTime + 0.6);
      gainNode.gain.setValueAtTime(0.4, audioCtx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.7);
      oscillator.start();
      oscillator.stop(audioCtx.currentTime + 0.7);
    } else if (type === 'miss') {
      oscillator.type = 'triangle';
      oscillator.frequency.setValueAtTime(150, audioCtx.currentTime);
      oscillator.frequency.exponentialRampToValueAtTime(80, audioCtx.currentTime + 0.15);
      gainNode.gain.setValueAtTime(0.5, audioCtx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.15);
      oscillator.start();
      oscillator.stop(audioCtx.currentTime + 0.15);
    } else if (type === 'tick') {
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(800, audioCtx.currentTime);
      gainNode.gain.setValueAtTime(0.2, audioCtx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.05);
      oscillator.start();
      oscillator.stop(audioCtx.currentTime + 0.05);
    }
  } catch (e) {
    console.error("Audio play failed", e);
  }
};

const INITIAL_SPEED = 1000;
const MIN_SPEED = 300;
const LEVEL_TIME = 15; // Seconds per level
const SCORE_TARGET = (level) => 5 + (level * 3); // Score needed to progress

const Mole = ({ state }) => {
  const isHidden = state === 'hidden';
  const isHit = state === 'hit';
  let translateY = isHidden ? 70 : isHit ? 10 : 0;
  return (
    <svg width="100%" height="auto" viewBox="0 0 100 100" style={{ 
      transform: `translateY(${translateY}px)`, 
      transition: isHidden ? 'transform 0.15s ease-in' : 'transform 0.1s cubic-bezier(0.34,1.4,0.64,1)', 
      overflow: 'visible' 
    }}>
      <path d="M15 100 C 15 10, 85 10, 85 100 Z" fill="#2B2D31" />
      <ellipse cx="50" cy="60" rx="16" ry="12" fill="#8B5A2B" />
      <ellipse cx="50" cy="55" rx="5" ry="3" fill="#111" />
      {isHit ? (
        <g stroke="#FAD02C" strokeWidth="4" strokeLinecap="round">
          <path d="M 26 44 L 38 50 L 26 56" fill="none" />
          <path d="M 74 44 L 62 50 L 74 56" fill="none" />
        </g>
      ) : (
        <g fill="#111">
          <circle cx="34" cy="46" r="5" />
          <circle cx="66" cy="46" r="5" />
          <circle cx="32" cy="44" r="2" fill="#FFF" />
          <circle cx="64" cy="44" r="2" fill="#FFF" />
        </g>
      )}
      <g fill="#FFF">
        <path d="M 20 85 C 20 75, 30 75, 30 85 Z" />
        <path d="M 70 85 C 70 75, 80 75, 80 85 Z" />
      </g>
      {isHit && (
        <g fill="#FAD02C">
          <polygon points="20,0 23,8 31,10 25,15 27,23 20,19 13,23 15,15 9,10 17,8" />
          <polygon points="80,0 83,8 91,10 85,15 87,23 80,19 73,23 75,15 69,10 77,8" transform="scale(0.8) translate(20, 10)" />
        </g>
      )}
    </svg>
  );
};

const HoleBack = () => (
  <svg width="100%" height="auto" viewBox="0 0 120 60" style={{ position: 'absolute', bottom: -5, zIndex: 1 }}>
    <path d="M 5 30 C 5 0, 115 0, 115 30 C 115 60, 5 60, 5 30 Z" fill="#4A2A14" />
    <path d="M 10 32 C 10 7, 110 7, 110 32 C 110 57, 10 57, 10 32 Z" fill="#3E2312" />
    <path d="M 15 34 C 15 14, 105 14, 105 34 C 105 54, 15 54, 15 34 Z" fill="#1A0A00" />
  </svg>
);

const HoleFront = () => (
  <svg width="100%" height="auto" viewBox="0 0 120 60" style={{ position: 'absolute', bottom: -5, zIndex: 3, pointerEvents: 'none' }}>
    <path d="M 10 35 C 30 20, 90 20, 110 35 C 105 60, 15 60, 10 35 Z" fill="#6A3B1B" />
    <path d="M 15 40 C 35 28, 85 28, 105 40 C 95 55, 25 55, 15 40 Z" fill="#4A2A14" />
    <circle cx="25" cy="45" r="4" fill="#3E2312" />
    <circle cx="35" cy="40" r="3" fill="#3E2312" />
    <circle cx="85" cy="42" r="5" fill="#3E2312" />
    <circle cx="95" cy="48" r="3" fill="#3E2312" />
  </svg>
);

function Hole({ active, whacked, missed, onClick }) {
  let state = 'hidden';
  if (whacked) state = 'hit';
  else if (active) state = 'raised';

  return (
    <div onClick={onClick} style={{
      width: "100%", 
      aspectRatio: "1.2 / 1",
      position: "relative",
      display: "flex", alignItems: "flex-end", justifyContent: "center",
      cursor: 'inherit'
    }}>
      <HoleBack />
      <div style={{ position: 'absolute', bottom: '12%', width: '85%', height: '85%', zIndex: 2, pointerEvents: 'none', overflow: 'hidden' }}>
        <div style={{ width: '100%', height: '100%', display: 'flex', justifyContent: 'center' }}>
          <Mole state={state} />
        </div>
      </div>
      <HoleFront />
      {missed && (
        <div style={{ position: 'absolute', inset: 0, zIndex: 5, display: 'flex', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none', animation: 'missFlash 0.3s ease-out forwards' }}>
          <div style={{ color: '#E53935', fontSize: '64px', fontWeight: 'bold', textShadow: '0 4px 0 #FFF, 0 0 10px rgba(0,0,0,0.5)' }}>X</div>
        </div>
      )}
    </div>
  );
}

const Hammer = ({ isHit }) => (
  <svg width="100" height="100" viewBox="0 0 120 120" style={{ overflow: 'visible' }}>
    <g transform="translate(10, 10)">
      <rect x="50" y="40" width="16" height="70" rx="6" fill="#8A4A28" />
      <line x1="54" y1="45" x2="54" y2="105" stroke="#66331A" strokeWidth="2" />
      <line x1="60" y1="45" x2="60" y2="105" stroke="#66331A" strokeWidth="2" />
      <rect x="49" y="55" width="18" height="12" fill="#FAD02C" />
      <rect x="49" y="100" width="18" height="10" rx="3" fill="#D32F2F" />
      
      <rect x="25" y="15" width="66" height="40" rx="8" fill="#2B2D31" />
      <rect x="25" y="18" width="66" height="8" fill="#4A4E58" />
      <path d="M 18 15 L 25 15 L 25 55 L 18 55 C 8 55, 8 15, 18 15 Z" fill="#F0F0F0" />
      <path d="M 91 15 L 98 15 C 108 15, 108 55, 98 55 L 91 55 Z" fill="#F0F0F0" />
    </g>
    {isHit && (
      <g stroke="#00E5FF" strokeWidth="5" strokeLinecap="round" transform="translate(30, 35)">
        <path d="M 0 -25 L 0 -12 M 0 12 L 0 25 M -25 0 L -12 0 M 12 0 L 25 0 M -18 -18 L -9 -9 M 9 9 L 18 18 M 18 -18 L 9 -9 M -9 9 L -18 18" />
        <circle cx="0" cy="0" r="15" fill="none" strokeWidth="4" opacity="0.8" />
      </g>
    )}
  </svg>
);

const ScoreBoard = ({ score }) => (
  <div style={{ position: 'relative', width: 200, height: 90, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
    <svg width="240" height="120" viewBox="0 0 240 120" style={{ position: 'absolute', top: -15, left: -20, pointerEvents: 'none', zIndex: 0 }}>
      <path d="M 20 40 Q 15 10 40 10 Q 50 30 30 50 Z" fill="#7CB342" />
      <path d="M 30 50 Q 50 10 70 20 Q 60 50 40 60 Z" fill="#9CCC65" />
      <path d="M 180 20 Q 210 0 220 20 Q 190 40 180 20 Z" fill="#7CB342" />
      
      <path d="M 20 35 Q 20 25 30 25 L 210 25 Q 220 25 220 35 L 220 85 Q 220 95 210 95 L 30 95 Q 20 95 20 85 Z" fill="#A55829" stroke="#753C19" strokeWidth="2" />
      <path d="M 20 35 Q 20 25 30 25 L 210 25 Q 220 25 220 35 L 220 80 Q 220 90 210 90 L 30 90 Q 20 90 20 80 Z" fill="#CB7238" />
      
      <path d="M 18 35 L 30 28 L 25 45 Z" fill="#A55829" />
      <path d="M 210 24 L 222 35 L 215 40 Z" fill="#A55829" />
      <path d="M 18 85 L 25 96 L 30 85 Z" fill="#753C19" />
      
      <path d="M 25 30 Q 30 28 40 28 L 200 28 Q 210 28 215 30" fill="none" stroke="#E2945D" strokeWidth="3" strokeLinecap="round" />
      <path d="M 25 85 Q 30 88 40 88 L 200 88 Q 210 88 215 85" fill="none" stroke="#AA5926" strokeWidth="2" strokeLinecap="round" />
      
      <path d="M 30 40 L 70 35 M 160 30 L 200 35 M 30 80 L 60 85 M 170 85 L 210 80 M 35 60 L 50 60 M 190 60 L 210 60" fill="none" stroke="#AD5D2A" strokeWidth="2" strokeLinecap="round" />
      
      <rect x="40" y="40" width="160" height="42" rx="6" fill="#3D2111" />
      <rect x="40" y="40" width="160" height="6" rx="3" fill="#2B1408" />
      <path d="M 42 81 L 198 81" stroke="#5C331B" strokeWidth="2" strokeLinecap="round" />

      <path d="M 10 70 L 30 60 L 45 80 L 25 100 L 5 85 Z" fill="#5D4037" />
      <path d="M 10 70 L 30 60 L 25 80 L 15 85 Z" fill="#795548" />
      <path d="M 35 90 L 50 85 L 60 100 L 45 110 Z" fill="#4E342E" />
      <path d="M 35 90 L 50 85 L 45 95 L 35 95 Z" fill="#6D4C41" />
      <path d="M 30 100 Q 50 110 60 90 Q 70 120 40 110 Z" fill="#7CB342" />
      
      <path d="M 170 10 L 185 0 L 200 10 L 195 25 L 175 20 Z" fill="#5D4037" />
      <path d="M 170 10 L 185 0 L 180 15 L 175 20 Z" fill="#795548" />
      <path d="M 190 5 L 210 0 L 205 15 Z" fill="#8D6E63" />
      
      <path d="M 215 70 L 235 60 L 250 80 L 230 100 L 210 85 Z" fill="#5D4037" />
      <path d="M 215 70 L 235 60 L 225 80 L 215 85 Z" fill="#795548" />
    </svg>
    
    <div style={{ position: 'relative', zIndex: 1, top: -10, width: '100%', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      <div style={{ 
        fontFamily: "'Bebas Neue', cursive", color: '#FFD54F', 
        textShadow: '-2px -2px 0 #4E2C1D, 2px -2px 0 #4E2C1D, -2px 2px 0 #4E2C1D, 2px 2px 0 #4E2C1D, 0 4px 0 #4E2C1D, 0 6px 4px rgba(0,0,0,0.4)', 
        fontSize: '26px', letterSpacing: '2px', lineHeight: 1,
        marginBottom: '2px', zIndex: 2
      }}>
        SCORE
      </div>
      <div style={{ 
        fontFamily: "'Bebas Neue', cursive", color: '#FFF', 
        fontSize: '36px', letterSpacing: '4px', lineHeight: 1, textShadow: '0 2px 2px rgba(0,0,0,0.5)', zIndex: 1
      }}>
        {score}
      </div>
    </div>
  </div>
);

const Timer = ({ time }) => (
  <div style={{ position: 'relative', width: 70, height: 80, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
    <svg width="70" height="80" viewBox="0 0 70 80" style={{ position: 'absolute', inset: 0 }}>
      <rect x="30" y="0" width="10" height="12" rx="3" fill="#EAEAEA" />
      <rect x="25" y="0" width="20" height="4" rx="2" fill="#FAD02C" />
      <circle cx="35" cy="45" r="30" fill="#FAD02C" stroke="#D4722A" strokeWidth="4" />
      <circle cx="35" cy="45" r="23" fill="#FFF" />
    </svg>
    <div style={{ position: 'relative', zIndex: 1, fontFamily: "'Bebas Neue', cursive", color: time <= 5 ? '#D32F2F' : '#2B2D31', fontSize: '28px', marginTop: '10px' }}>
      {time}
    </div>
  </div>
);

const UIButton = ({ icon, onClick }) => (
  <button onClick={onClick} style={{
    width: 60, height: 60, borderRadius: '50%',
    background: 'radial-gradient(circle at 30% 30%, #FFE066, #F5A623)',
    border: '4px solid #D4722A',
    boxShadow: '0 4px 0 #B85B1A, 0 8px 10px rgba(0,0,0,0.2)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    cursor: 'pointer', padding: 0, outline: 'none'
  }}>
    {icon === 'play' && <svg width="28" height="28" viewBox="0 0 24 24" fill="#FFF"><path d="M8 5v14l11-7z" /></svg>}
    {icon === 'pause' && <svg width="28" height="28" viewBox="0 0 24 24" fill="#FFF"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z" /></svg>}
    {icon === 'refresh' && <svg width="28" height="28" viewBox="0 0 24 24" fill="#FFF"><path d="M17.65 6.35C16.2 4.9 14.21 4 12 4c-4.42 0-7.99 3.58-7.99 8s3.57 8 7.99 8c3.73 0 6.84-2.55 7.73-6h-2.08c-.82 2.33-3.04 4-5.65 4-3.31 0-6-2.69-6-6s2.69-6 6-6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z"/></svg>}
  </button>
);

const Confetti = () => {
  const particles = Array.from({ length: 50 });
  return (
    <div style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 10000, overflow: 'hidden' }}>
      {particles.map((_, i) => (
        <div key={i} style={{
          position: 'absolute',
          top: -20,
          left: `${Math.random() * 100}%`,
          width: `${Math.random() * 8 + 4}px`,
          height: `${Math.random() * 8 + 4}px`,
          background: ['#FAD02C', '#E07830', '#FFF', '#00E5FF', '#FF4081'][Math.floor(Math.random() * 5)],
          borderRadius: Math.random() > 0.5 ? '50%' : '0',
          animation: `fall ${Math.random() * 2 + 1}s linear forwards`,
          animationDelay: `${Math.random() * 1}s`
        }} />
      ))}
      <style>{`
        @keyframes fall {
          0% { transform: translateY(0) rotate(0deg); opacity: 1; }
          100% { transform: translateY(100vh) rotate(720deg); opacity: 0; }
        }
      `}</style>
    </div>
  );
};

export default function WhackAMole() {
  const [activeHoles, setActiveHoles] = useState([]);
  const [score, setScore] = useState(0);
  const [misses, setMisses] = useState(0);
  const [running, setRunning] = useState(false);
  const [timeLeft, setTimeLeft] = useState(LEVEL_TIME);
  const [done, setDone] = useState(false);
  const [level, setLevel] = useState(1);
  const [whackedHoles, setWhackedHoles] = useState([]);
  const [missed, setMissed] = useState(null);
  const [cursorPos, setCursorPos] = useState({ x: -200, y: -200 });
  const [swinging, setSwinging] = useState(false);
  const [levelPassed, setLevelPassed] = useState(false);
  
  const spawnTimerRef = useRef(null);
  const activeHolesRef = useRef([]);
  activeHolesRef.current = activeHoles;
  
  const endSoundPlayed = useRef(false);
  const timeLeftRef = useRef(timeLeft);
  timeLeftRef.current = timeLeft;

  useEffect(() => {
    const move = (e) => setCursorPos({ x: e.clientX, y: e.clientY });
    window.addEventListener("mousemove", move);

    // Set hammer as favicon
    const hammerSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120"><g transform="translate(10, 10)"><rect x="50" y="40" width="16" height="70" rx="6" fill="#8A4A28" /><line x1="54" y1="45" x2="54" y2="105" stroke="#66331A" strokeWidth="2" /><line x1="60" y1="45" x2="60" y2="105" stroke="#66331A" strokeWidth="2" /><rect x="49" y="55" width="18" height="12" fill="#FAD02C" /><rect x="49" y="100" width="18" height="10" rx="3" fill="#D32F2F" /><rect x="25" y="15" width="66" height="40" rx="8" fill="#2B2D31" /><rect x="25" y="18" width="66" height="8" fill="#4A4E58" /><path d="M 18 15 L 25 15 L 25 55 L 18 55 C 8 55, 8 15, 18 15 Z" fill="#F0F0F0" /><path d="M 91 15 L 98 15 C 108 15, 108 55, 98 55 L 91 55 Z" fill="#F0F0F0" /></g></svg>`;
    const blob = new Blob([hammerSvg], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    let link = document.querySelector("link[rel~='icon']");
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      document.head.appendChild(link);
    }
    link.href = url;

    return () => {
      window.removeEventListener("mousemove", move);
      URL.revokeObjectURL(url);
    };
  }, []);

  const spawnMole = useCallback(() => {
    const maxActive = Math.min(5, Math.floor(level / 2) + 2);
    if (activeHolesRef.current.length >= maxActive) return;
    
    const available = Array.from({ length: HOLES }, (_, i) => i)
      .filter(i => !activeHolesRef.current.includes(i));
    
    if (available.length === 0) return;

    // Increased chance for multiple moles from Level 1
    const numToSpawn = Math.min(available.length, maxActive - activeHolesRef.current.length, (Math.random() > 0.4 ? 2 : 1));
    const toSpawn = [];
    
    for (let i = 0; i < numToSpawn && available.length > 0; i++) {
        const idx = Math.floor(Math.random() * available.length);
        toSpawn.push(available.splice(idx, 1)[0]);
    }

    setActiveHoles(prev => [...prev, ...toSpawn]);
    
    const currentSpeed = Math.max(MIN_SPEED, INITIAL_SPEED - (level * 50));
    
    // Synchronized removal for the group to ensure they sink together
    setTimeout(() => {
        setActiveHoles(prev => {
            const stillActive = toSpawn.filter(id => prev.includes(id));
            if (stillActive.length > 0) {
                setMisses(m => m + stillActive.length);
            }
            return prev.filter(h => !toSpawn.includes(h));
        });
    }, currentSpeed);
  }, [level]);

  const start = () => {
    endSoundPlayed.current = false;
    setScore(0); setMisses(0); setTimeLeft(LEVEL_TIME);
    setDone(false); setLevelPassed(false); setActiveHoles([]); setRunning(true);
  };

  const nextLevel = () => {
    setLevel(l => l + 1);
    start();
  };

  const resetGame = () => {
    setLevel(1);
    setDone(false);
    setRunning(false);
  };

  useEffect(() => {
    if (!running) return;
    
    const spawnRate = Math.max(400, 1200 - (level * 100));
    const si = setInterval(spawnMole, spawnRate);
    
    const t = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 6 && prev > 1) {
          playSound('tick');
        }
        if (prev <= 1) {
          clearInterval(t);
          clearInterval(si);
          setRunning(false); 
          setActiveHoles([]); 
          // We'll check the win condition in a separate effect or use a ref
          setDone(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => { clearInterval(t); clearInterval(si); };
  }, [running, spawnMole, level]);

  useEffect(() => {
    if (done) {
      const passed = score >= SCORE_TARGET(level);
      setLevelPassed(passed);
    }
  }, [done, score, level]);
  const whack = (i) => {
    if (!running) return;
    setSwinging(true);
    setTimeout(() => setSwinging(false), 150);
    
    if (!activeHoles.includes(i)) {
      playSound('miss');
      setMissed(i);
      setTimeout(() => setMissed(null), 300);
      return;
    }
    
    playSound('hit');
    setWhackedHoles(prev => [...prev, i]);
    setScore(s => s + 1);
    setActiveHoles(prev => prev.filter(h => h !== i));
    setTimeout(() => { 
      setWhackedHoles(prev => prev.filter(h => h !== i));
    }, 250);
  };

  useEffect(() => {
    if (done && !endSoundPlayed.current) {
      endSoundPlayed.current = true;
      if (levelPassed) playSound('happy');
      else playSound('sad');
    }
  }, [done, levelPassed]);

  return (
    <div style={{
      minHeight: "100dvh",
      width: "100%",
      background: "#E07830",
      display: "flex", alignItems: "center", justifyContent: "center",
      fontFamily: "'Bebas Neue', cursive",
      flexDirection: "column", 
      gap: "clamp(10px, 3vh, 30px)", 
      padding: "20px",
      boxSizing: "border-box",
      cursor: running ? "none" : "auto", 
      userSelect: "none",
      touchAction: "none", // Prevent scrolling on mobile while playing
      overflow: "hidden",
      position: "relative"
    }}>
      <link href="https://fonts.googleapis.com/css2?family=Bebas+Neue&family=DM+Sans:wght@400;600&display=swap" rel="stylesheet" />
      {done && levelPassed && <Confetti />}

      {running && (
        <div style={{
          position: "fixed",
          left: cursorPos.x - 25,
          top: cursorPos.y - 35,
          pointerEvents: "none", zIndex: 9999,
          transform: `scale(${running && window.innerWidth < 768 ? 0.7 : 1}) ${swinging ? "rotate(-50deg) scale(1.1)" : "rotate(0deg) scale(1)"}`,
          transformOrigin: "60px 100px",
          transition: swinging ? "transform 0.05s cubic-bezier(0.4, 0, 1, 1)" : "transform 0.25s cubic-bezier(0.34, 1.56, 0.64, 1)",
        }}>
          <Hammer isHit={swinging} />
        </div>
      )}

      <div style={{ 
        fontSize: "clamp(32px, 8vw, 64px)", letterSpacing: "0.05em", color: "#FFF", 
        textShadow: "0 6px 0 #A05A2C, 0 8px 12px rgba(0,0,0,0.3), -2px -2px 0 #A05A2C, 2px -2px 0 #A05A2C, -2px 2px 0 #A05A2C, 2px 2px 0 #A05A2C", 
        lineHeight: 1, textAlign: "center", marginBottom: "10px"
      }}>
        WHACK-A-MOLE
      </div>

      <div style={{ display: "flex", gap: "10px", alignItems: "center", flexDirection: "column" }}>
        <div style={{ fontSize: "clamp(20px, 5vw, 28px)", color: "#FAD02C", textShadow: "0 3px 0 #A05A2C" }}>
          LEVEL {level} <span style={{ color: "#FFF", fontSize: "0.8em" }}> (Target: {SCORE_TARGET(level)})</span>
        </div>
        {(running || done) && (
          <div style={{ display: "flex", gap: "10px", alignItems: "center", scale: window.innerWidth < 768 ? "0.7" : "0.8" }}>
            <ScoreBoard score={score} />
            <Timer time={timeLeft} />
          </div>
        )}
      </div>

      <div style={{
        display: "grid", 
        gridTemplateColumns: "repeat(3, 1fr)", 
        gap: "clamp(8px, 2vw, 16px)",
        width: "min(100%, 450px)",
        padding: "clamp(15px, 4vw, 30px)",
        background: "rgba(184, 91, 26, 0.2)",
        borderRadius: "32px",
        boxSizing: "border-box"
      }}>
        {Array.from({ length: HOLES }).map((_, i) => (
          <Hole key={i} active={activeHoles.includes(i)} whacked={whackedHoles.includes(i)} missed={missed === i} onClick={() => whack(i)} />
        ))}
      </div>

      {!running && !done && (
        <UIButton icon="play" onClick={start} />
      )}

      {done && (
        <div style={{ textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: "5px" }}>
          <div style={{ fontSize: "24px", color: "#FFF", textShadow: "0 2px 4px rgba(0,0,0,0.3)" }}>
            {levelPassed ? `LEVEL ${level} COMPLETE!` : "LEVEL FAILED!"}
          </div>
          <div style={{ fontSize: "18px", fontFamily: "'DM Sans',sans-serif", color: "#FFF" }}>
            Score: {score} / Target: {SCORE_TARGET(level)}
          </div>
          {levelPassed ? (
            <button className="shiny-btn" onClick={nextLevel} style={{
              padding: "12px 40px", 
              background: 'radial-gradient(circle at 30% 30%, #FFE066, #F5A623)',
              border: '4px solid #D4722A',
              borderRadius: "20px", fontSize: "26px", cursor: "pointer",
              boxShadow: '0 6px 0 #B85B1A, 0 8px 10px rgba(0,0,0,0.2)',
              fontFamily: "'Bebas Neue', cursive",
              color: "#FFF",
              textShadow: "0 2px 4px rgba(0,0,0,0.3)"
            }}>NEXT LEVEL</button>
          ) : (
            <div style={{ display: "flex", gap: "20px" }}>
              <button className="shiny-btn" onClick={resetGame} style={{
                padding: "12px 25px", background: "#8B5A2B", color: "#FAD02C",
                border: "4px solid #5E3A21", borderRadius: "20px", fontSize: "18px", cursor: "pointer",
                boxShadow: "0 6px 0 #4A2A14", fontFamily: "'Bebas Neue', cursive",
                display: "flex", alignItems: "center", justifyContent: "center"
              }}>MAIN MENU</button>
              <button className="shiny-btn" onClick={start} style={{
                padding: "12px 30px", 
                background: 'radial-gradient(circle at 30% 30%, #FFE066, #F5A623)',
                border: '4px solid #D4722A',
                borderRadius: "20px", fontSize: "22px", cursor: "pointer",
                boxShadow: '0 6px 0 #B85B1A, 0 8px 10px rgba(0,0,0,0.2)',
                fontFamily: "'Bebas Neue', cursive",
                display: "flex", alignItems: "center", justifyContent: "center",
                color: "#FFF",
                textShadow: "0 2px 4px rgba(0,0,0,0.3)"
              }}>TRY AGAIN</button>
            </div>
          )}
        </div>
      )}
      <style>{`
        @keyframes missFlash { 0%{opacity:1; transform:scale(0.5)} 20%{transform:scale(1.2)} 100%{opacity:0; transform:scale(1)} }
        .shiny-btn {
          position: relative;
          overflow: hidden;
          transition: transform 0.15s cubic-bezier(0.175, 0.885, 0.32, 1.275);
        }
        .shiny-btn:hover { transform: scale(1.05); }
        .shiny-btn:active { transform: scale(0.95); }
        .shiny-btn::after {
          content: "";
          position: absolute;
          top: -50%;
          left: -50%;
          width: 200%;
          height: 200%;
          background: linear-gradient(
            45deg,
            transparent 45%,
            rgba(255, 255, 255, 0.3) 50%,
            transparent 55%
          );
          transform: rotate(-45deg);
          animation: shine 3s infinite;
        }
        @keyframes shine {
          0% { transform: translate(-100%, -100%) rotate(-45deg); }
          20%, 100% { transform: translate(100%, 100%) rotate(-45deg); }
        }
      `}</style>
      <Analytics />
    </div>
  );
}
