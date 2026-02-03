import { DaemoFunction } from 'daemo-engine';
import { z } from 'zod';
import 'reflect-metadata';

// Enhanced Pokemon schema with stats
const PokemonSchema = z.object({
    name: z.string().describe('Pokemon name'),
    type: z.string().describe('Pokemon type'),
    hp: z.number().describe('Current HP'),
    maxHp: z.number().describe('Maximum HP'),
    attack: z.number().describe('Attack stat'),
    defense: z.number().describe('Defense stat'),
    speed: z.number().describe('Speed stat'),
    moves: z.array(
        z.object({
            name: z.string().describe('Move name'),
            type: z.string().describe('Move type'),
            power: z.number().describe('Base power'),
            accuracy: z.number().describe('Accuracy (0-100)'),
        })
    ).describe('Available moves'),
    status: z.string().optional().describe('Status condition (burn, paralyze, poison, sleep)'),
});

const BattleStateSchema = z.object({
    myPokemon: PokemonSchema,
    enemyPokemon: PokemonSchema,
    turn: z.number(),
    battleLog: z.array(z.string()),
});

export class BattleFunctions {
    private battleState: any = null;
    private isExecuting: boolean = false;

    @DaemoFunction({
        description: 'Start a new Pokemon battle with stats, moves, and advanced mechanics',
        inputSchema: z.object({
            myPokemon: PokemonSchema,
            enemyPokemon: PokemonSchema,
        }),
        outputSchema: z.object({
            message: z.string(),
            state: z.object({
                myPokemon: PokemonSchema,
                enemyPokemon: PokemonSchema,
                turn: z.number(),
                battleLog: z.array(z.string()),
            }),
        }),
    })
    async startBattle(args: { myPokemon: any; enemyPokemon: any }): Promise<any> {
        try {
            this.battleState = {
                myPokemon: args.myPokemon,
                enemyPokemon: args.enemyPokemon,
                turn: 1,
                battleLog: [
                    `⚔️ Battle started: ${args.myPokemon.name} vs ${args.enemyPokemon.name}!`,
                    `${args.myPokemon.name}: ${args.myPokemon.hp} HP | ATK: ${args.myPokemon.attack} | DEF: ${args.myPokemon.defense} | SPD: ${args.myPokemon.speed}`,
                    `${args.enemyPokemon.name}: ${args.enemyPokemon.hp} HP | ATK: ${args.enemyPokemon.attack} | DEF: ${args.enemyPokemon.defense} | SPD: ${args.enemyPokemon.speed}`,
                ],
            };

            return {
                message: `⚔️ Battle started! ${args.myPokemon.name} (${args.myPokemon.hp} HP) vs ${args.enemyPokemon.name} (${args.enemyPokemon.hp} HP)`,
                state: this.battleState,
            };
        } catch (error: any) {
            console.error('startBattle error:', error);
            throw error;
        }
    }

    @DaemoFunction({
        description: 'Get the current battle state',
        inputSchema: z.object({}),
        outputSchema: z.object({
            myPokemon: PokemonSchema,
            enemyPokemon: PokemonSchema,
            turn: z.number(),
            battleLog: z.array(z.string()),
        }),
    })
    async getBattleState(): Promise<any> {
        if (!this.battleState) {
            throw new Error('❌ No active battle. Start a battle first!');
        }
        return this.battleState;
    }

