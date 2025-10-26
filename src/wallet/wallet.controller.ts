import { Controller, Get, Post, Body, UseGuards, Req } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { WalletService } from './wallet.service';
import { PurchaseCreditsDto } from './dto/purchase-credits.dto';
import { RedeemAdDto } from './dto/redeem-ad.dto';

@Controller('wallet')
@UseGuards(AuthGuard('jwt'))
export class WalletController {
  constructor(private readonly walletService: WalletService) {}

  @Get('balance')
  async getBalance(@Req() req) {
    return this.walletService.getBalance(req.user.id);
  }

  @Get('history')
  async getTransactionHistory(@Req() req) {
    return this.walletService.getTransactionHistory(req.user.id);
  }

  @Post('purchase/verify')
  async verifyPurchase(@Body() purchaseDto: PurchaseCreditsDto, @Req() req) {
    return this.walletService.verifyPurchase(req.user.id, purchaseDto);
  }

  @Post('redeem-ad')
  async redeemAd(@Body() redeemAdDto: RedeemAdDto, @Req() req) {
    return this.walletService.redeemAdReward(req.user.id, redeemAdDto);
  }

  @Post('rc-webhook')
  async handleRevenueCatWebhook(@Body() webhookData: any) {
    return this.walletService.handleRevenueCatWebhook(webhookData);
  }
}
