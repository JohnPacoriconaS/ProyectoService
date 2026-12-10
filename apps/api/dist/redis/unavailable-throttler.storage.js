import { ServiceUnavailableException } from '@nestjs/common';
export class UnavailableThrottlerStorage {
    async increment(_key, _ttl, _limit, _blockDuration, _throttlerName) {
        throw new ServiceUnavailableException('Rate limiting storage is unavailable');
    }
}
//# sourceMappingURL=unavailable-throttler.storage.js.map