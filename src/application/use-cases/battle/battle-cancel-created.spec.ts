import BattleCancelCreatedUseCase from "./battle-cancel-created";
import BattleEntity from "../../../domain/battle/battle.entity";
import BattleId from "../../../domain/battle/value-objects/battle-id.vo";
import BattlePlayerIds from "../../../domain/battle/value-objects/battle-player-ids.vo";
import BattleStatus from "../../../domain/battle/value-objects/battle-status.vo";
import BattleStatusEnum from "../../../domain/battle/enums/battle-status.enum";
import ProfileId from "../../../domain/profile/value-objects/profile-id.vo";
import BattleRepository from "../../../domain/battle/battle.repository";
import MatchmakingEventsPublisher from "../../ports/matchmaking-events.port";

const battleId = new BattleId("b1");

describe("BattleCancelCreatedUseCase", () => {
    let repository: jest.Mocked<Pick<BattleRepository, "cancelCreated">>;
    let events: jest.Mocked<MatchmakingEventsPublisher>;
    let useCase: BattleCancelCreatedUseCase;

    beforeEach(() => {
        repository = {cancelCreated: jest.fn()};
        events = {matched: jest.fn(), cancelled: jest.fn().mockResolvedValue(undefined)};
        useCase = new BattleCancelCreatedUseCase(
            repository as unknown as BattleRepository,
            events,
        );
    });

    it("Created-баттл отменён — публикуется в matchmaking.cancelled", async () => {
        const cancelled = BattleEntity.create({
            id: battleId,
            playerIds: new BattlePlayerIds([new ProfileId("p1")]),
            status: new BattleStatus(BattleStatusEnum.Cancelled),
        });
        repository.cancelCreated.mockResolvedValue(cancelled);

        await expect(useCase.execute(battleId)).resolves.toBe(cancelled);

        expect(repository.cancelCreated).toHaveBeenCalledWith(battleId);
        expect(events.cancelled).toHaveBeenCalledTimes(1);
        expect(events.cancelled).toHaveBeenCalledWith(cancelled);
    });

    it("баттл не Created (или его нет) — ничего не публикуется", async () => {
        repository.cancelCreated.mockResolvedValue(null);

        await expect(useCase.execute(battleId)).resolves.toBeNull();

        expect(events.cancelled).not.toHaveBeenCalled();
    });
});
