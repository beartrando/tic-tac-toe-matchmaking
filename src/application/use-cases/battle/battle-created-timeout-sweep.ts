import BattleRepository from "../../../domain/battle/battle.repository";
import BattleEntity from "../../../domain/battle/battle.entity";
import BattleCancelCreatedUseCase from "./battle-cancel-created";

/**
 * Created-баттлы, не обновлявшиеся дольше `timeoutSeconds`, отменяются.
 */
export class BattleCreatedTimeoutSweepUseCase {
    constructor(
        private readonly battleRepository: BattleRepository,
        private readonly cancelCreatedUseCase: BattleCancelCreatedUseCase,
        private readonly timeoutSeconds: number,
    ) {
    }

    async execute(): Promise<BattleEntity[]> {
        const since = new Date(Date.now() - this.timeoutSeconds * 1000);
        const staleBattles = await this.battleRepository.findStaleCreated(since);

        const cancelled: BattleEntity[] = [];

        for (const battle of staleBattles) {
            const result = await this.cancelCreatedUseCase.execute(battle.id);
            if (result) {
                cancelled.push(result);
            }
        }

        return cancelled;
    }
}

export default BattleCreatedTimeoutSweepUseCase;
