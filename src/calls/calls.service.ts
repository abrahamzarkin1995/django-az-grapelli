import { Injectable, BadRequestException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, MoreThan } from 'typeorm';
import { Call } from './call.entity';
import { WalletService } from '../wallet/wallet.service';
import { RatesService } from '../rates/rates.service';
import { DialCallDto } from './dto/dial-call.dto';
import { EndCallDto } from './dto/end-call.dto';

@Injectable()
export class CallsService {
  constructor(
    @InjectRepository(Call)
    private readonly callRepository: Repository<Call>,
    private readonly walletService: WalletService,
    private readonly ratesService: RatesService,
  ) {}

  async initiateCall(userId: string, dialCallDto: DialCallDto) {
    // Check if user already has an active call
    const activeCall = await this.getActiveCall(userId);
    if (activeCall) {
      throw new BadRequestException('User already has an active call');
    }

    // Get rate for destination
    const rate = await this.ratesService.lookupRate(dialCallDto.to_e164);
    
    // Check user balance (require at least 1 minute worth of credits)
    const balance = await this.walletService.getBalance(userId);
    const requiredCredits = rate.price_per_min_usd * 100; // Convert to credits
    
    if (balance.balance_credits < requiredCredits) {
      throw new ForbiddenException('Insufficient credits for this call');
    }

    // Check call velocity limits (prevent abuse)
    await this.checkCallLimits(userId);

    // Create call record
    const call = this.callRepository.create({
      user_id: userId,
      to_e164: dialCallDto.to_e164,
      from_did: dialCallDto.from_did,
      started_at: new Date(),
      carrier: rate.carrier,
      cost_credits: 0, // Will be calculated on call end
    });

    const savedCall = await this.callRepository.save(call);

    // Generate SIP/WebRTC credentials (mock implementation)
    const sipCredentials = await this.generateSipCredentials(savedCall.id, dialCallDto.to_e164);

    return {
      call_id: savedCall.id,
      sip_credentials: sipCredentials,
      ice_servers: await this.getIceServers(),
      estimated_cost_per_min: rate.price_per_min_usd * 100, // in credits
    };
  }

  async endCall(userId: string, endCallDto: EndCallDto) {
    const call = await this.callRepository.findOne({
      where: { 
        id: endCallDto.call_id, 
        user_id: userId,
        ended_at: null, // Ensure it's still active
      },
    });

    if (!call) {
      throw new BadRequestException('Call not found or already ended');
    }

    // Calculate cost based on duration and rate
    const rate = await this.ratesService.lookupRate(call.to_e164);
    const durationMinutes = endCallDto.duration_s / 60;
    const costCredits = Math.ceil(durationMinutes * rate.price_per_min_usd * 100);

    // Update call record
    call.ended_at = new Date();
    call.duration_s = endCallDto.duration_s;
    call.cost_credits = costCredits;
    call.mos = endCallDto.mos;
    call.disconnect_cause = endCallDto.disconnect_cause || 'completed';
    call.quality_metrics = endCallDto.quality_metrics;

    await this.callRepository.save(call);

    // Debit credits from wallet if call was successful
    if (call.disconnect_cause === 'completed' && costCredits > 0) {
      await this.walletService.debitCredits(
        userId, 
        costCredits, 
        `Call to ${call.to_e164} (${endCallDto.duration_s}s)`
      );
    }

    return {
      call_id: call.id,
      duration_s: call.duration_s,
      cost_credits: costCredits,
      final_balance: await this.walletService.getBalance(userId),
    };
  }

  async getActiveCall(userId: string) {
    return await this.callRepository.findOne({
      where: { 
        user_id: userId,
        ended_at: null,
      },
    });
  }

  async getCallHistory(userId: string, limit: number = 50) {
    const calls = await this.callRepository.find({
      where: { user_id: userId },
      order: { started_at: 'DESC' },
      take: limit,
    });

    return calls.map(call => ({
      id: call.id,
      to_e164: call.to_e164,
      started_at: call.started_at,
      ended_at: call.ended_at,
      duration_s: call.duration_s,
      cost_credits: parseFloat(call.cost_credits.toString()),
      disconnect_cause: call.disconnect_cause,
      mos: call.mos ? parseFloat(call.mos.toString()) : null,
    }));
  }

  async getCallStats(userId: string, days: number = 30) {
    const since = new Date();
    since.setDate(since.getDate() - days);

    const calls = await this.callRepository.find({
      where: { 
        user_id: userId,
        started_at: MoreThan(since),
      },
    });

    const totalCalls = calls.length;
    const totalDuration = calls.reduce((sum, call) => sum + call.duration_s, 0);
    const totalCost = calls.reduce((sum, call) => sum + parseFloat(call.cost_credits.toString()), 0);
    const averageMos = calls.filter(c => c.mos).reduce((sum, call, _, arr) => 
      sum + parseFloat(call.mos.toString()) / arr.length, 0
    );

    return {
      period_days: days,
      total_calls: totalCalls,
      total_duration_s: totalDuration,
      total_cost_credits: totalCost,
      average_mos: averageMos || null,
      success_rate: totalCalls > 0 ? 
        calls.filter(c => c.disconnect_cause === 'completed').length / totalCalls : 0,
    };
  }

  private async checkCallLimits(userId: string) {
    // Check daily call limits for fraud prevention
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const todaysCalls = await this.callRepository.count({
      where: {
        user_id: userId,
        started_at: MoreThan(today),
      },
    });

    // Default limit: 50 calls per day for new users
    const dailyLimit = 50;
    if (todaysCalls >= dailyLimit) {
      throw new ForbiddenException('Daily call limit exceeded');
    }

    // Check for rapid dialing (max 1 call per 10 seconds)
    const recentCall = await this.callRepository.findOne({
      where: { user_id: userId },
      order: { started_at: 'DESC' },
    });

    if (recentCall) {
      const timeDiff = Date.now() - recentCall.started_at.getTime();
      if (timeDiff < 10000) { // 10 seconds
        throw new ForbiddenException('Please wait before making another call');
      }
    }
  }

  private async generateSipCredentials(callId: string, destination: string) {
    // Mock SIP credentials - in real implementation, this would
    // interface with your SIP provider (Telnyx, Twilio, etc.)
    return {
      sip_uri: `sip:${destination}@sip.yourprovider.com`,
      username: `user_${callId}`,
      password: `pass_${Math.random().toString(36).substring(7)}`,
      realm: 'sip.yourprovider.com',
      websocket_url: 'wss://sip.yourprovider.com/ws',
    };
  }

  private async getIceServers() {
    // Return TURN/STUN server configuration
    return [
      { urls: 'stun:stun.l.google.com:19302' },
      {
        urls: process.env.TURN_SERVER_URL || 'turn:localhost:3478',
        username: process.env.TURN_USERNAME || 'user',
        credential: process.env.TURN_PASSWORD || 'pass',
      },
    ];
  }
}
