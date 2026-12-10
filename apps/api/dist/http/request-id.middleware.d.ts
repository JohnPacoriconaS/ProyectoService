import type { NextFunction, Request, Response } from 'express';
export interface RequestWithId extends Request {
    requestId?: string;
}
export declare function requestIdMiddleware(request: RequestWithId, response: Response, next: NextFunction): void;
