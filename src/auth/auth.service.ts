import { Injectable, UnauthorizedException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcryptjs';
import { User } from './user.entity';
import { Device } from './device.entity';
import { CreateUserDto } from './dto/create-user.dto';
import { LoginDto } from './dto/login.dto';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Device)
    private readonly deviceRepository: Repository<Device>,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async register(createUserDto: CreateUserDto) {
    const existingUser = await this.userRepository.findOne({
      where: { email: createUserDto.email },
    });

    if (existingUser) {
      throw new BadRequestException('User already exists');
    }

    const user = this.userRepository.create({
      email: createUserDto.email,
      country: createUserDto.country,
      age: createUserDto.age,
    });

    const savedUser = await this.userRepository.save(user);
    return this.generateTokens(savedUser);
  }

  async login(loginDto: LoginDto) {
    const user = await this.userRepository.findOne({
      where: { email: loginDto.email },
    });

    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    if (user.status !== 'active') {
      throw new UnauthorizedException('Account suspended');
    }

    return this.generateTokens(user);
  }

  async exchangeToken(provider: string, token: string, deviceInfo: any) {
    let user: User;

    switch (provider) {
      case 'google':
        user = await this.handleGoogleToken(token);
        break;
      case 'apple':
        user = await this.handleAppleToken(token);
        break;
      default:
        throw new BadRequestException('Unsupported provider');
    }

    // Register/update device
    await this.registerDevice(user.id, deviceInfo);

    return this.generateTokens(user);
  }

  async handleOAuthCallback(profile: any) {
    let user = await this.userRepository.findOne({
      where: [
        { google_id: profile.google_id },
        { apple_id: profile.apple_id },
        { email: profile.email },
      ],
    });

    if (!user) {
      user = this.userRepository.create({
        email: profile.email,
        google_id: profile.google_id,
        apple_id: profile.apple_id,
        country: profile.country || 'US',
        age: profile.age || 18,
      });
      user = await this.userRepository.save(user);
    } else {
      // Update OAuth IDs if they weren't set
      if (profile.google_id && !user.google_id) {
        user.google_id = profile.google_id;
      }
      if (profile.apple_id && !user.apple_id) {
        user.apple_id = profile.apple_id;
      }
      user = await this.userRepository.save(user);
    }

    return this.generateTokens(user);
  }

  private async handleGoogleToken(token: string): Promise<User> {
    // TODO: Verify Google token and extract user info
    // This would typically involve calling Google's tokeninfo endpoint
    throw new BadRequestException('Google token verification not implemented');
  }

  private async handleAppleToken(token: string): Promise<User> {
    // TODO: Verify Apple token and extract user info
    // This would typically involve verifying the JWT with Apple's public keys
    throw new BadRequestException('Apple token verification not implemented');
  }

  private async registerDevice(userId: string, deviceInfo: any) {
    const device = this.deviceRepository.create({
      user_id: userId,
      platform: deviceInfo.platform,
      push_token: deviceInfo.pushToken,
      fingerprint: deviceInfo.fingerprint,
      is_jailbroken: deviceInfo.isJailbroken || false,
      last_seen: new Date(),
    });

    // Upsert device based on fingerprint
    await this.deviceRepository.upsert(device, ['fingerprint']);
  }

  generateTokens(user: User) {
    const payload = { 
      sub: user.id, 
      email: user.email,
      country: user.country,
    };

    return {
      access_token: this.jwtService.sign(payload),
      user: {
        id: user.id,
        email: user.email,
        country: user.country,
        status: user.status,
        created_at: user.created_at,
      },
    };
  }

  async validateUser(userId: string): Promise<User> {
    const user = await this.userRepository.findOne({
      where: { id: userId },
    });

    if (!user || user.status !== 'active') {
      throw new UnauthorizedException();
    }

    return user;
  }
}
