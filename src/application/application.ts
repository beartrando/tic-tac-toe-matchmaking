import logger from "@shared/logger";
import LifecycleComponent from "./ports/lifecycle.port";

export class Application {
    constructor(
        private readonly grpcService: LifecycleComponent,
        private readonly dbService: LifecycleComponent,
        private readonly jobService: LifecycleComponent,
        private readonly messageService: LifecycleComponent,
        private readonly createdBattleSweeper: LifecycleComponent,
    ) {
    }

    async start(): Promise<void> {
        const shutdown = async () => {
            logger.info("🛑 Shutting down...");

            await this.stop();

            process.exit(0);
        };

        process.on("SIGINT", shutdown);
        process.on("SIGTERM", shutdown);

        try {
            await this.messageService.start();
            await this.jobService.start();
            await this.dbService.start();
            await this.grpcService.start();
            this.createdBattleSweeper.start();
            logger.info(
                '🚀 Matchmaking service started',
            );
        } catch (err) {
            logger.error(
                {err},
                '💥 Failed to start Matchmaking service',
            );
            process.exit(1);
        }
    }

    async stop() {
        this.createdBattleSweeper.stop();
        await this.grpcService.stop();
        await this.dbService.stop();
        await this.jobService.stop();
        await this.messageService.stop();
    }
}

export default Application;