    @DaemoFunction({
        description: 'Execute a move with proper damage calculation, speed, accuracy, critical hits, and status effects',
        inputSchema: z.object({
            moveName: z.string().describe('Name of the move to use'),
        }),
        outputSchema: z.object({
            turnResults: z.array(
                z.object({
                    attacker: z.string(),
                    moveName: z.string(),
                    damage: z.number(),
                    critical: z.boolean(),
                    effectiveness: z.string(),
                    accuracy: z.boolean(),
                    statusInflicted: z.string().optional(),
                })
            ),
            battleOver: z.boolean(),
            winner: z.string().optional(),
            state: z.object({
                myPokemon: PokemonSchema,
                enemyPokemon: PokemonSchema,
                turn: z.number(),
                battleLog: z.array(z.string()),
            }),
        }),
    })
    async executeMove(args: { moveName: string }): Promise<any> {
        if (!this.battleState) {
            throw new Error('❌ No active battle. Start a battle first!');
        }

        // Check if already executing
        if (this.isExecuting) {
            return {
                turnResults: [],
                battleOver: false,
                state: this.battleState,
                message: '⏳ Move already in progress...',
            };
        }

        // Set execution lock
        this.isExecuting = true;

        try {
            // Check if battle is already over
            const { myPokemon, enemyPokemon } = this.battleState;
            if (myPokemon.hp === 0 || enemyPokemon.hp === 0) {
                return {
                    turnResults: [],
                    battleOver: true,
                    winner: myPokemon.hp > 0 ? myPokemon.name : enemyPokemon.name,
                    state: this.battleState,
                    message: '⚠️ Battle is already over! Start a new battle.',
                };
            }

            const turnResults: any[] = [];

            // Find the move
            const move = myPokemon.moves.find(
                (m: any) => m.name.toLowerCase() === args.moveName.toLowerCase()
            );

            if (!move) {
                throw new Error(
                    `❌ ${myPokemon.name} doesn't know ${args.moveName}! Available moves: ${myPokemon.moves.map((m: any) => m.name).join(', ')}`
                );
            }

            // Determine turn order based on speed
            const myPokemonGoesFirst = myPokemon.speed >= enemyPokemon.speed;

            // Execute turns
            if (myPokemonGoesFirst) {
                // Your Pokemon attacks first
                const myResult = this.executeSingleMove(myPokemon, enemyPokemon, move);
                turnResults.push(myResult);

                // Check if enemy fainted
                if (enemyPokemon.hp === 0) {
                    this.battleState.battleLog.push(`💀 ${enemyPokemon.name} fainted!`);
                    this.battleState.battleLog.push(`🏆 ${myPokemon.name} wins!`);
                    return {
                        turnResults,
                        battleOver: true,
                        winner: myPokemon.name,
                        state: this.battleState,
                    };
                }

                // Enemy counter-attacks
                const enemyMove = this.chooseEnemyMove(enemyPokemon, myPokemon);
                const enemyResult = this.executeSingleMove(enemyPokemon, myPokemon, enemyMove);
                turnResults.push(enemyResult);

                if (myPokemon.hp === 0) {
                    this.battleState.battleLog.push(`💀 ${myPokemon.name} fainted!`);
                    this.battleState.battleLog.push(`🏆 ${enemyPokemon.name} wins!`);
                    return {
                        turnResults,
                        battleOver: true,
                        winner: enemyPokemon.name,
                        state: this.battleState,
                    };
                }
            } else {
                // Enemy attacks first (faster)
                this.battleState.battleLog.push(
                    `⚡ ${enemyPokemon.name} is faster and goes first!`
                );

                const enemyMove = this.chooseEnemyMove(enemyPokemon, myPokemon);
                const enemyResult = this.executeSingleMove(enemyPokemon, myPokemon, enemyMove);
                turnResults.push(enemyResult);

                if (myPokemon.hp === 0) {
                    this.battleState.battleLog.push(`💀 ${myPokemon.name} fainted!`);
                    this.battleState.battleLog.push(`🏆 ${enemyPokemon.name} wins!`);
                    return {
                        turnResults,
                        battleOver: true,
                        winner: enemyPokemon.name,
                        state: this.battleState,
                    };
                }

                // Your Pokemon attacks second
                const myResult = this.executeSingleMove(myPokemon, enemyPokemon, move);
                turnResults.push(myResult);

                if (enemyPokemon.hp === 0) {
                    this.battleState.battleLog.push(`💀 ${enemyPokemon.name} fainted!`);
                    this.battleState.battleLog.push(`🏆 ${myPokemon.name} wins!`);
                    return {
                        turnResults,
                        battleOver: true,
                        winner: myPokemon.name,
                        state: this.battleState,
                    };
                }
            }

            // Apply status damage (burn, poison)
            this.applyStatusDamage(myPokemon);
            this.applyStatusDamage(enemyPokemon);

            this.battleState.turn++;

            return {
                turnResults,
                battleOver: false,
                state: this.battleState,
            };
        } finally {
            // Release lock when done
            this.isExecuting = false;
        }
    }

