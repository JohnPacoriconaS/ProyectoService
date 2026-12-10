import { BadRequestException, Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ReportQuerySchema } from '@satisfaccion/schemas';
import { ReportsService } from './reports.service.js';
import { AdminSessionGuard } from '../admin-auth/guards/admin-session.guard.js';

@Controller('reports')
@UseGuards(AdminSessionGuard)
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get('overview')
  overview() {
    return this.reportsService.overview();
  }

  @Get('systems')
  systemsReport() {
    return this.reportsService.systemsReport();
  }

  @Get('ratings')
  ratingsReport() {
    return this.reportsService.ratingsReport();
  }

  @Get('custom')
  async customReport(@Query() query: unknown) {
    const result = ReportQuerySchema.safeParse(query);
    if (!result.success) throw new BadRequestException(result.error.issues);
    return this.reportsService.customReport(result.data);
  }
}
