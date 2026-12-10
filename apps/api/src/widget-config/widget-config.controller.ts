import { Controller, Get, Header } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Controller('widget-config')
export class WidgetConfigController {
  constructor(private readonly config: ConfigService) {}

  @Get()
  @Header('Cache-Control', 'no-store, max-age=0')
  getPublicWidgetConfig() {
    return {
      apiUrl: this.config.get<string>('WIDGET_API_URL') ?? '',
      sdkUrl: this.config.get<string>('WIDGET_SDK_URL') ?? '',
    };
  }
}
