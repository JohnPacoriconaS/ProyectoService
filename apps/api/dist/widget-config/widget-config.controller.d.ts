import { ConfigService } from '@nestjs/config';
export declare class WidgetConfigController {
    private readonly config;
    constructor(config: ConfigService);
    getPublicWidgetConfig(): {
        apiUrl: string;
        sdkUrl: string;
    };
}
