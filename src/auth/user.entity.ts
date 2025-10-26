import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, OneToMany } from 'typeorm';
import { Device } from './device.entity';
import { Wallet } from '../wallet/wallet.entity';
import { Call } from '../calls/call.entity';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  email: string;

  @Column({ nullable: true })
  apple_id?: string;

  @Column({ nullable: true })
  google_id?: string;

  @Column({ length: 3 })
  country: string;

  @Column({ type: 'smallint' })
  age: number;

  @Column({ 
    type: 'enum', 
    enum: ['active', 'suspended', 'banned'],
    default: 'active' 
  })
  status: 'active' | 'suspended' | 'banned';

  @Column({ type: 'decimal', precision: 5, scale: 2, default: 0 })
  risk_score: number;

  @CreateDateColumn()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;

  @OneToMany(() => Device, device => device.user)
  devices: Device[];

  @OneToMany(() => Wallet, wallet => wallet.user)
  wallets: Wallet[];

  @OneToMany(() => Call, call => call.user)
  calls: Call[];
}
