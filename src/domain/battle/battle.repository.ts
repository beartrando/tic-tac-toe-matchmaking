import BattleEntity from "./battle.entity";
import BattleId from "./value-objects/battle-id.vo";
import ProfileId from "../profile/value-objects/profile-id.vo";

export interface BattleRepository {

    findById(id: BattleId): Promise<BattleEntity | null>;

    save(battle: BattleEntity): Promise<BattleEntity>;

    join(profileId: ProfileId, battleId: BattleId): Promise<BattleEntity | null>;

    /** Свои Created-баттлы игрока; freshSince — только обновлённые не раньше этого момента. */
    findCreatedByProfileId(profileId: ProfileId, freshSince?: Date): Promise<Set<BattleEntity> | null>;

    /** Чужой Created-баттл для подбора; freshSince — только обновлённые не раньше этого момента. */
    findCreatedForProfile(profileId: ProfileId, freshSince?: Date): Promise<BattleEntity | null>;

    /** Created-баттлы, не обновлявшиеся с момента since. */
    findStaleCreated(since: Date): Promise<BattleEntity[]>;

    /** Атомарно переводит Created-баттл в Cancelled; null — баттла нет или он уже не Created. */
    cancelCreated(battleId: BattleId): Promise<BattleEntity | null>;

}

export default BattleRepository;