    // Execute a single move with all mechanics
    private executeSingleMove(
        attacker: any,
        defender: any,
        move: any
    ): any {
        const result: any = {
            attacker: attacker.name,
            moveName: move.name,
            damage: 0,
            critical: false,
            effectiveness: '',
            accuracy: true,
            statusInflicted: undefined,
        };

        // Check if paralyzed
        if (attacker.status === 'paralyze' && Math.random() < 0.25) {
            this.battleState.battleLog.push(
                `⚡ ${attacker.name} is paralyzed and can't move!`
            );
            result.accuracy = false;
            return result;
        }

        // Check if asleep
        if (attacker.status === 'sleep') {
            this.battleState.battleLog.push(`😴 ${attacker.name} is fast asleep!`);
            // 33% chance to wake up
            if (Math.random() < 0.33) {
                attacker.status = undefined;
                this.battleState.battleLog.push(`${attacker.name} woke up!`);
            }
            result.accuracy = false;
            return result;
        }

        // Check accuracy
        const accuracyRoll = Math.random() * 100;
        if (accuracyRoll > move.accuracy) {
            this.battleState.battleLog.push(
                `💨 ${attacker.name}'s ${move.name} missed!`
            );
            result.accuracy = false;
            return result;
        }

        // Check for critical hit (6.25% chance)
        const isCritical = Math.random() < 0.0625;
        result.critical = isCritical;

        // Calculate type effectiveness
        const effectiveness = this.getTypeEffectiveness(move.type, defender.type);
        result.effectiveness = effectiveness.message;

        // Calculate damage using Pokemon formula
        const attackStat = attacker.attack;
        const defenseStat = defender.defense;
        const level = 50; // Default level

        // Damage formula: ((2 * Level / 5 + 2) * Power * Attack / Defense) / 50 + 2
        let damage = Math.floor(
            ((((2 * level) / 5 + 2) * move.power * attackStat) / defenseStat) / 50 + 2
        );

        // Apply type effectiveness
        damage = Math.floor(damage * effectiveness.multiplier);

        // Apply critical hit (2x damage)
        if (isCritical) {
            damage = Math.floor(damage * 2);
        }

        // Apply burn (halves attack damage)
        if (attacker.status === 'burn') {
            damage = Math.floor(damage * 0.5);
        }

        // Random variance (85-100%)
        const variance = 0.85 + Math.random() * 0.15;
        damage = Math.floor(damage * variance);

        // Ensure at least 1 damage
        damage = Math.max(1, damage);

        result.damage = damage;

        // Apply damage
        defender.hp = Math.max(0, defender.hp - damage);

        // Build damage message
        let damageMessage = `${attacker.name} used ${move.name}! Dealt ${damage} damage.`;
        if (isCritical) {
            damageMessage += ' 💥 Critical hit!';
        }
        if (effectiveness.message) {
            damageMessage += ` ${effectiveness.message}`;
        }

        this.battleState.battleLog.push(damageMessage);

        // Check for status effect infliction (10% chance)
        if (Math.random() < 0.1 && !defender.status) {
            const statusEffects = ['burn', 'paralyze', 'poison'];
            const status = statusEffects[Math.floor(Math.random() * statusEffects.length)];
            defender.status = status;
            result.statusInflicted = status;
            this.battleState.battleLog.push(
                `😵 ${defender.name} was ${status === 'burn' ? 'burned' : status === 'paralyze' ? 'paralyzed' : 'poisoned'}!`
            );
        }

        return result;
    }

    // AI chooses best move based on type effectiveness
    private chooseEnemyMove(attacker: any, defender: any): any {
        // Find super effective moves
        const superEffectiveMoves = attacker.moves.filter((move: any) => {
            const eff = this.getTypeEffectiveness(move.type, defender.type);
            return eff.multiplier > 1.0;
        });

        if (superEffectiveMoves.length > 0) {
            // Use highest power super effective move
            return superEffectiveMoves.reduce((best: any, current: any) =>
                current.power > best.power ? current : best
            );
        }

        // Otherwise, use highest power move
        return attacker.moves.reduce((best: any, current: any) =>
            current.power > best.power ? current : best
        );
    }

