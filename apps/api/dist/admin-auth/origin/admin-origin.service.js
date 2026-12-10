var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
export function normalizeAdminWebOrigins(value) {
    const entries = value.split(',').map((entry) => entry.trim());
    if (!entries.length || entries.some((entry) => entry.length === 0)) {
        throw new Error('ADMIN_WEB_ORIGINS debe contener una lista explícita de orígenes');
    }
    const normalized = new Set();
    for (const entry of entries) {
        if (entry.includes('*') || entry.toLowerCase() === 'null') {
            throw new Error('ADMIN_WEB_ORIGINS no admite comodines ni el origen null');
        }
        let url;
        try {
            url = new URL(entry);
        }
        catch {
            throw new Error(`Origen administrativo inválido: ${entry}`);
        }
        if (!['http:', 'https:'].includes(url.protocol) ||
            !url.hostname ||
            url.username ||
            url.password ||
            (url.pathname !== '' && url.pathname !== '/') ||
            url.search ||
            url.hash ||
            url.origin === 'null') {
            throw new Error(`ADMIN_WEB_ORIGINS acepta solo orígenes HTTP(S), sin path, query ni credenciales`);
        }
        normalized.add(url.origin);
    }
    return [...normalized];
}
let AdminOriginService = class AdminOriginService {
    allowedOrigins;
    constructor(config) {
        this.allowedOrigins = new Set(normalizeAdminWebOrigins(config.getOrThrow('ADMIN_WEB_ORIGINS')));
    }
    isAllowedOrigin(origin) {
        if (!origin || origin === 'null')
            return false;
        try {
            const normalized = new URL(origin);
            if (!['http:', 'https:'].includes(normalized.protocol) ||
                normalized.origin === 'null' ||
                normalized.origin !== origin) {
                return false;
            }
            return this.allowedOrigins.has(normalized.origin);
        }
        catch {
            return false;
        }
    }
};
AdminOriginService = __decorate([
    Injectable(),
    __metadata("design:paramtypes", [ConfigService])
], AdminOriginService);
export { AdminOriginService };
//# sourceMappingURL=admin-origin.service.js.map