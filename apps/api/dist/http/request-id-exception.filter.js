var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var RequestIdExceptionFilter_1;
import { Catch, HttpException, Logger, } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
let RequestIdExceptionFilter = RequestIdExceptionFilter_1 = class RequestIdExceptionFilter {
    logger = new Logger(RequestIdExceptionFilter_1.name);
    catch(exception, host) {
        const http = host.switchToHttp();
        const request = http.getRequest();
        const response = http.getResponse();
        const requestId = request.requestId ?? randomUUID();
        response.setHeader('X-Request-Id', requestId);
        const status = exception instanceof HttpException ? exception.getStatus() : 500;
        if (status >= 500) {
            const errorType = exception instanceof Error ? exception.constructor.name : 'UnknownError';
            this.logger.error(`HTTP ${status} ${errorType}`, undefined, requestId);
            response.status(status).json({
                statusCode: status,
                message: status === 503 ? 'Service temporarily unavailable' : 'Internal server error',
            });
            return;
        }
        const payload = exception instanceof HttpException ? exception.getResponse() : {
            statusCode: 500,
            message: 'Internal server error',
        };
        response.status(status).json(payload);
    }
};
RequestIdExceptionFilter = RequestIdExceptionFilter_1 = __decorate([
    Catch()
], RequestIdExceptionFilter);
export { RequestIdExceptionFilter };
//# sourceMappingURL=request-id-exception.filter.js.map