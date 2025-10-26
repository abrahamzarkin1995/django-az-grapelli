import { Controller, Get, Post, Body, Query, UseGuards, Req } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { CallsService } from './calls.service';
import { DialCallDto } from './dto/dial-call.dto';
import { EndCallDto } from './dto/end-call.dto';

@Controller('calls')
@UseGuards(AuthGuard('jwt'))
export class CallsController {
  constructor(private readonly callsService: CallsService) {}

  @Post('dial')
  async dialCall(@Body() dialCallDto: DialCallDto, @Req() req) {
    return this.callsService.initiateCall(req.user.id, dialCallDto);
  }

  @Post('end')
  async endCall(@Body() endCallDto: EndCallDto, @Req() req) {
    return this.callsService.endCall(req.user.id, endCallDto);
  }

  @Get('history')
  async getCallHistory(@Req() req, @Query('limit') limit: number = 50) {
    return this.callsService.getCallHistory(req.user.id, limit);
  }

  @Get('active')
  async getActiveCall(@Req() req) {
    return this.callsService.getActiveCall(req.user.id);
  }

  @Get('stats')
  async getCallStats(@Req() req, @Query('days') days: number = 30) {
    return this.callsService.getCallStats(req.user.id, days);
  }
}
