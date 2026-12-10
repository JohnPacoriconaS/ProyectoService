import { ArgumentsHost, type ExceptionFilter } from '@nestjs/common';
export declare class RequestIdExceptionFilter implements ExceptionFilter {
    private readonly logger;
    catch(exception: unknown, host: ArgumentsHost): void;
}
