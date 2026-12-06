import BattleTerminatedConsumer from "./battle-terminated";
import BattleCancelCreatedUseCase from "../../../application/use-cases/battle/battle-cancel-created";

describe("BattleTerminatedConsumer", () => {
    it("отменяет каждый баттл пачки по порядку; ошибка одного не мешает остальным", async () => {
        const calls: string[] = [];
        const cancel = {
            execute: jest.fn().mockImplementation(async (id: { value: string }) => {
                calls.push(id.value);
                if (id.value === "b2") {
                    throw new Error("db down");
                }
                return null;
            }),
        };
        const consumer = new BattleTerminatedConsumer(cancel as unknown as BattleCancelCreatedUseCase);

        await consumer.execute("engine.battle_terminated", 0, [{battleId: "b1"}, {battleId: "b2"}, {battleId: "b3"}]);

        expect(calls).toEqual(["b1", "b2", "b3"]);
    });
});
