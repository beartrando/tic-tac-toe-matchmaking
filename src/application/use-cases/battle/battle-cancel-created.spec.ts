import BattleCancelCreatedUseCase from "./battle-cancel-created";
import BattleEntity from "../../../domain/battle/battle.entity";
import BattleId from "../../../domain/battle/value-objects/battle-id.vo";
import BattlePlayerIds from "../../../domain/battle/value-objects/battle-player-ids.vo";
import BattleStatus from "../../../domain/battle/value-objects/battle-status.vo";
import BattleStatusEnum from "../../../domain/battle/enums/battle-status.enum";
import ProfileId from "../../../domain/profile/value-objects/profile-id.vo";
import BattleRepository from "../../../domain/battle/battle.repository";
import JobService from "../../../infrastructure/job/service";

const TOPIC = "matchmaking.cancelled";
const battleId = new BattleId("b1");

describe("BattleCancelCreatedUseCase", () => {
    let repository: jest.Mocked<Pick<BattleRepository, "cancelCreated">>;
    let jobService: { enqueue: jest.Mock };
    let useCase: BattleCancelCreatedUseCase;

    beforeEach(() => {
        repository = {cancelCreated: jest.fn()};
        jobService = {enqueue: jest.fn().mockResolvedValue(undefined)};
        useCase = new BattleCancelCreatedUseCase(
            repository as unknown as BattleRepository,
            jobService as unknown as JobService,
            TOPIC,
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
        expect(jobService.enqueue).toHaveBeenCalledTimes(1);
        const [topic, payload] = jobService.enqueue.mock.calls[0];
        expect(topic).toBe(TOPIC);
        expect(payload.id).toBe("b1");
        expect(payload.playerIds).toEqual(["p1"]);
    });

    it("баттл не Created (или его нет) — ничего не публикуется", async () => {
        repository.cancelCreated.mockResolvedValue(null);

        await expect(useCase.execute(battleId)).resolves.toBeNull();

        expect(jobService.enqueue).not.toHaveBeenCalled();
    });
});
