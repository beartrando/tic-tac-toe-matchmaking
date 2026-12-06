import {BattleStatus, PrismaClient} from "@prisma/client";

import BattleRepository from "../../../domain/battle/battle.repository";
import BattleEntity from "../../../domain/battle/battle.entity";
import BattleDbMapper from "../mappers/battle.mapper";
import BattleId from "../../../domain/battle/value-objects/battle-id.vo";
import ProfileId from "../../../domain/profile/value-objects/profile-id.vo";

export class PrismaBattleRepository implements BattleRepository {

    constructor(
        private readonly prisma: PrismaClient,
    ) {
    }

    async findById(
        id: BattleId,
    ): Promise<BattleEntity | null> {

        const battle = await this.prisma.battle.findUnique({
            where: {
                id: id.value,
            },
        });

        if (!battle) {
            return null;
        }

        return BattleDbMapper.toDomain(battle);
    }

    async save(
        battle: BattleEntity,
    ): Promise<BattleEntity> {

        const battleDb = BattleDbMapper.toPersistence(battle);
        const {
            id,
            ...update
        } = battleDb;

        const result = await this.prisma.battle.upsert({
            where: {
                id: battleDb.id,
            },
            create: battleDb,
            update,
        });

        return BattleDbMapper.toDomain(result);
    }

    async findCreatedByProfileId(
        profileId: ProfileId,
        freshSince?: Date,
    ): Promise<Set<BattleEntity> | null> {

        const battles = await this.prisma.battle.findMany({
            where: {
                playerIds: {
                    has: profileId.value,
                },
                status: {
                    in: [
                        BattleStatus.Created,
                    ],
                },
                ...(freshSince ? {updatedAt: {gte: freshSince}} : {}),
            },
        });

        if (battles.length === 0) {
            return null;
        }

        return new Set(
            battles.map(BattleDbMapper.toDomain),
        );
    }


    async join(profileId: ProfileId, battleId: BattleId): Promise<BattleEntity | null> {

        const updated = await this.prisma.battle.updateMany({
            where: {
                id: battleId.value,
                status: BattleStatus.Created,
            },
            data: {
                playerIds: {
                    push: profileId.value,
                },
                status: BattleStatus.Matched,
            },
        });

        if (updated.count === 0) {
            return null;
        }

        const battle = await this.prisma.battle.findUnique({
            where: {
                id: battleId.value,
            },
        });

        if (!battle) {
            throw new Error("Battle disappeared after successful update.");
        }

        return BattleDbMapper.toDomain(battle);
    }


    async findCreatedForProfile(profileId: ProfileId, freshSince?: Date): Promise<BattleEntity | null> {

        const battle = await this.prisma.battle.findFirst({
            where: {
                status: BattleStatus.Created,
                NOT: {
                    playerIds: {
                        has: profileId.value,
                    },
                },
                ...(freshSince ? {updatedAt: {gte: freshSince}} : {}),
            },
        });

        if (!battle) {
            return null;
        }

        return BattleDbMapper.toDomain(battle);
    }

    async findStaleCreated(since: Date): Promise<BattleEntity[]> {
        const battles = await this.prisma.battle.findMany({
            where: {
                status: BattleStatus.Created,
                updatedAt: {
                    lt: since,
                },
            },
            orderBy: {
                updatedAt: "asc",
            },
        });

        return battles.map(BattleDbMapper.toDomain);
    }

    async cancelCreated(battleId: BattleId): Promise<BattleEntity | null> {
        const updated = await this.prisma.battle.updateMany({
            where: {
                id: battleId.value,
                status: BattleStatus.Created,
            },
            data: {
                status: BattleStatus.Cancelled,
            },
        });

        if (updated.count === 0) {
            return null;
        }

        const battle = await this.prisma.battle.findUnique({
            where: {
                id: battleId.value,
            },
        });

        return battle ? BattleDbMapper.toDomain(battle) : null;
    }
}

export default PrismaBattleRepository;
