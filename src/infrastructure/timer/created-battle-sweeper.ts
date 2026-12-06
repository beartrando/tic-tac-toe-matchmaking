import logger from "@shared/logger";
import BattleCreatedTimeoutSweepUseCase from "../../application/use-cases/battle/battle-created-timeout-sweep";

/**
 * Периодически отменяет брошенные Created-баттлы.
 * Прогоны не перекрываются: следующий планируется после завершения предыдущего.
 */
export class CreatedBattleSweeper {
    private timer: NodeJS.Timeout | null = null;
    private running = false;

    constructor(
        private readonly sweepUseCase: BattleCreatedTimeoutSweepUseCase,
        private readonly sweepSeconds: number,
    ) {
    }

    start(): void {
        if (this.running) {
            return;
        }
        this.running = true;
        this.schedule();
    }

    stop(): void {
        this.running = false;
        if (this.timer) {
            clearTimeout(this.timer);
            this.timer = null;
        }
    }

    async sweep(): Promise<void> {
        try {
            const cancelled = await this.sweepUseCase.execute();
            if (cancelled.length > 0) {
                logger.info(`⏱ Cancelled ${cancelled.length} stale Created battle(s): ${cancelled.map(b => b.id.value).join(', ')}`);
            }
        } catch (err) {
            logger.error({err}, "💥 Created battle sweep failed");
        }
    }

    private schedule(): void {
        if (!this.running) {
            return;
        }
        this.timer = setTimeout(async () => {
            await this.sweep();
            this.schedule();
        }, this.sweepSeconds * 1000);
    }
}

export default CreatedBattleSweeper;
