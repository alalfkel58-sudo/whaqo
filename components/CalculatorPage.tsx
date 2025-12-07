import React, { useState, useMemo } from 'react';
import type { CharacterProfile, Combatant, Team, Action, DefendStat, SecondaryAction } from '../types';
import { ActionType } from '../types';
import { PlusIcon, TrashIcon } from './icons';

interface CombatantStatusProps {
    title: string;
    combatants: Combatant[];
    team: Team;
    onHealthChange: (combatantId: string, newHealth: string) => void;
}

const CombatantStatus: React.FC<CombatantStatusProps> = ({ title, combatants, team, onHealthChange }) => {
    const [editingHealth, setEditingHealth] = useState<Record<string, string>>({});

    const handleHealthInputChange = (id: string, value: string) => {
        setEditingHealth(prev => ({ ...prev, [id]: value }));
    };
    
    const handleHealthInputBlur = (id: string, currentHealth: number) => {
        const editedValue = editingHealth[id];
        if (editedValue !== undefined && editedValue !== String(currentHealth)) {
            onHealthChange(id, editedValue);
        }
        setEditingHealth(prev => {
            const newState = {...prev};
            delete newState[id];
            return newState;
        });
    }

    const handleHealthInputKeyDown = (event: React.KeyboardEvent<HTMLInputElement>, id: string, currentHealth: number) => {
        if (event.key === 'Enter') {
            handleHealthInputBlur(id, currentHealth);
            event.currentTarget.blur();
        }
    }

    return (
        <div className="bg-white p-4 rounded-xl shadow-md">
            <h3 className={`text-xl font-bold mb-3 ${team === 'ally' ? 'text-blue-600' : 'text-red-600'}`}>{title}</h3>
            <div className="space-y-3">
                {combatants.map(c => (
                    <div key={c.uniqueId}>
                        <div className="flex justify-between items-baseline mb-1">
                            <div className="flex items-center gap-2">
                                <span className="font-semibold text-gray-700">{c.displayName}</span>
                                {c.isInfected && <span className="text-xs font-bold text-white bg-red-600 px-2 py-0.5 rounded-full">감염</span>}
                            </div>
                             <div className="flex items-center gap-1 text-sm font-mono text-gray-500">
                                <input
                                    type="number"
                                    value={editingHealth[c.uniqueId] ?? c.currentHealth}
                                    onChange={(e) => handleHealthInputChange(c.uniqueId, e.target.value)}
                                    onBlur={() => handleHealthInputBlur(c.uniqueId, c.currentHealth)}
                                    onKeyDown={(e) => handleHealthInputKeyDown(e, c.uniqueId, c.currentHealth)}
                                    className="w-16 bg-gray-100 rounded text-right p-1 focus:ring-1 focus:ring-green-500 outline-none border-transparent"
                                    aria-label={`${c.displayName} 현재 체력`}
                                />
                                <span>/ {c.stats.health}</span>
                            </div>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2.5">
                            <div 
                                className={`h-2.5 rounded-full transition-all duration-500 ${c.currentHealth / c.stats.health > 0.5 ? 'bg-green-500' : c.currentHealth / c.stats.health > 0.2 ? 'bg-yellow-500' : 'bg-red-500'}`} 
                                style={{ width: `${Math.max(0, (c.currentHealth / c.stats.health) * 100)}%` }}>
                            </div>
                        </div>
                    </div>
                ))}
                 {combatants.length === 0 && <p className="text-gray-500 text-sm">전투원이 없습니다.</p>}
            </div>
        </div>
    );
};

interface CalculatorPageProps {
  allyProfiles: CharacterProfile[];
  enemyProfiles: CharacterProfile[];
  allyCombatants: Combatant[];
  setAllyCombatants: React.Dispatch<React.SetStateAction<Combatant[]>>;
  enemyCombatants: Combatant[];
  setEnemyCombatants: React.Dispatch<React.SetStateAction<Combatant[]>>;
  actions: Action[];
  setActions: React.Dispatch<React.SetStateAction<Action[]>>;
  initiative: Team | null;
  setInitiative: React.Dispatch<React.SetStateAction<Team | null>>;
  turnLog: string[];
  setTurnLog: React.Dispatch<React.SetStateAction<string[]>>;
  turnNumber: number;
  setTurnNumber: React.Dispatch<React.SetStateAction<number>>;
  isBattleOver: boolean;
  setIsBattleOver: React.Dispatch<React.SetStateAction<boolean>>;
  turnPhase: 'PRE_BATTLE' | 'INITIATIVE_ACTIONS' | 'COUNTER_ACTIONS';
  setTurnPhase: React.Dispatch<React.SetStateAction<'PRE_BATTLE' | 'INITIATIVE_ACTIONS' | 'COUNTER_ACTIONS'>>;
  turnDefenseIntents: { defender: Combatant; target: Combatant; reductionAmount: number }[];
  setTurnDefenseIntents: React.Dispatch<React.SetStateAction<{ defender: Combatant; target: Combatant; reductionAmount: number }[]>>;
  turnDamageTotals: Record<string, number>;
  setTurnDamageTotals: React.Dispatch<React.SetStateAction<Record<string, number>>>;
  useCriticalInjurySystem: boolean;
  setUseCriticalInjurySystem: React.Dispatch<React.SetStateAction<boolean>>;
  onManualHealthChange: (combatantId: string, newHealth: string) => void;
}

interface TurnIntents {
  damageIntents: { attacker: Combatant; target: Combatant; damage: number; logSuffix: string }[];
  defenseIntents: { defender: Combatant; target: Combatant; reductionAmount: number }[];
  escapedCombatantIds: Set<string>;
}


