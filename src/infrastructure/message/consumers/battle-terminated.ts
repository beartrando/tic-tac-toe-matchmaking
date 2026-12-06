import logger from "@shared/logger";
import UseCaseInterface from "../interfaces/use-case.interface";
import BattleCancelCreatedUseCase from "../../../application/use-cases/battle/battle-cancel-created";
import BattleId from "../../../domain/battle/value-objects/battle-id.vo";

/**
 * `engine.battle_terminated`: engine не знает баттл (например, игрок вышел, пока ждал соперника).
 * Если баттл ещё Created — отменяем его, чтобы в него не подбирали новых игроков.
 */
export class BattleTerminatedConsumer implements UseCaseInterface<{battleId: string}> {
    constructor(
        private readonly cancelCreatedUseCase: BattleCancelCreatedUseCase,
    ) {
    }

    async execute(topic: string, partition: number, messages: {battleId: string}[]): Promise<void> {
        // по порядку: ошибка одного сообщения логируется и не мешает остальным
        for (const message of messages) {
            await this.handle(message);
        }
    }

    private async handle(message: {battleId: string}): Promise<void> {
        try {
            const battle = await this.cancelCreatedUseCase.execute(new BattleId(message.battleId));
            if (battle) {
                logger.info(`Created battle ${battle.id.value} cancelled: terminated by engine`);
            }
        } catch (error) {
            logger.error(`[Kafka] Failed to process battle_terminated`, {
                rawValue: message,
                error,
            });
        }
    }
}

export default BattleTerminatedConsumer;
