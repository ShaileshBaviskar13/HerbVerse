import type { GameState } from '../App';
import { plants } from '../data/plants';

interface Props {
  gameState: GameState;
  completionPct: number;
}

const RANKS = [
  { name: 'Seedling', minStars: 0, icon: '🌱', desc: 'Just beginning your botanical journey' },
  { name: 'Herbalist', minStars: 10, icon: '🌿', desc: 'Learning the ways of medicinal plants' },
  { name: 'Botanist', minStars: 25, icon: '🍃', desc: 'Growing expertise in plant science' },
  { name: 'Naturalist', minStars: 50, icon: '🌺', desc: 'Deep harmony with the natural world' },
  { name: 'Sage', minStars: 80, icon: '🌳', desc: 'Ancient wisdom flows through your knowledge' },
  { name: 'Grand Botanist', minStars: 120, icon: '🪷', desc: 'Supreme mastery of AYUSH plant medicine' },
];

const ACHIEVEMENTS = [
  { id: 'first_plant', icon: '🌱', title: 'First Discovery', desc: 'Complete your first plant level', condition: (gs: GameState) => gs.plantsDiscovered >= 1 },
  { id: 'five_plants', icon: '🌿', title: 'Budding Botanist', desc: 'Discover 5 medicinal plants', condition: (gs: GameState) => gs.plantsDiscovered >= 5 },
  { id: 'ten_plants', icon: '🍃', title: 'Herb Hunter', desc: 'Discover 10 medicinal plants', condition: (gs: GameState) => gs.plantsDiscovered >= 10 },
  { id: 'twenty_five', icon: '🌺', title: 'Garden Half-Mastered', desc: 'Complete 25 levels', condition: (gs: GameState) => gs.plantsDiscovered >= 25 },
  { id: 'perfect_quiz', icon: '⭐', title: 'Perfect Score', desc: 'Earn 3 stars on any level', condition: (gs: GameState) => gs.levels.some(l => l.stars === 3) },
  { id: 'ten_stars', icon: '🏅', title: 'Star Collector', desc: 'Accumulate 10 total stars', condition: (gs: GameState) => gs.totalStars >= 10 },
  { id: 'fifty_stars', icon: '🏆', title: 'Star Master', desc: 'Accumulate 50 total stars', condition: (gs: GameState) => gs.totalStars >= 50 },
  { id: 'garden_explorer', icon: '🌿', title: 'Garden Explorer', desc: 'Discover 5 plants in Virtual Garden', condition: (gs: GameState) => gs.gardenDiscoveries >= 5 },
  { id: 'all_garden', icon: '🗺', title: 'Garden Sage', desc: 'Discover all 15 garden plants', condition: (gs: GameState) => gs.gardenDiscoveries >= 15 },
  { id: 'all_complete', icon: '🪷', title: 'Grand Botanist', desc: 'Complete all 50 levels', condition: (gs: GameState) => gs.plantsDiscovered >= 50 },
];

function ProgressRing({ pct, size = 80, stroke = 6, color = 'var(--green)' }: { pct: number; size?: number; stroke?: number; color?: string }) {
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ * (1 - pct / 100);

  return (
    <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="var(--bg3)" strokeWidth={stroke} />
      <circle
        cx={size/2} cy={size/2} r={r}
        fill="none" stroke={color} strokeWidth={stroke}
        strokeDasharray={circ}
        strokeDashoffset={offset}
        strokeLinecap="round"
        style={{ transition: 'stroke-dashoffset 1.5s cubic-bezier(0.4,0,0.2,1)' }}
      />
    </svg>
  );
}

