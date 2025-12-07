import React, { useState } from 'react';
import SetupPage from './components/SetupPage';
import CalculatorPage from './components/CalculatorPage';
import ItemsPage from './components/ItemsPage';
import type { CharacterProfile, Combatant, Action, Team } from './types';
import { SwordsIcon } from './components/icons';

type Page = 'setup' | 'calculator' | 'items';

const App: React.FC = () => {
  const [page, setPage] = useState<Page>('setup');
  const [allyProfiles, setAllyProfiles] = useState<CharacterProfile[]>([]);
  const [enemyProfiles, setEnemyProfiles] = useState<CharacterProfile[]>([]);

  // Combat State Lifted from CalculatorPage
  const [allyCombatants, setAllyCombatants] = useState<Combatant[]>([]);
  const [enemyCombatants, setEnemyCombatants] = useState<Combatant[]>([]);
  const [actions, setActions] = useState<Action[]>([]);
  const [initiative, setInitiative] = useState<Team | null>(null);
  const [turnLog, setTurnLog] = useState<string[]>([]);
  const [turnNumber, setTurnNumber] = useState(1);
  const [isBattleOver, setIsBattleOver] = useState(false);
  const [turnPhase, setTurnPhase] = useState<'PRE_BATTLE' | 'INITIATIVE_ACTIONS' | 'COUNTER_ACTIONS'>('PRE_BATTLE');
  const [turnDefenseIntents, setTurnDefenseIntents] = useState<{ defender: Combatant; target: Combatant; reductionAmount: number }[]>([]);
  const [turnDamageTotals, setTurnDamageTotals] = useState<Record<string, number>>({});
  const [useCriticalInjurySystem, setUseCriticalInjurySystem] = useState(false);

  const NavButton: React.FC<{ targetPage: Page, children: React.ReactNode }> = ({ targetPage, children }) => (
    <button
      onClick={() => setPage(targetPage)}
      className={`px-4 py-2 text-sm font-semibold rounded-md transition-colors duration-200 ${
        page === targetPage
          ? 'bg-green-600 text-white shadow'
          : 'bg-transparent text-gray-600 hover:bg-green-100 hover:text-green-800'
      }`}
    >
      {children}
    </button>
  );

  const handleManualHealthChange = (combatantId: string, newHealthStr: string) => {
    const newHealth = parseInt(newHealthStr, 10);
    if (isNaN(newHealth)) return;

    let combatantFound = false;
    let combatantName = '';
    let updated = false;

    const newAllies = allyCombatants.map(c => {
        if (c.uniqueId === combatantId) {
            combatantFound = true;
            combatantName = c.displayName;
            if (c.currentHealth !== newHealth) updated = true;
            return { ...c, currentHealth: newHealth };
        }
        return c;
    });

    if (combatantFound) {
        setAllyCombatants(newAllies);
    } else {
        const newEnemies = enemyCombatants.map(c => {
            if (c.uniqueId === combatantId) {
                combatantFound = true;
                combatantName = c.displayName;
                if (c.currentHealth !== newHealth) updated = true;
                return { ...c, currentHealth: newHealth };
            }
            return c;
        });
        setEnemyCombatants(newEnemies);
    }

    if (combatantFound && updated) {
        setTurnLog(prev => [...prev, `📝 ${combatantName}의 체력이 수동으로 ${newHealth}(으)로 변경되었습니다.`]);
    }
  };


  const renderPage = () => {
    switch(page) {
      case 'setup':
        return (
          <SetupPage
            allyProfiles={allyProfiles}
            setAllyProfiles={setAllyProfiles}
            enemyProfiles={enemyProfiles}
            setEnemyProfiles={setEnemyProfiles}
          />
        );
      case 'calculator':
        return (
          <CalculatorPage
            allyProfiles={allyProfiles}
            enemyProfiles={enemyProfiles}
            allyCombatants={allyCombatants}
            setAllyCombatants={setAllyCombatants}
            enemyCombatants={enemyCombatants}
            setEnemyCombatants={setEnemyCombatants}
            actions={actions}
            setActions={setActions}
            initiative={initiative}
            setInitiative={setInitiative}
            turnLog={turnLog}
            setTurnLog={setTurnLog}
            turnNumber={turnNumber}
            setTurnNumber={setTurnNumber}
            isBattleOver={isBattleOver}
            setIsBattleOver={setIsBattleOver}
            turnPhase={turnPhase}
            setTurnPhase={setTurnPhase}
            turnDefenseIntents={turnDefenseIntents}
            setTurnDefenseIntents={setTurnDefenseIntents}
            turnDamageTotals={turnDamageTotals}
            setTurnDamageTotals={setTurnDamageTotals}
            useCriticalInjurySystem={useCriticalInjurySystem}
            setUseCriticalInjurySystem={setUseCriticalInjurySystem}
            onManualHealthChange={handleManualHealthChange}
          />
        );
      case 'items':
        return <ItemsPage />;
      default:
        return null;
    }
  }

  return (
    <div className="min-h-screen bg-gray-100 text-gray-800 font-sans p-4 sm:p-6 md:p-8">
      <div className="max-w-7xl mx-auto">
        <header className="mb-8 p-4 bg-white/80 backdrop-blur-sm rounded-xl shadow-md flex flex-col sm:flex-row justify-between items-center gap-4 sticky top-4 z-10">
          <div className="flex items-center gap-3">
            <SwordsIcon className="h-8 w-8 text-green-600" />
            <h1 className="text-2xl sm:text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-green-600 to-green-800">
              TRPG 전투 계산기
            </h1>
          </div>
          <nav className="flex gap-2 bg-gray-200/50 p-1 rounded-lg">
            <NavButton targetPage="setup">프로필 설정</NavButton>
            <NavButton targetPage="calculator">전투 계산기</NavButton>
            <NavButton targetPage="items">아이템 설정</NavButton>
          </nav>
        </header>

        <main>
          {renderPage()}
        </main>
      </div>
    </div>
  );
};

export default App;