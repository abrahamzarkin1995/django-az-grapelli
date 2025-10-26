import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { RatesService } from './rates.service';

@Controller('rates')
@UseGuards(AuthGuard('jwt'))
export class RatesController {
  constructor(private readonly ratesService: RatesService) {}

  @Get('lookup')
  async lookupRate(@Query('e164') e164: string) {
    return this.ratesService.lookupRate(e164);
  }

  @Get('countries')
  async getCountries() {
    return this.ratesService.getCountries();
  }

  @Get('search')
  async searchRates(@Query('query') query: string) {
    return this.ratesService.searchRates(query);
  }
}
