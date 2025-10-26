import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn } from 'typeorm';

@Entity('rates')
export class Rate {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  prefix: string; // E.164 prefix

  @Column()
  country: string;

  @Column()
  description: string; // Country/region description

  @Column({ type: 'decimal', precision: 8, scale: 4 })
  price_per_min_usd: number;

  @Column({ nullable: true })
  carrier?: string; // Primary carrier for this route

  @Column({ type: 'decimal', precision: 5, scale: 2, default: 1.0 })
  quality_score: number; // 0.0-1.0, affects routing decisions

  @Column({ type: 'boolean', default: true })
  is_active: boolean;

  @CreateDateColumn()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;
}
