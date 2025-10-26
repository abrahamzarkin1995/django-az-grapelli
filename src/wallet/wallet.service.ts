import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { Wallet } from './wallet.entity';
import { LedgerEntry } from './ledger.entity';
import { Subscription } from './subscription.entity';
import { AdGrant } from './ad-grant.entity';
import { PurchaseCreditsDto } from './dto/purchase-credits.dto';
import { RedeemAdDto } from './dto/redeem-ad.dto';

@Injectable()
export class WalletService {
  constructor(
    @InjectRepository(Wallet)
    private readonly walletRepository: Repository<Wallet>,
    @InjectRepository(LedgerEntry)
    private readonly ledgerRepository: Repository<LedgerEntry>,
    @InjectRepository(Subscription)
    private readonly subscriptionRepository: Repository<Subscription>,
    @InjectRepository(AdGrant)
    private readonly adGrantRepository: Repository<AdGrant>,
    private readonly dataSource: DataSource,
  ) {}

  async getBalance(userId: string) {
    let wallet = await this.walletRepository.findOne({
      where: { user_id: userId },
    });

    if (!wallet) {
      wallet = await this.createWallet(userId);
    }

    return {
      balance_credits: parseFloat(wallet.balance_credits.toString()),
      updated_at: wallet.created_at,
    };
  }

  async getTransactionHistory(userId: string, limit: number = 50) {
    const transactions = await this.ledgerRepository.find({
      where: { user_id: userId },
      order: { created_at: 'DESC' },
      take: limit,
    });

    return transactions;
  }

  async debitCredits(userId: string, amount: number, description?: string) {
    return await this.dataSource.transaction(async (manager) => {
      // Get current wallet
      const wallet = await manager.findOne(Wallet, {
        where: { user_id: userId },
        lock: { mode: 'pessimistic_write' },
      });

      if (!wallet) {
        throw new BadRequestException('Wallet not found');
      }

      const currentBalance = parseFloat(wallet.balance_credits.toString());
      if (currentBalance < amount) {
        throw new BadRequestException('Insufficient credits');
      }

      // Update wallet balance
      wallet.balance_credits = (currentBalance - amount).toFixed(2) as any;
      await manager.save(wallet);

      // Create ledger entry
      const ledgerEntry = manager.create(LedgerEntry, {
        user_id: userId,
        type: 'call_debit',
        amount: 0, // No USD amount for debits
        currency: 'USD',
        credits: -amount,
        description,
      });
      await manager.save(ledgerEntry);

      return wallet;
    });
  }

  async creditWallet(userId: string, credits: number, type: string, extRef?: string, description?: string) {
    return await this.dataSource.transaction(async (manager) => {
      // Get or create wallet
      let wallet = await manager.findOne(Wallet, {
        where: { user_id: userId },
        lock: { mode: 'pessimistic_write' },
      });

      if (!wallet) {
        wallet = manager.create(Wallet, {
          user_id: userId,
          balance_credits: 0,
        });
      }

      // Update wallet balance
      const currentBalance = parseFloat(wallet.balance_credits.toString());
      wallet.balance_credits = (currentBalance + credits).toFixed(2) as any;
      await manager.save(wallet);

      // Create ledger entry
      const ledgerEntry = manager.create(LedgerEntry, {
        user_id: userId,
        type: type as any,
        amount: 0, // Will be set by calling function if applicable
        currency: 'USD',
        credits,
        ext_ref: extRef,
        description,
      });
      await manager.save(ledgerEntry);

      return wallet;
    });
  }

  async verifyPurchase(userId: string, purchaseDto: PurchaseCreditsDto) {
    // TODO: Implement RevenueCat purchase verification
    // This would typically involve calling RevenueCat API to verify the purchase

    const credits = this.calculateCreditsFromAmount(purchaseDto.amount);
    
    await this.creditWallet(
      userId,
      credits,
      'purchase',
      purchaseDto.transactionId,
      `Purchased ${credits} credits`
    );

    return { success: true, credits };
  }

  async redeemAdReward(userId: string, redeemAdDto: RedeemAdDto) {
    // Check daily limits
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const dailyGrants = await this.adGrantRepository.count({
      where: {
        user_id: userId,
        created_at: { $gte: today } as any,
      },
    });

    if (dailyGrants >= 5) { // Daily limit
      throw new BadRequestException('Daily ad reward limit reached');
    }

    // Create ad grant record (pending verification)
    const adGrant = this.adGrantRepository.create({
      user_id: userId,
      network: redeemAdDto.network,
      placement_id: redeemAdDto.placementId,
      value_credits: redeemAdDto.credits,
      ssv_token: redeemAdDto.ssvToken,
      is_verified: false,
    });

    await this.adGrantRepository.save(adGrant);

    // TODO: Implement server-side verification with ad network
    // For now, we'll assume verification is successful
    await this.verifyAdReward(adGrant.id);

    return { success: true, credits: redeemAdDto.credits };
  }

  private async verifyAdReward(adGrantId: string) {
    const adGrant = await this.adGrantRepository.findOne({
      where: { id: adGrantId },
    });

    if (!adGrant || adGrant.is_verified) {
      return;
    }

    // TODO: Implement actual server-side verification
    // This would involve calling the ad network's API to verify the reward

    // Mark as verified and credit the wallet
    adGrant.is_verified = true;
    await this.adGrantRepository.save(adGrant);

    await this.creditWallet(
      adGrant.user_id,
      parseFloat(adGrant.value_credits.toString()),
      'ad_grant',
      adGrant.id,
      `Ad reward from ${adGrant.network}`
    );
  }

  async handleRevenueCatWebhook(webhookData: any) {
    // TODO: Implement RevenueCat webhook handling
    // This would process subscription events, purchases, etc.
    console.log('RevenueCat webhook received:', webhookData);
    
    return { received: true };
  }

  private async createWallet(userId: string): Promise<Wallet> {
    const wallet = this.walletRepository.create({
      user_id: userId,
      balance_credits: 0,
    });

    return await this.walletRepository.save(wallet);
  }

  private calculateCreditsFromAmount(usdAmount: number): number {
    // Example: $1 = 100 credits
    return usdAmount * 100;
  }
}
