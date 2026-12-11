import { useState, useEffect } from 'react';
import Navigation from './components/Navigation';
import Home from './views/Home';
import LevelQuest from './views/LevelQuest';
import LevelDetail from './views/LevelDetail';
import VirtualGarden from './views/VirtualGarden';
import Progress from './views/Progress';

export type View = 'home' | 'levelquest' | 'leveldetail' | 'garden' | 'progress';

export interface LevelState {
  id: number;
  unlocked: boolean;
  completed: boolean;
  stars: number;
  bestScore: number;
}

export interface GameState {
  levels: LevelState[];
  totalStars: number;
  plantsDiscovered: number;
  gardenDiscoveries: number;
  rank: string;
}

const RANKS = ['Seedling', 'Herbalist', 'Botanist', 'Naturalist', 'Sage', 'Grand Botanist'];

function computeRank(stars: number): string {
  if (stars >= 120) return RANKS[5];
  if (stars >= 80) return RANKS[4];
  if (stars >= 50) return RANKS[3];
  if (stars >= 25) return RANKS[2];
  if (stars >= 10) return RANKS[1];
  return RANKS[0];
}

function initGameState(): GameState {
  const saved = localStorage.getItem('herbverse_state');
  if (saved) {
    try { return JSON.parse(saved); } catch {}
  }
  const levels: LevelState[] = Array.from({ length: 50 }, (_, i) => ({
    id: i + 1,
    unlocked: i === 0,
    completed: false,
    stars: 0,
    bestScore: 0,
  }));
  return { levels, totalStars: 0, plantsDiscovered: 0, gardenDiscoveries: 0, rank: RANKS[0] };
}

export default function App() {
  const [dark, setDark] = useState(() => {
    return localStorage.getItem('herbverse_theme') !== 'light';
  });
  const [view, setView] = useState<View>('home');
  const [currentLevel, setCurrentLevel] = useState(1);
  const [gameState, setGameState] = useState<GameState>(initGameState);

  useEffect(() => {
    document.documentElement.classList.toggle('light', !dark);
    localStorage.setItem('herbverse_theme', dark ? 'dark' : 'light');
  }, [dark]);

  useEffect(() => {
    localStorage.setItem('herbverse_state', JSON.stringify(gameState));
  }, [gameState]);

  const enterLevel = (id: number) => {
    setCurrentLevel(id);
    setView('leveldetail');
    // mark discovered
    setGameState(prev => {
      const discovered = prev.levels.filter(l => l.completed).length;
      return { ...prev, plantsDiscovered: Math.max(prev.plantsDiscovered, discovered) };
    });
  };

  const completeLevel = (levelId: number, score: number) => {
    const stars = score >= 26 ? 3 : score >= 21 ? 2 : score >= 15 ? 1 : 0;
    setGameState(prev => {
      const levels = prev.levels.map(l => {
        if (l.id === levelId) {
          return {
            ...l,
            completed: stars > 0,
            stars: Math.max(l.stars, stars),
            bestScore: Math.max(l.bestScore, score),
          };
        }
        // unlock next
        if (l.id === levelId + 1 && stars > 0) {
          return { ...l, unlocked: true };
        }
        return l;
      });
      const totalStars = levels.reduce((s, l) => s + l.stars, 0);
      const plantsDiscovered = levels.filter(l => l.completed).length;
      return {
        ...prev,
        levels,
        totalStars,
        plantsDiscovered,
        rank: computeRank(totalStars),
      };
    });
  };

  const markGardenDiscovery = () => {
    setGameState(prev => ({
      ...prev,
      gardenDiscoveries: Math.min(prev.gardenDiscoveries + 1, 15),
    }));
  };

  const navigate = (v: View) => setView(v);

  const completedCount = gameState.levels.filter(l => l.completed).length;
  const completionPct = Math.round((completedCount / 50) * 100);

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', color: 'var(--text)', fontFamily: 'Inter, sans-serif', position: 'relative' }}>
      {view !== 'garden' && (
        <Navigation
          currentView={view}
          onNavigate={navigate}
          dark={dark}
          onToggleTheme={() => setDark(d => !d)}
          totalStars={gameState.totalStars}
          rank={gameState.rank}
        />
      )}

      <main style={{ paddingTop: view !== 'garden' ? '72px' : 0 }}>
        {view === 'home' && (
          <Home
            onEnterQuest={() => navigate('levelquest')}
            onEnterGarden={() => navigate('garden')}
            completedCount={completedCount}
            totalStars={gameState.totalStars}
            completionPct={completionPct}
            rank={gameState.rank}
          />
        )}
        {view === 'levelquest' && (
          <LevelQuest
            levels={gameState.levels}
            onEnterLevel={enterLevel}
            completionPct={completionPct}
          />
        )}
        {view === 'leveldetail' && (
          <LevelDetail
            levelId={currentLevel}
            levelState={gameState.levels[currentLevel - 1]}
            onComplete={(score) => completeLevel(currentLevel, score)}
            onBack={() => navigate('levelquest')}
          />
        )}
        {view === 'garden' && (
          <VirtualGarden
            dark={dark}
            onNavigate={navigate}
            onToggleTheme={() => setDark(d => !d)}
            onEnterLevel={enterLevel}
            onDiscovery={markGardenDiscovery}
            gameState={gameState}
          />
        )}
        {view === 'progress' && (
          <Progress
            gameState={gameState}
            completionPct={completionPct}
          />
        )}
      </main>
    </div>
  );
}
