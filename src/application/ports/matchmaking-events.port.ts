import BattleEntity from "../../domain/battle/battle.entity";

/**
 * События matchmaking: пара найдена / брошенный Created-баттл отменён.
 */
export interface MatchmakingEventsPublisher {
    matched(battle: BattleEntity): Promise<void>;

    cancelled(battle: BattleEntity): Promise<void>;
}

export default MatchmakingEventsPublisher;
