import BattleRepository from "../../../domain/battle/battle.repository";
import BattleEntity from "../../../domain/battle/battle.entity";
import BattleId from "../../../domain/battle/value-objects/battle-id.vo";
import JobService from "../../../infrastructure/job/service";
import MatchmakingProtoMapper from "../../../infrastructure/grpc/mappers/matchmaking.proto.mapper";

/**
 * Отмена брошенного баттла, который ждёт соперника (Created → Cancelled).
 * Отменённый баттл публикуется в `matchmaking.cancelled`: battle-сервис сохраняет его,
 * streaming по опросу battle-сервиса сообщает клиенту финальный статус.
 * Баттлы в других статусах не трогаются.
 */
export class BattleCancelCreatedUseCase {
    constructor(
        private readonly battleRepository: BattleRepository,
        private readonly jobService: JobService,
        private readonly matchmakingCancelledTopic: string,
    ) {
    }

    async execute(battleId: BattleId): Promise<BattleEntity | null> {
        const battle = await this.battleRepository.cancelCreated(battleId);

        if (!battle) {
            return null;
        }

        await this.jobService.enqueue(
            this.matchmakingCancelledTopic,
            MatchmakingProtoMapper.toProto(battle),
        );

        return battle;
    }
}

export default BattleCancelCreatedUseCase;
