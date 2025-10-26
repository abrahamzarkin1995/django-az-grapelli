import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, CreateDateColumn } from 'typeorm';
import { User } from '../auth/user.entity';

@Entity('subscriptions')
export class Subscription {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  user_id: string;

  @Column()
  product_id: string;

  @Column({
    type: 'enum',
    enum: ['apple', 'google'],
  })
  store: 'apple' | 'google';

  @Column({
    type: 'enum',
    enum: ['active', 'expired', 'cancelled', 'paused'],
    default: 'active',
  })
  status: 'active' | 'expired' | 'cancelled' | 'paused';

  @Column({ type: 'timestamp', nullable: true })
  renews_at?: Date;

  @Column({ nullable: true })
  rc_entitlement_id?: string; // RevenueCat entitlement ID

  @Column({ type: 'text', nullable: true })
  original_transaction_id?: string;

  @CreateDateColumn()
  created_at: Date;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;
}
