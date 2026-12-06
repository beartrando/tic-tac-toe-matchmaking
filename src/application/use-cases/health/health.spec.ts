import * as healthProto from '../../../contracts/proto/common/health';
import HealthUseCase from './health';
import HealthCheckable from '../../ports/health-check.port';

describe('HealthUseCase', () => {
    let healthUseCase: HealthUseCase;
    let mockDbService: jest.Mocked<HealthCheckable>;
    let mockMessageService: jest.Mocked<HealthCheckable>;
    let mockJobService: jest.Mocked<HealthCheckable>;

    beforeEach(() => {
        mockDbService = {
            check: jest.fn(),
        } as unknown as jest.Mocked<HealthCheckable>;
        mockMessageService = {
            check: jest.fn(),
        } as unknown as jest.Mocked<HealthCheckable>;
        mockJobService = {
            check: jest.fn(),
        } as unknown as jest.Mocked<HealthCheckable>;

        healthUseCase = new HealthUseCase(mockDbService, mockMessageService, mockJobService, {appName: 'matchmaking', appVersion: '1', appEnv: 'test'});
    });

    it('should return HEALTH_STATUS_OK when all components healthy', async () => {
        mockDbService.check.mockResolvedValue(true);
        mockMessageService.check.mockResolvedValue(true);
        mockJobService.check.mockResolvedValue(true);

        const result = await healthUseCase.execute();

        expect(result.service).toBe('matchmaking');
        expect(result.status).toBe(healthProto.HealthStatus.HEALTH_STATUS_OK);
        expect(result.components).toEqual({
            db: healthProto.HealthStatus.HEALTH_STATUS_OK,
            message: healthProto.HealthStatus.HEALTH_STATUS_OK,
            job: healthProto.HealthStatus.HEALTH_STATUS_OK,
        });
        expect(result.timestamp).toBeInstanceOf(Date);
    });

    it('should return HEALTH_STATUS_FAIL when any component fails', async () => {
        mockDbService.check.mockResolvedValue(true);
        mockMessageService.check.mockResolvedValue(false);
        mockJobService.check.mockResolvedValue(true);

        const result = await healthUseCase.execute();

        expect(result.status).toBe(healthProto.HealthStatus.HEALTH_STATUS_FAIL);
        expect(result.components).toEqual({
            db: healthProto.HealthStatus.HEALTH_STATUS_OK,
            message: healthProto.HealthStatus.HEALTH_STATUS_FAIL,
            job: healthProto.HealthStatus.HEALTH_STATUS_OK,
        });
    });
});
