import MatchmakingEventsPublisher from "../../application/ports/matchmaking-events.port";
import BattleEntity from "../../domain/battle/battle.entity";
import JobService from "../job/service";
import MatchmakingProtoMapper from "../grpc/mappers/matchmaking.proto.mapper";

export class JobMatchmakingEventsPublisher implements MatchmakingEventsPublisher {
    constructor(
        private readonly jobService: JobService,
        private readonly matchedTopic: string,
        private readonly cancelledTopic: string,
    ) {
    }

    async matched(battle: BattleEntity): Promise<void> {
        await this.jobService.enqueue(this.matchedTopic, MatchmakingProtoMapper.toProto(battle));
    }

    async cancelled(battle: BattleEntity): Promise<void> {
        await this.jobService.enqueue(this.cancelledTopic, MatchmakingProtoMapper.toProto(battle));
    }
}

export default JobMatchmakingEventsPublisher;
