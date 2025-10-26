import { IsEmail, IsString, IsNumber, Min, Max, Length } from 'class-validator';

export class CreateUserDto {
  @IsEmail()
  email: string;

  @IsString()
  @Length(2, 3)
  country: string;

  @IsNumber()
  @Min(13)
  @Max(120)
  age: number;
}