const CalculatorPage: React.FC<CalculatorPageProps> = (props) => {
  const {
    allyProfiles, enemyProfiles,
    allyCombatants, setAllyCombatants,
    enemyCombatants, setEnemyCombatants,
    actions, setActions,
    initiative, setInitiative,
    turnLog, setTurnLog,
    turnNumber, setTurnNumber,
    isBattleOver, setIsBattleOver,
    turnPhase, setTurnPhase,
    turnDefenseIntents, setTurnDefenseIntents,
    turnDamageTotals, setTurnDamageTotals,
    useCriticalInjurySystem, setUseCriticalInjurySystem,
    onManualHealthChange
  } = props;


  const allCombatants = useMemo(() => [...allyCombatants, ...enemyCombatants], [allyCombatants, enemyCombatants]);

  const addCombatant = (profileId: string, team: Team) => {
    const profile = team === 'ally' ? allyProfiles.find(p => p.id === profileId) : enemyProfiles.find(p => p.id === profileId);
    if (!profile || !profile.name) {
      alert('이름이 없는 캐릭터는 추가할 수 없습니다.');
      return;
    }

    const existingCount = (team === 'ally' ? allyCombatants : enemyCombatants).filter(c => c.id === profileId).length;
    const suffix = existingCount > 0 ? ` ${String.fromCharCode(65 + existingCount)}` : '';
    const displayName = `${profile.name}${suffix}`;
    const uniqueId = `${profile.id}_${Date.now()}_${Math.random()}`;

    const newCombatant: Combatant = {
      ...profile,
      uniqueId,
      displayName,
      team,
      currentHealth: profile.stats.health,
      isInfected: false,
    };

    if (team === 'ally') {
      setAllyCombatants([...allyCombatants, newCombatant]);
    } else {
      setEnemyCombatants([...enemyCombatants, newCombatant]);
    }
  };

  const removeCombatant = (uniqueId: string) => {
    setAllyCombatants(allyCombatants.filter(c => c.uniqueId !== uniqueId));
    setEnemyCombatants(enemyCombatants.filter(c => c.uniqueId !== uniqueId));
    setActions(actions.filter(a => a.combatantId !== uniqueId));
  };

  const determineInitiative = () => {
    if (allyCombatants.length === 0 || enemyCombatants.length === 0) {
      alert('전투를 시작하려면 아군과 적군이 모두 1명 이상 있어야 합니다.');
      return;
    }
    const allyAgility = allyCombatants.reduce((sum, c) => sum + c.stats.agility, 0);
    const enemyAgility = enemyCombatants.reduce((sum, c) => sum + c.stats.agility, 0);
    const newInitiative = allyAgility >= enemyAgility ? 'ally' : 'enemy';
    setInitiative(newInitiative);
    setTurnLog([`선공 결정! ${newInitiative === 'ally' ? '아군' : '적군'}이 선공입니다.`]);
    setActions([]);
    setTurnNumber(1);
    setIsBattleOver(false);
    setTurnPhase('INITIATIVE_ACTIONS');
    setTurnDefenseIntents([]);
    setTurnDamageTotals({});
  };

  const updateAction = (combatantId: string, newActionPart: Partial<Action>) => {
    const existingAction = actions.find(a => a.combatantId === combatantId) || { combatantId, type: ActionType.NONE };
    
    let updatedAction: Action = { ...existingAction };

    if (newActionPart.secondaryAction) {
        updatedAction.secondaryAction = { ...(existingAction.secondaryAction || { type: ActionType.NONE }), ...newActionPart.secondaryAction };
        delete newActionPart.secondaryAction;
    }

    updatedAction = { ...updatedAction, ...newActionPart };
    
    // If action type has changed...
    if ('type' in newActionPart && newActionPart.type !== existingAction.type) {
        // Reset specific fields on type change
        updatedAction.targetId = '';
        updatedAction.defendStat = 'strength';
        delete updatedAction.secondaryAction;
        delete updatedAction.observationResult;

        if (newActionPart.type === ActionType.OBSERVE) {
            const combatant = allCombatants.find(c => c.uniqueId === combatantId);
            if (combatant) {
                const chances: { [key: number]: number } = { 1: 0.0, 2: 0.2, 3: 0.4, 4: 0.6, 5: 0.8 };
                const perception = combatant.stats.perception;
                const successChance = chances[perception] || (perception > 5 ? 0.8 : 0);
                updatedAction.observationResult = Math.random() < successChance ? 'success' : 'failure';
                updatedAction.secondaryAction = { type: ActionType.NONE };
            }
        }
    }

    const existingActionIndex = actions.findIndex(a => a.combatantId === combatantId);
    if (existingActionIndex > -1) {
      setActions(actions.map(a => a.combatantId === combatantId ? updatedAction : a));
    } else {
      setActions([...actions, updatedAction]);
    }
  };

  const randomizeEnemyActions = () => {
    let newActions = [...actions];
    enemyCombatants.forEach(enemy => {
        if (enemy.currentHealth <= 0) return;
        const possibleTargets = allyCombatants.filter(a => a.currentHealth > 0);
        if (possibleTargets.length === 0) return;

        const target = possibleTargets[Math.floor(Math.random() * possibleTargets.length)];
        const action: Action = {
            combatantId: enemy.uniqueId,
            type: ActionType.ATTACK,
            targetId: target.uniqueId
        };
        
        const existingActionIndex = newActions.findIndex(a => a.combatantId === enemy.uniqueId);
        if(existingActionIndex > -1) {
            newActions[existingActionIndex] = action;
        } else {
            newActions.push(action);
        }
    });
    setActions(newActions);
  };
  
  const getActionBonus = (combatant: Combatant, actionType: ActionType): { bonus: number, logSuffix: string } => {
    if (useCriticalInjurySystem && combatant.currentHealth < 20 && (actionType === ActionType.ATTACK || actionType === ActionType.DEFEND)) {
      if (Math.random() < 0.7) { // 70% chance for weakened
        return { bonus: 5, logSuffix: ' (약화)' };
      } else { // 30% chance for desperate struggle
        return { bonus: 20, logSuffix: ' (발악)' };
      }
    }
    return { bonus: 10, logSuffix: '' };
  };

  const processAction = (
    combatant: Combatant,
    action: Omit<Action, 'combatantId'> | SecondaryAction,
    log: string[],
    intents: TurnIntents
  ) => {
    switch (action.type) {
        case ActionType.ATTACK: {
            const target = allCombatants.find(c => c.uniqueId === action.targetId);
            if (target && target.currentHealth > 0) {
                const { bonus, logSuffix } = getActionBonus(combatant, action.type);
                const randomMultiplier = Math.floor(Math.random() * 3) + 1;
                const damage = combatant.stats.strength * randomMultiplier + bonus;
                intents.damageIntents.push({ attacker: combatant, target, damage, logSuffix });
            }
            break;
        }
        case ActionType.DEFEND: {
            const target = allCombatants.find(c => c.uniqueId === action.targetId);
             if (target && target.currentHealth > 0) {
                const { bonus, logSuffix } = getActionBonus(combatant, action.type);
                const statToUse = action.defendStat === 'agility' ? combatant.stats.agility : combatant.stats.strength;
                const randomMultiplier = Math.floor(Math.random() * 4);
                const reductionAmount = statToUse * randomMultiplier + bonus;
                intents.defenseIntents.push({ defender: combatant, target, reductionAmount: reductionAmount });
                log.push(`🛡️ ${combatant.displayName}(이)가 ${target.displayName}을(를) 방어합니다! 이번 턴에 이 캐릭터가 공격받을 시 최대 ${reductionAmount}만큼 피해가 경감됩니다${logSuffix}.`);
             }
            break;
        }
        case ActionType.ESCAPE: {
            const escapeChance = Math.min(5, combatant.stats.agility) * 0.2;
            if (Math.random() < escapeChance) {
                log.push(`💨 ${combatant.displayName} 도주 시도... 성공! 전투에서 이탈합니다.`);
                intents.escapedCombatantIds.add(combatant.uniqueId);
            } else {
                log.push(`❌ ${combatant.displayName} 도주 시도... 실패.`);
            }
            break;
        }
    }
  }
  
  const resolveDamage = (damageIntents: TurnIntents['damageIntents'], defenseIntents: TurnIntents['defenseIntents'], log: string[]): { healthChanges: Record<string, number>, netDamage: Record<string, number> } => {
    const healthChanges: Record<string, number> = {};
    const netDamage: Record<string, number> = {};

    // Clone defense intents to mutate them safely
    const defensePool = JSON.parse(JSON.stringify(defenseIntents));

    damageIntents.forEach(({ attacker, target, damage, logSuffix }) => {
        if (target.currentHealth <= 0) return;

        let remainingDamage = damage;
        let totalReduction = 0;

        // Find and consume applicable defenses
        for (const defense of defensePool) {
            if (defense.target.uniqueId === target.uniqueId && defense.reductionAmount > 0) {
                const reduction = Math.min(remainingDamage, defense.reductionAmount);
                remainingDamage -= reduction;
                defense.reductionAmount -= reduction;
                totalReduction += reduction;
                if (remainingDamage <= 0) break;
            }
        }

        log.push(`💥 ${attacker.displayName}(이)가 ${target.displayName}에게 공격! ${damage}의 데미지${logSuffix}.`);
        if (totalReduction > 0) {
            log.push(`🛡️ ${target.displayName}의 방어 효과! ${totalReduction}의 피해를 경감했습니다.`);
        }

        healthChanges[target.uniqueId] = (healthChanges[target.uniqueId] || 0) - remainingDamage;
        netDamage[target.uniqueId] = (netDamage[target.uniqueId] || 0) + remainingDamage;
    });

    return { healthChanges, netDamage };
  };

  const executeInitiativePhase = () => {
    const newLog: string[] = [`--- 턴 ${turnNumber} (선공) ---`];
    const intents: TurnIntents = { damageIntents: [], defenseIntents: [], escapedCombatantIds: new Set() };
    const initiativeTeam = initiative === 'ally' ? allyCombatants : enemyCombatants;
    
    initiativeTeam.forEach(combatant => {
        if (combatant.currentHealth <= 0) return;
        const action = actions.find(a => a.combatantId === combatant.uniqueId);
        if (!action || action.type === ActionType.NONE) return;

        if (action.type === ActionType.OBSERVE) {
            const target = allCombatants.find(c => c.uniqueId === action.targetId);
            if (!target) {
                newLog.push(`🤔 ${combatant.displayName}(은)는 관찰 대상을 지정하지 않아 턴을 마칩니다.`);
            } else {
                if (action.observationResult === 'success') {
                    newLog.push(`🧐 ${combatant.displayName} 관찰 성공! ${target.displayName}의 행동을 예측했습니다. 추가 행동을 실행합니다.`);
                    if (action.secondaryAction && action.secondaryAction.type !== ActionType.NONE) {
                        processAction(combatant, action.secondaryAction, newLog, intents);
                    } else {
                        newLog.push(`   ${combatant.displayName}(은)는 추가 행동을 선택하지 않았습니다.`);
                    }
                } else {
                    newLog.push(`🤔 ${combatant.displayName}(이)가 ${target.displayName}을(를) 관찰했지만 실패하여 턴을 마칩니다.`);
                }
            }
        } else {
            processAction(combatant, action, newLog, intents);
        }
    });

    const { healthChanges, netDamage } = resolveDamage(intents.damageIntents, intents.defenseIntents, newLog);

    const updateCombatants = (combatants: Combatant[]): Combatant[] => {
      return combatants
        .map(c => {
          const change = healthChanges[c.uniqueId] || 0;
          const newHealth = c.currentHealth + change;
          return { ...c, currentHealth: Math.max(0, newHealth) };
        })
        .filter(c => !intents.escapedCombatantIds.has(c.uniqueId));
    };

    const previousAllCombatants = [...allyCombatants, ...enemyCombatants];
    const nextAllyCombatants = updateCombatants(allyCombatants);
    const nextEnemyCombatants = updateCombatants(enemyCombatants);
    
    newLog.push('--- 선공 페이즈 결과 ---');
    previousAllCombatants.forEach(c => {
      const updated = [...nextAllyCombatants, ...nextEnemyCombatants].find(uc => uc.uniqueId === c.uniqueId);
       if (intents.escapedCombatantIds.has(c.uniqueId)) {
        newLog.push(`- ${c.displayName}(이)가 전투에서 이탈했습니다.`);
      } else if (updated && updated.currentHealth !== c.currentHealth) {
          newLog.push(`- ${c.displayName}: HP ${c.currentHealth} → ${updated.currentHealth}`);
          if (updated.currentHealth === 0) {
            newLog.push(`  💀 ${c.displayName}(이)가 쓰러졌습니다!`);
          }
      }
    });

    setAllyCombatants(nextAllyCombatants);
    setEnemyCombatants(nextEnemyCombatants);
    setTurnDefenseIntents(intents.defenseIntents); // Store defenses for next phase
    setTurnDamageTotals(netDamage);
    setTurnLog(prev => [...prev, ...newLog]);
    setTurnPhase('COUNTER_ACTIONS');
  };

  const executeCounterPhaseAndResolve = () => {
    const newLog: string[] = [`--- 턴 ${turnNumber} (후공 및 결과) ---`];
    const counterIntents: TurnIntents = { damageIntents: [], defenseIntents: [], escapedCombatantIds: new Set() };
    const counterTeam = initiative === 'ally' ? enemyCombatants : allyCombatants;

    counterTeam.forEach(combatant => {
        if (combatant.currentHealth <= 0) return;
        const action = actions.find(a => a.combatantId === combatant.uniqueId);
        if (!action || action.type === ActionType.NONE) return;

        if (action.type === ActionType.OBSERVE) {
            const target = allCombatants.find(c => c.uniqueId === action.targetId);
             if (!target) {
                newLog.push(`🤔 ${combatant.displayName}(은)는 관찰 대상을 지정하지 않아 턴을 마칩니다.`);
            } else {
                if (action.observationResult === 'success') {
                    newLog.push(`🧐 ${combatant.displayName} 관찰 성공! ${target.displayName}의 행동을 예측했습니다. 추가 행동을 실행합니다.`);
                    if (action.secondaryAction && action.secondaryAction.type !== ActionType.NONE) {
                        processAction(combatant, action.secondaryAction, newLog, counterIntents);
                    } else {
                        newLog.push(`   ${combatant.displayName}(은)는 추가 행동을 선택하지 않았습니다.`);
                    }
                } else {
                    newLog.push(`🤔 ${combatant.displayName}(이)가 ${target.displayName}을(를) 관찰했지만 실패하여 턴을 마칩니다.`);
                }
            }
        } else {
            processAction(combatant, action, newLog, counterIntents);
        }
    });
    
    const allDefenseIntentsThisTurn = [...turnDefenseIntents, ...counterIntents.defenseIntents];
    const { healthChanges, netDamage: counterNetDamage } = resolveDamage(counterIntents.damageIntents, allDefenseIntentsThisTurn, newLog);

    const totalTurnNetDamage = {...turnDamageTotals};
    Object.keys(counterNetDamage).forEach(id => {
        totalTurnNetDamage[id] = (totalTurnNetDamage[id] || 0) + counterNetDamage[id];
    });

    const newInfections = new Set<string>();
    Object.keys(totalTurnNetDamage).forEach(targetId => {
        const netDamage = totalTurnNetDamage[targetId];
        const target = allCombatants.find(c => c.uniqueId === targetId);
        if (target && netDamage >= 20 && !target.isInfected) {
            if (Math.random() < 0.5) {
                newLog.push(`☣️ ${target.displayName}(이)가 턴 동안 총 ${netDamage}의 순수 피해를 입어 감염 위험에 노출됩니다! (저항 체크)`);
                const luckChances: { [key: number]: number } = { 1: 0.0, 2: 0.2, 3: 0.4, 4: 0.6, 5: 0.8 };
                const luck = target.stats.luck;
                const resistChance = luckChances[luck] || (luck > 5 ? 0.8 : 0);
                if (Math.random() < resistChance) {
                    newLog.push(`✨ 행운(${luck}) 덕분에 감염을 막아냈습니다!`);
                } else {
                    newLog.push(`💀 저항 실패... ${target.displayName}(이)가 감염되었습니다!`);
                    newInfections.add(target.uniqueId);
                }
            }
        }
    });
    
    const allEscapedIdsThisTurn = counterIntents.escapedCombatantIds;

    const updateAndFilterCombatants = (combatants: Combatant[]): Combatant[] => {
      return combatants
        .map(c => {
          const change = healthChanges[c.uniqueId] || 0;
          const newHealth = c.currentHealth + change;
          const becomesInfected = newInfections.has(c.uniqueId);
          return { ...c, currentHealth: Math.max(0, newHealth), isInfected: c.isInfected || becomesInfected };
        })
        .filter(c => !allEscapedIdsThisTurn.has(c.uniqueId));
    };

    const previousAllCombatants = [...allyCombatants, ...enemyCombatants];
    const nextAllyCombatants = updateAndFilterCombatants(allyCombatants);
    const nextEnemyCombatants = updateAndFilterCombatants(enemyCombatants);
    
    newLog.push('--- 턴 종료: 상태 변화 ---');
    previousAllCombatants.forEach(c => {
      const updated = [...nextAllyCombatants, ...nextEnemyCombatants].find(uc => uc.uniqueId === c.uniqueId);
      if (allEscapedIdsThisTurn.has(c.uniqueId)) {
        newLog.push(`- ${c.displayName}(이)가 전투에서 이탈했습니다.`);
      } else if (updated) {
        if (updated.currentHealth !== c.currentHealth) {
          newLog.push(`- ${c.displayName}: HP ${c.currentHealth} → ${updated.currentHealth}`);
          if (updated.currentHealth === 0) {
            newLog.push(`  💀 ${c.displayName}(이)가 쓰러졌습니다!`);
          }
        }
        if (updated.isInfected && !c.isInfected) {
          newLog.push(`- ${c.displayName}: 상태가 '감염'으로 변경되었습니다.`);
        }
      }
    });

    const livingAllies = nextAllyCombatants.filter(c => c.currentHealth > 0);
    const livingEnemies = nextEnemyCombatants.filter(c => c.currentHealth > 0);
    
    setAllyCombatants(nextAllyCombatants);
    setEnemyCombatants(nextEnemyCombatants);

    if (livingAllies.length === 0) {
        newLog.push('--- ⚔️ 전투 종료: 모든 아군이 쓰러졌습니다. 패배! ---');
        setIsBattleOver(true);
    } else if (livingEnemies.length === 0) {
        newLog.push('--- 🎉 전투 종료: 모든 적군을 쓰러뜨렸습니다. 승리! ---');
        setIsBattleOver(true);
    } else {
        const nextAllyAgility = livingAllies.reduce((sum, c) => sum + c.stats.agility, 0);
        const nextEnemyAgility = livingEnemies.reduce((sum, c) => sum + c.stats.agility, 0);
        const nextInitiative = nextAllyAgility >= nextEnemyAgility ? 'ally' : 'enemy';
        if (nextInitiative !== initiative) {
            newLog.push(`⚡ 민첩 총합의 변화로 다음 턴부터 ${nextInitiative === 'ally' ? '아군' : '적군'}이 선공합니다.`);
            setInitiative(nextInitiative);
        }
    }

    setTurnLog(prev => [...prev, ...newLog]);
    setActions([]);
    setTurnNumber(prev => prev + 1);
    setTurnPhase('INITIATIVE_ACTIONS');
    setTurnDefenseIntents([]);
    setTurnDamageTotals({});
  };


  const renderCombatantSetup = (team: Team) => {
    const profiles = team === 'ally' ? allyProfiles : enemyProfiles;
    const combatants = team === 'ally' ? allyCombatants : enemyCombatants;
    const [selectedProfile, setSelectedProfile] = useState('');

    return (
      <div className="bg-white p-4 rounded-xl shadow-md">
        <h3 className={`text-xl font-bold mb-2 ${team === 'ally' ? 'text-blue-600' : 'text-red-600'}`}>
          {team === 'ally' ? '아군' : '적군'} 추가
        </h3>
        <div className="flex gap-2">
          <select value={selectedProfile} onChange={e => setSelectedProfile(e.target.value)} className="flex-grow bg-gray-100 rounded p-2 focus:ring-2 focus:ring-green-500 outline-none border border-transparent focus:border-green-500">
            <option value="">캐릭터 선택...</option>
            {profiles.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <button onClick={() => selectedProfile && addCombatant(selectedProfile, team)} className="px-3 py-2 bg-green-600 text-white hover:bg-green-700 rounded-md font-semibold transition-colors"><PlusIcon className="h-5 w-5"/></button>
        </div>
        <ul className="mt-4 space-y-2">
          {combatants.map(c => (
            <li key={c.uniqueId} className="flex justify-between items-center bg-gray-50 p-2 rounded-md">
                <div className="flex items-center gap-2">
                    <span>{c.displayName} (HP: {c.currentHealth}/{c.stats.health})</span>
                    {c.isInfected && <span className="text-xs font-bold text-white bg-red-600 px-2 py-0.5 rounded-full">감염</span>}
                </div>
              <button onClick={() => removeCombatant(c.uniqueId)} className="p-1 text-red-500 hover:text-red-700"><TrashIcon className="h-4 w-4"/></button>
            </li>
          ))}
        </ul>
      </div>
    );
  };
  
  const renderActionRow = (combatant: Combatant, disabled: boolean) => {
    if(combatant.currentHealth <= 0) return null;
    
    const hasInitiative = combatant.team === initiative;
    const currentAction = actions.find(a => a.combatantId === combatant.uniqueId) || { type: ActionType.NONE };
    const attackTargets = (combatant.team === 'ally' ? enemyCombatants : allyCombatants).filter(c=>c.currentHealth>0);
    const defenseTargets = (combatant.team === 'ally' ? allyCombatants : enemyCombatants).filter(c => c.currentHealth > 0);

    const secondaryAction = currentAction.secondaryAction || { type: ActionType.NONE };

    return (
        <tr key={combatant.uniqueId} className="border-b border-gray-200 last:border-b-0">
            <td className={`p-3 font-semibold ${combatant.isInfected ? 'text-gray-500' : (combatant.team === 'ally' ? 'text-blue-600' : 'text-red-600')}`}>
                <div className="flex items-center gap-2">
                    {combatant.displayName}
                    {combatant.isInfected && <span className="text-xs font-bold text-white bg-red-600 px-2 py-0.5 rounded-full">감염</span>}
                </div>
            </td>
            <td className="p-3">
                <select value={currentAction.type} disabled={disabled} onChange={e => updateAction(combatant.uniqueId, { type: e.target.value as ActionType })} className="w-full bg-gray-100 rounded p-2 focus:ring-2 focus:ring-green-500 outline-none border border-transparent focus:border-green-500 disabled:bg-gray-200">
                    {Object.values(ActionType).map(t => <option key={t} value={t} disabled={t === ActionType.DEFEND && !hasInitiative}>{t}</option>)}
                </select>
            </td>
            <td className="p-3">
                {currentAction.type === ActionType.ATTACK && (
                    <select value={currentAction.targetId} disabled={disabled} onChange={e => updateAction(combatant.uniqueId, { targetId: e.target.value })} className="w-full bg-gray-100 rounded p-2 focus:ring-2 focus:ring-green-500 outline-none border border-transparent focus:border-green-500 disabled:bg-gray-200">
                        <option value="">대상 선택</option>
                        {attackTargets.map(t => <option key={t.uniqueId} value={t.uniqueId}>{t.displayName}</option>)}
                    </select>
                )}
                {currentAction.type === ActionType.DEFEND && (
                    <div className="flex flex-wrap gap-2 items-center">
                        <select value={currentAction.targetId} disabled={disabled} onChange={e => updateAction(combatant.uniqueId, { targetId: e.target.value })} className="flex-grow min-w-[120px] bg-gray-100 rounded p-2 focus:ring-2 focus:ring-green-500 outline-none border border-transparent focus:border-green-500 disabled:bg-gray-200">
                            <option value="">대상 선택</option>
                            {defenseTargets.map(t => <option key={t.uniqueId} value={t.uniqueId}>{t.displayName}</option>)}
                        </select>
                        <div className="flex gap-4 text-sm items-center">
                          <label className="flex items-center"><input type="radio" name={`defend_stat_${combatant.uniqueId}`} value="strength" checked={!currentAction.defendStat || currentAction.defendStat === 'strength'} disabled={disabled} onChange={e => updateAction(combatant.uniqueId, { defendStat: e.target.value as DefendStat })} className="mr-1 accent-green-600"/> 근력</label>
                          <label className="flex items-center"><input type="radio" name={`defend_stat_${combatant.uniqueId}`} value="agility" checked={currentAction.defendStat === 'agility'} disabled={disabled} onChange={e => updateAction(combatant.uniqueId, { defendStat: e.target.value as DefendStat })} className="mr-1 accent-green-600"/> 민첩</label>
                        </div>
                    </div>
                )}
                {currentAction.type === ActionType.OBSERVE && (
                    <div className="space-y-2">
                        <select value={currentAction.targetId || ''} disabled={disabled} onChange={e => updateAction(combatant.uniqueId, { targetId: e.target.value })} className="w-full bg-gray-100 rounded p-2 focus:ring-2 focus:ring-green-500 outline-none border border-transparent focus:border-green-500 disabled:bg-gray-200">
                            <option value="">관찰 대상 선택</option>
                            {attackTargets.map(t => <option key={t.uniqueId} value={t.uniqueId}>{t.displayName}</option>)}
                        </select>
                        
                        {currentAction.observationResult === 'success' && (
                            <div className="p-2 border-l-4 border-green-200 bg-green-50/50 rounded-r-md space-y-2">
                                <p className="text-sm font-semibold text-green-600">🧐 관찰 성공! 추가 행동을 선택하세요.</p>
                                <div className="flex flex-wrap gap-2 items-center">
                                    <select
                                        value={secondaryAction.type}
                                        disabled={disabled}
                                        onChange={e => updateAction(combatant.uniqueId, { secondaryAction: { type: e.target.value as ActionType, targetId: '', defendStat: 'strength' }})}
                                        className="min-w-[120px] bg-gray-100 rounded p-2 focus:ring-2 focus:ring-green-500 outline-none border border-transparent focus:border-green-500 disabled:bg-gray-200"
                                    >
                                        <option value={ActionType.NONE}>행동 없음</option>
                                        {[ActionType.ATTACK, ActionType.DEFEND, ActionType.ESCAPE].map(t => <option key={t} value={t} disabled={t === ActionType.DEFEND && !hasInitiative}>{t}</option>)}
                                    </select>
                                    
                                    {secondaryAction.type === ActionType.ATTACK && (
                                        <select value={secondaryAction.targetId} disabled={disabled} onChange={e => updateAction(combatant.uniqueId, { secondaryAction: { ...secondaryAction, targetId: e.target.value } })} className="w-full sm:w-auto flex-grow bg-gray-100 rounded p-2 focus:ring-2 focus:ring-green-500 outline-none border border-transparent focus:border-green-500 disabled:bg-gray-200">
                                            <option value="">대상 선택</option>
                                            {attackTargets.map(t => <option key={t.uniqueId} value={t.uniqueId}>{t.displayName}</option>)}
                                        </select>
                                    )}
                                    {secondaryAction.type === ActionType.DEFEND && (
                                        <div className="flex flex-wrap gap-2 items-center">
                                            <select value={secondaryAction.targetId} disabled={disabled} onChange={e => updateAction(combatant.uniqueId, { secondaryAction: { ...secondaryAction, targetId: e.target.value } })} className="flex-grow min-w-[120px] bg-gray-100 rounded p-2 focus:ring-2 focus:ring-green-500 outline-none border border-transparent focus:border-green-500 disabled:bg-gray-200">
                                                <option value="">대상 선택</option>
                                                {defenseTargets.map(t => <option key={t.uniqueId} value={t.uniqueId}>{t.displayName}</option>)}
                                            </select>
                                            <div className="flex gap-4 text-sm items-center">
                                                <label className="flex items-center"><input type="radio" name={`sec_defend_stat_${combatant.uniqueId}`} value="strength" checked={!secondaryAction.defendStat || secondaryAction.defendStat === 'strength'} disabled={disabled} onChange={e => updateAction(combatant.uniqueId, { secondaryAction: { ...secondaryAction, defendStat: e.target.value as DefendStat } })} className="mr-1 accent-green-600"/> 근력</label>
                                                <label className="flex items-center"><input type="radio" name={`sec_defend_stat_${combatant.uniqueId}`} value="agility" checked={secondaryAction.defendStat === 'agility'} disabled={disabled} onChange={e => updateAction(combatant.uniqueId, { secondaryAction: { ...secondaryAction, defendStat: e.target.value as DefendStat } })} className="mr-1 accent-green-600"/> 민첩</label>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}
                        {currentAction.observationResult === 'failure' && (
                             <p className="p-2 text-sm font-semibold text-red-500">🤔 관찰 실패...</p>
                        )}
                    </div>
                )}
            </td>
        </tr>
    );
  };

  return (
    <div className="space-y-8">
      <details className="bg-white rounded-xl shadow-md overflow-hidden group">
        <summary className="p-4 flex justify-between items-center cursor-pointer list-none bg-gray-50 hover:bg-gray-100 transition-colors">
          <h2 className="text-xl font-bold text-gray-700">기본 전투 룰 및 공식</h2>
          <svg className="w-6 h-6 text-gray-500 transition-transform duration-300 group-open:rotate-180" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
          </svg>
        </summary>
        <div className="p-6 border-t border-gray-200 text-gray-600 space-y-4">
          <section>
            <h3 className="font-bold text-lg text-green-700 mb-2">1. 선공 결정</h3>
            <p>전투 시작 시, 각 팀의 모든 전투원들의 <strong>민첩</strong> 총합을 비교합니다. 더 높은 팀이 해당 턴의 선공권을 가집니다. 다음 턴의 선공권은 턴 종료 시점의 생존자들의 민첩 총합으로 다시 결정됩니다.</p>
          </section>
          <section>
            <h3 className="font-bold text-lg text-green-700 mb-2">2. 행동 공식</h3>
            <ul className="list-disc list-inside space-y-2 pl-2">
              <li><strong>공격:</strong> <code>근력 * (1~3 랜덤 정수) + 10</code> 의 피해를 입힙니다.</li>
              <li><strong>방어:</strong> <code>(선택 스탯: 근력 or 민첩) * (0~3 랜덤 정수) + 10</code> 만큼의 피해를 1회 막아내는 방어막을 대상에게 부여합니다. 방어는 선공 팀만 사용할 수 있습니다.</li>
              <li><strong>관찰:</strong> <strong>관찰력</strong> 스탯에 따라 성공 확률이 결정됩니다. 성공 시 추가 행동을 할 수 있습니다.
                <ul className="list-['-_'] list-inside pl-6 mt-1 text-sm">
                  <li>관찰력 1: 0%</li>
                  <li>관찰력 2: 20%</li>
                  <li>관찰력 3: 40%</li>
                  <li>관찰력 4: 60%</li>
                  <li>관찰력 5 이상: 80%</li>
                </ul>
              </li>
              <li><strong>도주:</strong> <strong>민첩</strong> 스탯에 따라 성공 확률이 결정됩니다 (최대 5까지 적용). 성공 시 전투에서 이탈합니다.
                 <ul className="list-['-_'] list-inside pl-6 mt-1 text-sm">
                  <li>성공률: <code>min(민첩, 5) * 20%</code></li>
                </ul>
              </li>
            </ul>
          </section>
          <section>
            <h3 className="font-bold text-lg text-green-700 mb-2">3. 특수 시스템</h3>
            <ul className="list-disc list-inside space-y-2 pl-2">
              <li><strong>중상 시스템 (토글로 활성화):</strong> 체력이 20 미만인 캐릭터가 공격/방어 시, 기본 보너스 수치(+10)가 아래와 같이 변동됩니다.
                <ul className="list-['-_'] list-inside pl-6 mt-1 text-sm">
                  <li><strong>약화 (70% 확률):</strong> 보너스가 <strong>5</strong>로 감소합니다.</li>
                  <li><strong>발악 (30% 확률):</strong> 보너스가 <strong>20</strong>으로 증가합니다.</li>
                </ul>
              </li>
              <li><strong>감염 시스템:</strong> 한 턴 동안 <strong>20</strong> 이상의 순수 피해(방어 후 피해)를 입은 캐릭터는 감염 저항 체크를 합니다. <strong>행운</strong> 스탯에 따라 저항 확률이 결정됩니다. 실패 시 '감염' 상태가 됩니다.
                 <ul className="list-['-_'] list-inside pl-6 mt-1 text-sm">
                  <li>행운 1: 0%</li>
                  <li>행운 2: 20%</li>
                  <li>행운 3: 40%</li>
                  <li>행운 4: 60%</li>
                  <li>행운 5 이상: 80%</li>
                </ul>
              </li>
            </ul>
          </section>
           <section>
            <h3 className="font-bold text-lg text-green-700 mb-2">4. 턴 진행</h3>
            <ol className="list-decimal list-inside space-y-1 pl-2">
                <li>선공팀이 행동을 선택하고 실행합니다.</li>
                <li>후공팀이 행동을 선택하고 실행합니다.</li>
                <li>모든 행동의 결과(피해, 상태이상 등)가 최종적으로 계산되고 적용됩니다.</li>
                <li>승리/패배 조건을 확인합니다 (한 쪽 팀이 모두 쓰러지거나 도주).</li>
                <li>다음 턴으로 넘어가며, 다시 선공권을 결정합니다.</li>
            </ol>
          </section>
        </div>
      </details>
      <div className="bg-white p-4 rounded-xl shadow-md flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
              <label htmlFor="critical-injury-toggle" className="flex items-center cursor-pointer">
                  <div className="relative">
                      <input
                          type="checkbox"
                          id="critical-injury-toggle"
                          className="sr-only peer"
                          checked={useCriticalInjurySystem}
                          onChange={e => setUseCriticalInjurySystem(e.target.checked)}
                          aria-describedby="critical-injury-description"
                      />
                      <div className="w-11 h-6 bg-gray-200 rounded-full peer peer-focus:ring-2 peer-focus:ring-green-300 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-green-600"></div>
                  </div>
                  <span className="ml-3 text-lg font-semibold text-gray-700">중상 시스템 적용</span>
              </label>
          </div>
          <p id="critical-injury-description" className="text-sm text-gray-500 text-left sm:text-right">
              체력이 20 미만인 캐릭터의 공격/방어 시 기본 수치(10)가 확률적으로 변동합니다.<br/>
              (70% 확률로 <b>5 (약화)</b>, 30% 확률로 <b>20 (발악)</b>)
          </p>
      </div>
        
      <div className="grid md:grid-cols-2 gap-8">
        {renderCombatantSetup('ally')}
        {renderCombatantSetup('enemy')}
      </div>

      {allCombatants.length > 0 && (
        <div className="text-center">
          <button onClick={determineInitiative} className="px-6 py-3 bg-green-600 text-white hover:bg-green-700 rounded-md font-bold text-lg transition-colors duration-200 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 disabled:bg-gray-400 disabled:shadow-none disabled:transform-none" disabled={initiative !== null && !isBattleOver}>
            {initiative !== null && !isBattleOver ? '전투 진행 중' : '전투 시작'}
          </button>
          {initiative && <p className="mt-4 text-xl font-semibold text-green-700">{initiative === 'ally' ? '아군' : '적군'}이 선공입니다!</p>}
        </div>
      )}
      
      {initiative && (
        <div className="grid md:grid-cols-2 gap-8 mb-8">
          <CombatantStatus title="아군 현황" combatants={allyCombatants} team="ally" onHealthChange={onManualHealthChange} />
          <CombatantStatus title="적군 현황" combatants={enemyCombatants} team="enemy" onHealthChange={onManualHealthChange}/>
        </div>
      )}

      {initiative && !isBattleOver && (
        <div className="bg-white rounded-xl shadow-md p-4 md:p-6">
            <h2 className="text-2xl font-bold mb-4 text-green-700">행동 선택</h2>
            <div className="overflow-x-auto">
                <table className="w-full">
                    <thead>
                        <tr className="border-b border-gray-200">
                            <th className="p-3 text-left text-sm font-semibold text-gray-500 uppercase tracking-wider">캐릭터</th>
                            <th className="p-3 text-left text-sm font-semibold text-gray-500 uppercase tracking-wider">행동</th>
                            <th className="p-3 text-left text-sm font-semibold text-gray-500 uppercase tracking-wider">대상/옵션</th>
                        </tr>
                    </thead>
                    <tbody>
                        {initiative === 'ally' 
                          ? [...allyCombatants, ...enemyCombatants].map(c => renderActionRow(c, turnPhase === 'COUNTER_ACTIONS')) 
                          : [...enemyCombatants, ...allyCombatants].map(c => renderActionRow(c, turnPhase === 'COUNTER_ACTIONS'))}
                    </tbody>
                </table>
            </div>
            <div className="mt-6 flex flex-wrap gap-4 items-center">
                <button onClick={randomizeEnemyActions} disabled={turnPhase === 'COUNTER_ACTIONS'} className="px-4 py-2 bg-red-600 text-white hover:bg-red-700 rounded-md font-semibold transition-colors duration-200 shadow hover:shadow-lg disabled:bg-gray-400">적 행동 랜덤 선택</button>
                
                {turnPhase === 'INITIATIVE_ACTIONS' && (
                  <button onClick={executeInitiativePhase} className="px-6 py-3 bg-green-600 text-white hover:bg-green-700 rounded-md font-bold text-lg transition-colors duration-200 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5">
                    선공팀 행동 실행 ({turnNumber}턴)
                  </button>
                )}
                {turnPhase === 'COUNTER_ACTIONS' && (
                  <button onClick={executeCounterPhaseAndResolve} className="px-6 py-3 bg-blue-600 text-white hover:bg-blue-700 rounded-md font-bold text-lg transition-colors duration-200 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5">
                    후공팀 행동 실행 및 턴 종료
                  </button>
                )}

            </div>
        </div>
      )}

      {turnLog.length > 0 && (
        <div className="bg-white rounded-xl shadow-md p-4 md:p-6">
            <h2 className="text-2xl font-bold mb-4 text-gray-700">결과 로그</h2>
            <div className="bg-gray-50 p-4 rounded-lg font-mono text-sm text-gray-800 space-y-2 max-h-96 overflow-y-auto border border-gray-200">
                {turnLog.map((line, i) => <p key={i} className="whitespace-pre-wrap">{line}</p>)}
            </div>
        </div>
      )}

    </div>
  );
};

export default CalculatorPage;