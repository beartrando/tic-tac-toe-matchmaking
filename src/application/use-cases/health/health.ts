import * as healthProto from "../../../contracts/proto/common/health";
import HealthCheckable from "../../ports/health-check.port";
import AppInfo from "../../ports/app-info.port";

export class HealthUseCase {
    constructor(
        private readonly dbService: HealthCheckable,
        private readonly messageService: HealthCheckable,
        private readonly jobService: HealthCheckable,
        private readonly appInfo: AppInfo,
    ) {
    }

    async execute(): Promise<healthProto.HealthReport> {
        const [dbOk, messageOk, jobOk] = await Promise.all([this.dbService.check(), this.messageService.check(), this.jobService.check()]);

        const components = {
            db: dbOk,
            message: messageOk,
            job: jobOk,
        };

        return {
            service: this.appInfo.appName,
            status: this.toHealthStatus(
                Object.values(components).every(Boolean),
            ),
            components: Object.fromEntries(
                Object.entries(components).map(([name, ok]) => [
                    name,
                    this.toHealthStatus(ok),
                ]),
            ),
            timestamp: new Date(),
        };
    }

    private toHealthStatus(ok: boolean): healthProto.HealthStatus {
        return ok
            ? healthProto.HealthStatus.HEALTH_STATUS_OK
            : healthProto.HealthStatus.HEALTH_STATUS_FAIL;
    }
}

export default HealthUseCase;
