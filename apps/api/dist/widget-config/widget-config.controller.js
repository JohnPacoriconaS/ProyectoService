var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { Controller, Get, Header } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
let WidgetConfigController = class WidgetConfigController {
    config;
    constructor(config) {
        this.config = config;
    }
    getPublicWidgetConfig() {
        return {
            apiUrl: this.config.get('WIDGET_API_URL') ?? '',
            sdkUrl: this.config.get('WIDGET_SDK_URL') ?? '',
        };
    }
};
__decorate([
    Get(),
    Header('Cache-Control', 'no-store, max-age=0'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], WidgetConfigController.prototype, "getPublicWidgetConfig", null);
WidgetConfigController = __decorate([
    Controller('widget-config'),
    __metadata("design:paramtypes", [ConfigService])
], WidgetConfigController);
export { WidgetConfigController };
//# sourceMappingURL=widget-config.controller.js.map