export default function Progress({ gameState, completionPct }: Props) {
  const completedLevels = gameState.levels.filter(l => l.completed);
  const currentRankIdx = RANKS.slice().reverse().findIndex(r => gameState.totalStars >= r.minStars);
  const currentRank = RANKS[RANKS.length - 1 - (currentRankIdx >= 0 ? currentRankIdx : RANKS.length - 1)];
  const nextRank = RANKS[RANKS.indexOf(currentRank) + 1];

  const starsToNext = nextRank ? nextRank.minStars - gameState.totalStars : 0;
  const rankProgress = nextRank
    ? Math.round(((gameState.totalStars - currentRank.minStars) / (nextRank.minStars - currentRank.minStars)) * 100)
    : 100;

  return (
    <div style={{ minHeight: 'calc(100vh - 72px)', background: 'var(--bg)', padding: '48px 40px' }}>
      <div style={{ maxWidth: '1300px', margin: '0 auto' }}>

        {/* Header */}
        <div style={{ marginBottom: '48px' }}>
          <div style={{
            display: 'inline-block', padding: '4px 12px',
            background: 'var(--glass)', border: '1px solid var(--border)',
            borderRadius: '6px', fontSize: '0.72rem', color: 'var(--text3)',
            letterSpacing: '0.12em', fontFamily: 'Manrope, sans-serif', fontWeight: 600,
            marginBottom: '12px',
          }}>PLAYER PROGRESS</div>
          <h1 style={{
            fontFamily: 'Manrope, sans-serif', fontWeight: 900,
            fontSize: '2.5rem', margin: 0, letterSpacing: '-0.03em',
          }}>Your Botanical Journey</h1>
        </div>

        {/* Top stats grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '16px', marginBottom: '40px' }}>
          {[
            { label: 'Levels Complete', value: completedLevels.length, suffix: '/50', color: 'var(--green)', icon: '⬡' },
            { label: 'Total Stars', value: gameState.totalStars, suffix: '/150', color: 'var(--gold2)', icon: '⭐' },
            { label: 'Plants Discovered', value: gameState.plantsDiscovered, suffix: '', color: 'var(--green)', icon: '🌿' },
            { label: 'Garden Discoveries', value: gameState.gardenDiscoveries, suffix: '/15', color: '#80d0d0', icon: '🌺' },
            { label: 'Completion', value: completionPct, suffix: '%', color: 'var(--green)', icon: '◈' },
          ].map(s => (
            <div key={s.label} style={{
              padding: '24px',
              background: 'var(--card)',
              border: '1px solid var(--border)',
              borderRadius: '18px',
              textAlign: 'center',
            }}>
              <div style={{ fontSize: '24px', marginBottom: '10px' }}>{s.icon}</div>
              <div style={{
                fontFamily: 'Manrope, sans-serif', fontWeight: 900,
                fontSize: '2.2rem', color: s.color,
              }}>
                {s.value}<span style={{ fontSize: '1rem', color: 'var(--text3)', fontWeight: 400 }}>{s.suffix}</span>
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text3)', marginTop: '4px' }}>{s.label}</div>
            </div>
          ))}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.8fr', gap: '24px', marginBottom: '40px' }}>
          {/* Rank card */}
          <div style={{
            padding: '32px',
            background: 'linear-gradient(135deg, rgba(200,162,37,0.1) 0%, var(--card) 100%)',
            border: '1px solid rgba(200,162,37,0.25)',
            borderRadius: '20px',
          }}>
            <div style={{ fontSize: '0.72rem', color: 'var(--text3)', letterSpacing: '0.1em', marginBottom: '20px' }}>CURRENT RANK</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '24px' }}>
              <div style={{ fontSize: '48px' }}>{currentRank.icon}</div>
              <div>
                <div style={{
                  fontFamily: 'Manrope, sans-serif', fontWeight: 900,
                  fontSize: '1.6rem', color: 'var(--gold2)',
                }}>{currentRank.name}</div>
                <div style={{ color: 'var(--text3)', fontSize: '0.85rem' }}>{currentRank.desc}</div>
              </div>
            </div>

            {nextRank && (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text3)' }}>Progress to {nextRank.name}</span>
                  <span style={{ fontSize: '0.75rem', color: 'var(--gold2)', fontWeight: 600 }}>{rankProgress}%</span>
                </div>
                <div className="progress-track" style={{ height: '6px' }}>
                  <div style={{
                    width: `${rankProgress}%`, height: '6px',
                    background: 'linear-gradient(90deg, var(--gold), var(--gold2))',
                    borderRadius: '999px',
                    transition: 'width 1s ease',
                    boxShadow: 'var(--gold-glow)',
                  }} />
                </div>
                <div style={{ fontSize: '0.72rem', color: 'var(--text3)', marginTop: '6px' }}>
                  {starsToNext} more stars needed
                </div>
              </div>
            )}

            {/* Rank ladder */}
            <div style={{ marginTop: '24px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {RANKS.map((r, i) => {
                const earned = gameState.totalStars >= r.minStars;
                const isCurrent = r.name === currentRank.name;
                return (
                  <div key={r.name} style={{
                    display: 'flex', alignItems: 'center', gap: '8px',
                    padding: '6px 10px',
                    borderRadius: '8px',
                    background: isCurrent ? 'rgba(200,162,37,0.1)' : 'transparent',
                    border: `1px solid ${isCurrent ? 'rgba(200,162,37,0.3)' : 'transparent'}`,
                  }}>
                    <span style={{ fontSize: '14px', opacity: earned ? 1 : 0.3 }}>{r.icon}</span>
                    <span style={{
                      fontFamily: 'Manrope, sans-serif', fontWeight: isCurrent ? 700 : 400,
                      fontSize: '0.8rem',
                      color: isCurrent ? 'var(--gold2)' : earned ? 'var(--text)' : 'var(--text3)',
                    }}>{r.name}</span>
                    <span style={{ marginLeft: 'auto', fontSize: '0.7rem', color: 'var(--text3)' }}>{r.minStars}★</span>
                    {earned && <span style={{ fontSize: '12px' }}>✓</span>}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Achievements */}
          <div>
            <div style={{
              fontFamily: 'Manrope, sans-serif', fontWeight: 700,
              fontSize: '1rem', color: 'var(--text2)', marginBottom: '16px',
              letterSpacing: '0.05em',
            }}>ACHIEVEMENTS</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              {ACHIEVEMENTS.map(ach => {
                const unlocked = ach.condition(gameState);
                return (
                  <div key={ach.id} style={{
                    padding: '16px 18px',
                    background: unlocked ? 'linear-gradient(135deg, rgba(200,162,37,0.08) 0%, var(--card) 100%)' : 'var(--glass)',
                    border: `1px solid ${unlocked ? 'rgba(200,162,37,0.3)' : 'var(--border)'}`,
                    borderRadius: '14px',
                    display: 'flex', alignItems: 'flex-start', gap: '12px',
                    transition: 'all 0.2s ease',
                    opacity: unlocked ? 1 : 0.55,
                  }}>
                    <div style={{
                      width: '36px', height: '36px', borderRadius: '10px', flexShrink: 0,
                      background: unlocked ? 'rgba(200,162,37,0.15)' : 'var(--bg3)',
                      border: `1px solid ${unlocked ? 'rgba(200,162,37,0.3)' : 'var(--border)'}`,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: '18px',
                      filter: unlocked ? 'none' : 'grayscale(1)',
                    }}>{ach.icon}</div>
                    <div>
                      <div style={{
                        fontFamily: 'Manrope, sans-serif', fontWeight: 700,
                        fontSize: '0.88rem', color: unlocked ? 'var(--text)' : 'var(--text3)',
                        marginBottom: '3px',
                      }}>{ach.title}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text3)', lineHeight: 1.4 }}>{ach.desc}</div>
                    </div>
                    {unlocked && <div style={{ marginLeft: 'auto', fontSize: '16px' }}>✓</div>}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Completed plants gallery */}
        {completedLevels.length > 0 && (
          <div>
            <div style={{
              fontFamily: 'Manrope, sans-serif', fontWeight: 700,
              fontSize: '1rem', color: 'var(--text2)', marginBottom: '16px',
              letterSpacing: '0.05em',
            }}>MASTERED PLANTS</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: '12px' }}>
              {completedLevels.map(level => {
                const plant = plants[level.id - 1];
                if (!plant) return null;
                return (
                  <div key={level.id} style={{
                    padding: '16px',
                    background: plant.color,
                    border: '1px solid var(--border2)',
                    borderRadius: '14px',
                    textAlign: 'center',
                  }}>
                    <div style={{ fontSize: '28px', marginBottom: '6px' }}>{plant.icon}</div>
                    <div style={{
                      fontFamily: 'Manrope, sans-serif', fontWeight: 700,
                      fontSize: '0.82rem', color: 'var(--text)', marginBottom: '4px',
                    }}>{plant.name}</div>
                    <div style={{ display: 'flex', gap: '2px', justifyContent: 'center' }}>
                      {[1,2,3].map(s => (
                        <span key={s} style={{
                          fontSize: '10px',
                          opacity: s <= level.stars ? 1 : 0.2,
                          filter: s <= level.stars ? 'drop-shadow(0 0 4px rgba(200,162,37,0.7))' : 'none',
                        }}>⭐</span>
                      ))}
                    </div>
                    <div style={{ fontSize: '0.68rem', color: 'var(--text3)', marginTop: '4px' }}>
                      Best: {level.bestScore}/30
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Overall progress ring */}
        <div style={{
          marginTop: '40px', padding: '32px',
          background: 'var(--card)', border: '1px solid var(--border)',
          borderRadius: '20px',
          display: 'flex', alignItems: 'center', gap: '32px',
        }}>
          <div style={{ position: 'relative', flexShrink: 0 }}>
            <ProgressRing pct={completionPct} size={100} stroke={8} />
            <div style={{
              position: 'absolute', top: '50%', left: '50%',
              transform: 'translate(-50%, -50%)',
              textAlign: 'center',
            }}>
              <div style={{ fontFamily: 'Manrope, sans-serif', fontWeight: 800, fontSize: '1.2rem', color: 'var(--green)' }}>
                {completionPct}%
              </div>
            </div>
          </div>
          <div>
            <div style={{ fontFamily: 'Manrope, sans-serif', fontWeight: 700, fontSize: '1.1rem', marginBottom: '6px' }}>
              Overall Journey Progress
            </div>
            <div style={{ color: 'var(--text2)', fontSize: '0.9rem', marginBottom: '12px' }}>
              {completedLevels.length} of 50 plants mastered · {gameState.totalStars} of 150 stars earned
            </div>
            <div className="progress-track" style={{ height: '8px', maxWidth: '400px' }}>
              <div className="progress-fill" style={{ width: `${completionPct}%`, height: '8px' }} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
