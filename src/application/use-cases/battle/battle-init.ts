import * as battleProto from "../../../contracts/proto/battle";
import BattleRepository from "../../../domain/battle/battle.repository";
import BattleEntity from "../../../domain/battle/battle.entity";
import {NotFoundError} from "@shared/errors";
import MatchmakingEventsPublisher from "../../ports/matchmaking-events.port";
import BattleStatusEnum from "../../../domain/battle/enums/battle-status.enum";
import ProfileId from "../../../domain/profile/value-objects/profile-id.vo";
import BattleId from "../../../domain/battle/value-objects/battle-id.vo";

export class BattleInitUseCase {
    constructor(
        private readonly battleRepository: BattleRepository,
        private readonly matchmakingEvents: MatchmakingEventsPublisher,
        /** Created-баттлы старше этого (сек) брошены: в них не подбираем. */
        private readonly createdTimeoutSeconds?: number,
    ) {
    }

    private freshSince(): Date | undefined {
        return this.createdTimeoutSeconds
            ? new Date(Date.now() - this.createdTimeoutSeconds * 1000)
            : undefined;
    }

    async execute(profileId: ProfileId, battleId?: BattleId | null): Promise<BattleEntity> {
        if (battleId) {
            let battle: BattleEntity | null;
            try {
                battle = await this.battleRepository.join(profileId, battleId);
            } catch (e) {
                throw new NotFoundError('battle ' + battleId.value);
            }

            if (!battle) {
                throw new NotFoundError('battle ' + battleId.value);
            }

            this.enqueue(battle);

            return battle;
        }

        const existingMyBattles = await this.battleRepository.findCreatedByProfileId(profileId, this.freshSince());

        const existingMyBattle = existingMyBattles?.values().next().value;

        if (existingMyBattle) {
            return existingMyBattle;
        }

        for (let attempts = 0; attempts < 3; attempts++) {
            const existingSomebodiesBattle = await this.battleRepository.findCreatedForProfile(profileId, this.freshSince());

            if (!existingSomebodiesBattle) {
                break;
            }

            try {
                const battle = await this.battleRepository.join(profileId, existingSomebodiesBattle.id);
                if (battle) {
                    this.enqueue(battle);
                    return battle;
                }
            } catch (e) {
                // logger.log(e);
            }
        }

        const newBattle = BattleEntity.createNew(profileId);
        const battle = await this.battleRepository.save(newBattle);

        return battle;
    }

    private enqueue(battle: BattleEntity): void {
        if (battle.status.value == BattleStatusEnum.Matched) {
            void this.matchmakingEvents.matched(battle);
        }
    }
}


export default BattleInitUseCase;
