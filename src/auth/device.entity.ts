import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, CreateDateColumn, UpdateDateColumn } from 'typeorm';
import { User } from './user.entity';

@Entity('devices')
export class Device {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  user_id: string;

  @Column({
    type: 'enum',
    enum: ['ios', 'android'],
  })
  platform: 'ios' | 'android';

  @Column({ nullable: true })
  push_token?: string;

  @Column()
  fingerprint: string;

  @Column({ type: 'timestamp', nullable: true })
  last_seen?: Date;

  @Column({ type: 'boolean', default: false })
  is_jailbroken: boolean;

  @CreateDateColumn()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;

  @ManyToOne(() => User, user => user.devices, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;
}
