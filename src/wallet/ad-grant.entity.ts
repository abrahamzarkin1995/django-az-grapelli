import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, CreateDateColumn } from 'typeorm';
import { User } from '../auth/user.entity';

@Entity('ad_grants')
export class AdGrant {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  user_id: string;

  @Column()
  network: string; // AdMob, ironSource, etc.

  @Column()
  placement_id: string;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  value_credits: number;

  @Column({ nullable: true })
  ssv_token?: string; // Server-side verification token

  @Column({ type: 'boolean', default: false })
  is_verified: boolean;

  @CreateDateColumn()
  created_at: Date;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;
}
