import JobMatchmakingEventsPublisher from "../infrastructure/events/job-matchmaking-events.publisher";
import appConfig from "../infrastructure/app/config";
import DbService from "../infrastructure/db/service";
import MessageService from "../infrastructure/message/service";
import JobService from "../infrastructure/job/service";
import HealthUseCase from "../application/use-cases/health/health";
import StatusUseCase from "../application/use-cases/health/status";
import LivezUseCase from "../application/use-cases/health/livez";
import ReadyzUseCase from "../application/use-cases/health/readyz";
import HealthHandler from "../infrastructure/grpc/handlers/health.handler";
import GrpcService from "../infrastructure/grpc/service";
import grpcConfig from "../infrastructure/grpc/config";
import Application from "../application/application";
import jobConfig from "../infrastructure/job/config";
import messageConfig from "../infrastructure/message/configs/message.config";
import messageProducersConfig from "../infrastructure/message/configs/producers.config";
import PrismaBattleRepository from "../infrastructure/db/repositories/prisma-battle.repository";
import BattleInitUseCase from "../application/use-cases/battle/battle-init";
import MatchmakingHandler from "../infrastructure/grpc/handlers/matchmaking.handler";
import messageConsumersConfig from "../infrastructure/message/configs/consumers.config";
import BattleCancelCreatedUseCase from "../application/use-cases/battle/battle-cancel-created";
import BattleCreatedTimeoutSweepUseCase from "../application/use-cases/battle/battle-created-timeout-sweep";
import BattleTerminatedConsumer from "../infrastructure/message/consumers/battle-terminated";
import CreatedBattleSweeper from "../infrastructure/timer/created-battle-sweeper";
import createdTimeoutConfig from "../infrastructure/timer/config";

function buildApplication() {

    const messageService = new MessageService(messageConfig);
    const jobService = new JobService(jobConfig, messageConfig, messageProducersConfig);
    const dbService = new DbService();

    const battleRepository = new PrismaBattleRepository(dbService.client);

    const matchmakingEvents = new JobMatchmakingEventsPublisher(
        jobService,
        messageProducersConfig.matchmakingMatched,
        messageProducersConfig.matchmakingCancelled,
    );

    const battleInitUseCase = new BattleInitUseCase(
        battleRepository,
        matchmakingEvents,
        createdTimeoutConfig.timeoutSeconds,
    );

    // брошенные Created-баттлы: отмена по выходу игрока (engine.battle_terminated) и по таймауту
    const battleCancelCreatedUseCase = new BattleCancelCreatedUseCase(
        battleRepository,
        matchmakingEvents,
    );
    const battleTerminatedConsumer = new BattleTerminatedConsumer(battleCancelCreatedUseCase);
    messageService.addConsumer(
        messageConsumersConfig.battleTerminated,
        battleTerminatedConsumer.execute.bind(battleTerminatedConsumer),
    );

    const battleCreatedTimeoutSweepUseCase = new BattleCreatedTimeoutSweepUseCase(
        battleRepository,
        battleCancelCreatedUseCase,
        createdTimeoutConfig.timeoutSeconds,
    );
    const createdBattleSweeper = new CreatedBattleSweeper(
        battleCreatedTimeoutSweepUseCase,
        createdTimeoutConfig.sweepSeconds,
    );

    const healthUseCase = new HealthUseCase(dbService, messageService, jobService, appConfig);
    const statusUseCase = new StatusUseCase(appConfig);
    const livezUseCase = new LivezUseCase();
    const readyzUseCase = new ReadyzUseCase();

    const healthHandler = new HealthHandler(healthUseCase, statusUseCase, livezUseCase, readyzUseCase);
    const matchmakingHandler = new MatchmakingHandler(battleInitUseCase);

    const grpcService = new GrpcService(grpcConfig.port, healthHandler, matchmakingHandler);

    return new Application(grpcService, dbService, jobService, messageService, createdBattleSweeper);
}

export default buildApplication;
