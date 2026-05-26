import { Controller, Get } from '@nestjs/common';
import { SalaryInsightsService } from './salary-insights.service';

@Controller('salary-insights')
export class SalaryInsightsController {
  constructor(private readonly salaryInsightsService: SalaryInsightsService) {}

  @Get('salary-by-country')
  salaryByCountry() {
    return this.salaryInsightsService.salaryByCountry();
  }

  @Get('min-salary-by-country')
  minSalaryByCountry() {
    return this.salaryInsightsService.minSalaryByCountry();
  }

  @Get('max-salary-by-country')
  maxSalaryByCountry() {
    return this.salaryInsightsService.maxSalaryByCountry();
  }

  @Get('avg-salary-by-country')
  avgSalaryByCountry() {
    return this.salaryInsightsService.avgSalaryByCountry();
  }

  @Get('average-by-job-title-country')
  averageByJobTitleAndCountry() {
    return this.salaryInsightsService.averageByJobTitleAndCountry();
  }

  @Get('hr-metrics')
  hrMetrics() {
    return this.salaryInsightsService.hrMetrics();
  }

  @Get('summary')
  summary() {
    return this.salaryInsightsService.summary();
  }
}
