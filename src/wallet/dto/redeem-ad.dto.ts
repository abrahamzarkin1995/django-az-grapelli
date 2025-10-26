import { IsString, IsNumber, Min, Max } from 'class-validator';

export class RedeemAdDto {
  @IsString()
  network: string; // AdMob, ironSource, etc.

  @IsString()
  placementId: string;

  @IsNumber()
  @Min(1)
  @Max(50)
  credits: number;

  @IsString()
  ssvToken: string; // Server-side verification token
}
