import { IsNumber, IsString, Min } from 'class-validator';

export class PurchaseCreditsDto {
  @IsNumber()
  @Min(0.99)
  amount: number; // USD amount

  @IsString()
  transactionId: string; // Store transaction ID

  @IsString()
  productId: string; // Product ID from store

  @IsString()
  receipt: string; // Receipt data
}
