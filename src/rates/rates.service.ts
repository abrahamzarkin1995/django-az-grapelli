import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Like } from 'typeorm';
import { Rate } from './rate.entity';

@Injectable()
export class RatesService {
  constructor(
    @InjectRepository(Rate)
    private readonly rateRepository: Repository<Rate>,
  ) {}

  async lookupRate(e164: string) {
    if (!e164 || !e164.startsWith('+')) {
      throw new BadRequestException('Invalid E.164 number format');
    }

    // Remove the '+' and find the longest matching prefix
    const cleanNumber = e164.substring(1);
    let bestMatch: Rate | null = null;
    let longestPrefix = 0;

    // Try different prefix lengths (1 to 4 digits typically)
    for (let length = Math.min(cleanNumber.length, 4); length >= 1; length--) {
      const prefix = cleanNumber.substring(0, length);
      
      const rate = await this.rateRepository.findOne({
        where: { 
          prefix,
          is_active: true,
        },
      });

      if (rate && prefix.length > longestPrefix) {
        bestMatch = rate;
        longestPrefix = prefix.length;
        break; // Since we're going from longest to shortest, first match is best
      }
    }

    if (!bestMatch) {
      throw new BadRequestException('No rate found for destination');
    }

    return {
      prefix: bestMatch.prefix,
      country: bestMatch.country,
      description: bestMatch.description,
      price_per_min_usd: parseFloat(bestMatch.price_per_min_usd.toString()),
      carrier: bestMatch.carrier,
      quality_score: parseFloat(bestMatch.quality_score.toString()),
    };
  }

  async getCountries() {
    const rates = await this.rateRepository
      .createQueryBuilder('rate')
      .select(['rate.country', 'rate.prefix', 'rate.price_per_min_usd', 'rate.description'])
      .where('rate.is_active = :active', { active: true })
      .orderBy('rate.country', 'ASC')
      .getMany();

    // Group by country
    const countries = rates.reduce((acc, rate) => {
      if (!acc[rate.country]) {
        acc[rate.country] = {
          country: rate.country,
          description: rate.description,
          rates: [],
        };
      }
      
      acc[rate.country].rates.push({
        prefix: rate.prefix,
        price_per_min_usd: parseFloat(rate.price_per_min_usd.toString()),
      });
      
      return acc;
    }, {});

    return Object.values(countries);
  }

  async searchRates(query: string) {
    const rates = await this.rateRepository.find({
      where: [
        { country: Like(`%${query}%`) },
        { description: Like(`%${query}%`) },
        { prefix: Like(`%${query}%`) },
      ],
      take: 50,
      order: { country: 'ASC' },
    });

    return rates.map(rate => ({
      prefix: rate.prefix,
      country: rate.country,
      description: rate.description,
      price_per_min_usd: parseFloat(rate.price_per_min_usd.toString()),
      quality_score: parseFloat(rate.quality_score.toString()),
    }));
  }

  // Admin function to seed rate data
  async seedRates() {
    const sampleRates = [
      { prefix: '1', country: 'US', description: 'United States', price_per_min_usd: 0.015 },
      { prefix: '44', country: 'GB', description: 'United Kingdom', price_per_min_usd: 0.025 },
      { prefix: '33', country: 'FR', description: 'France', price_per_min_usd: 0.030 },
      { prefix: '49', country: 'DE', description: 'Germany', price_per_min_usd: 0.028 },
      { prefix: '81', country: 'JP', description: 'Japan', price_per_min_usd: 0.035 },
      { prefix: '86', country: 'CN', description: 'China', price_per_min_usd: 0.020 },
      { prefix: '91', country: 'IN', description: 'India', price_per_min_usd: 0.012 },
      { prefix: '55', country: 'BR', description: 'Brazil', price_per_min_usd: 0.040 },
      { prefix: '61', country: 'AU', description: 'Australia', price_per_min_usd: 0.045 },
      { prefix: '27', country: 'ZA', description: 'South Africa', price_per_min_usd: 0.055 },
    ];

    for (const rateData of sampleRates) {
      const existingRate = await this.rateRepository.findOne({
        where: { prefix: rateData.prefix },
      });

      if (!existingRate) {
        const rate = this.rateRepository.create({
          ...rateData,
          carrier: 'default',
          quality_score: 0.9,
          is_active: true,
        });
        
        await this.rateRepository.save(rate);
      }
    }
  }
}
