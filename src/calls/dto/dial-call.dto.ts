import { IsString, IsOptional, Matches } from 'class-validator';

export class DialCallDto {
  @IsString()
  @Matches(/^\+[1-9]\d{1,14}$/, { message: 'Invalid E.164 phone number format' })
  to_e164: string;

  @IsOptional()
  @IsString()
  from_did?: string;
}