    // Apply status damage at end of turn
    private applyStatusDamage(pokemon: any): void {
        if (pokemon.status === 'burn' || pokemon.status === 'poison') {
            const damage = Math.floor(pokemon.maxHp * 0.0625); // 1/16 of max HP
            pokemon.hp = Math.max(0, pokemon.hp - damage);
            this.battleState.battleLog.push(
                `🔥 ${pokemon.name} took ${damage} damage from ${pokemon.status}!`
            );
        }
    }

    @DaemoFunction({
        description: 'Check battle status',
        inputSchema: z.object({}),
        outputSchema: z.any(),
    })
    async checkBattleStatus(): Promise<any> {
        if (!this.battleState) {
            throw new Error('❌ No active battle');
        }

        const { myPokemon, enemyPokemon } = this.battleState;
        const battleOver = myPokemon.hp === 0 || enemyPokemon.hp === 0;

        return {
            battleOver,
            winner: battleOver ? (myPokemon.hp > 0 ? myPokemon.name : enemyPokemon.name) : undefined,
            myPokemonHP: myPokemon.hp,
            enemyPokemonHP: enemyPokemon.hp,
            myPokemonStatus: myPokemon.status,
            enemyPokemonStatus: enemyPokemon.status,
        };
    }

    // Type effectiveness chart
    private getTypeEffectiveness(
        attackType: string,
        defenseType: string
    ): { multiplier: number; message: string } {
        const typeChart: any = {
            fire: { strong: ['grass', 'ice', 'bug', 'steel'], weak: ['water', 'rock', 'ground'], immune: [] },
            water: { strong: ['fire', 'ground', 'rock'], weak: ['grass', 'electric'], immune: [] },
            grass: { strong: ['water', 'ground', 'rock'], weak: ['fire', 'ice', 'bug', 'flying', 'poison'], immune: [] },
            electric: { strong: ['water', 'flying'], weak: ['ground'], immune: ['ground'] },
            ice: { strong: ['grass', 'ground', 'flying', 'dragon'], weak: ['fire', 'fighting', 'rock', 'steel'], immune: [] },
            fighting: { strong: ['normal', 'ice', 'rock', 'dark', 'steel'], weak: ['flying', 'psychic', 'fairy'], immune: ['ghost'] },
            poison: { strong: ['grass', 'fairy'], weak: ['ground', 'psychic'], immune: [] },
            ground: { strong: ['fire', 'electric', 'poison', 'rock', 'steel'], weak: ['water', 'grass', 'ice'], immune: ['flying'] },
            flying: { strong: ['grass', 'fighting', 'bug'], weak: ['electric', 'ice', 'rock'], immune: [] },
            psychic: { strong: ['fighting', 'poison'], weak: ['bug', 'ghost', 'dark'], immune: ['dark'] },
            bug: { strong: ['grass', 'psychic', 'dark'], weak: ['fire', 'flying', 'rock'], immune: [] },
            rock: { strong: ['fire', 'ice', 'flying', 'bug'], weak: ['water', 'grass', 'fighting', 'ground', 'steel'], immune: [] },
            ghost: { strong: ['psychic', 'ghost'], weak: ['ghost', 'dark'], immune: ['normal'] },
            dragon: { strong: ['dragon'], weak: ['ice', 'dragon', 'fairy'], immune: ['fairy'] },
            dark: { strong: ['psychic', 'ghost'], weak: ['fighting', 'bug', 'fairy'], immune: [] },
            steel: { strong: ['ice', 'rock', 'fairy'], weak: ['fire', 'fighting', 'ground'], immune: [] },
            fairy: { strong: ['fighting', 'dragon', 'dark'], weak: ['poison', 'steel'], immune: [] },
            normal: { strong: [], weak: ['fighting'], immune: ['ghost'] },
        };

        const attack = typeChart[attackType.toLowerCase()];
        if (!attack) {
            return { multiplier: 1.0, message: '' };
        }

        // Check for immunity
        if (attack.immune?.includes(defenseType.toLowerCase())) {
            return { multiplier: 0, message: "It doesn't affect " + defenseType + '...' };
        }

        // Check effectiveness
        if (attack.strong?.includes(defenseType.toLowerCase())) {
            return { multiplier: 2.0, message: "It's super effective!" };
        }

        if (attack.weak?.includes(defenseType.toLowerCase())) {
            return { multiplier: 0.5, message: "It's not very effective..." };
        }

        return { multiplier: 1.0, message: '' };
    }
}