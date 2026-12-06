import BattleCreatedTimeoutSweepUseCase from "./battle-created-timeout-sweep";
import BattleCancelCreatedUseCase from "./battle-cancel-created";
import BattleEntity from "../../../domain/battle/battle.entity";
import BattleId from "../../../domain/battle/value-objects/battle-id.vo";
import BattlePlayerIds from "../../../domain/battle/value-objects/battle-player-ids.vo";
import ProfileId from "../../../domain/profile/value-objects/profile-id.vo";
import BattleRepository from "../../../domain/battle/battle.repository";

const battle = (id: string) => BattleEntity.create({
    id: new BattleId(id),
    playerIds: new BattlePlayerIds([new ProfileId(`p-${id}`)]),
});

describe("BattleCreatedTimeoutSweepUseCase", () => {
    beforeEach(() => jest.useFakeTimers().setSystemTime(new Date("2026-12-06T12:00:00Z")));
    afterEach(() => jest.useRealTimers());

    it("ищет Created старше timeoutSeconds и отменяет их", async () => {
        const stale = [battle("b1"), battle("b2")];
        const repository = {findStaleCreated: jest.fn().mockResolvedValue(stale)};
        // b2 успели подобрать между поиском и отменой — cancelCreated вернул null
        const cancel = {execute: jest.fn().mockImplementation(async (id: BattleId) => id.value === "b1" ? stale[0] : null)};

        const useCase = new BattleCreatedTimeoutSweepUseCase(
            repository as unknown as BattleRepository,
            cancel as unknown as BattleCancelCreatedUseCase,
            180,
        );

        const result = await useCase.execute();

        expect(repository.findStaleCreated).toHaveBeenCalledWith(new Date("2026-12-06T11:57:00Z"));
        expect(cancel.execute).toHaveBeenCalledTimes(2);
        expect(result.map(b => b.id.value)).toEqual(["b1"]);
    });
});
