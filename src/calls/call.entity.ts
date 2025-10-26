import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, CreateDateColumn } from 'typeorm';
import { User } from '../auth/user.entity';

@Entity('calls')
export class Call {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  user_id: string;

  @Column()
  to_e164: string; // Destination number in E.164 format

  @Column({ nullable: true })
  from_did?: string; // DID used (if any)

  @Column({ type: 'timestamp' })
  started_at: Date;

  @Column({ type: 'timestamp', nullable: true })
  ended_at?: Date;

  @Column({ type: 'integer', default: 0 })
  duration_s: number; // Duration in seconds

  @Column({ type: 'decimal', precision: 10, scale: 4, default: 0 })
  cost_credits: number;

  @Column({ nullable: true })
  carrier?: string; // Which carrier was used

  @Column({ type: 'decimal', precision: 3, scale: 2, nullable: true })
  mos?: number; // Mean Opinion Score (1.0-5.0)

  @Column({
    type: 'enum',
    enum: ['completed', 'failed', 'busy', 'no_answer', 'cancelled'],
    default: 'completed',
  })
  disconnect_cause: 'completed' | 'failed' | 'busy' | 'no_answer' | 'cancelled';

  @Column({ type: 'text', nullable: true })
  quality_metrics?: string; // JSON string with detailed metrics

  @CreateDateColumn()
  created_at: Date;

  @ManyToOne(() => User, user => user.calls, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;
}
