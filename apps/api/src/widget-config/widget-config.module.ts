import { Module } from '@nestjs/common';
import { WidgetConfigController } from './widget-config.controller.js';

@Module({
  controllers: [WidgetConfigController],
})
export class WidgetConfigModule {}
