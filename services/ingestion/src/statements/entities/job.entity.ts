import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, Index } from 'typeorm';
import { IsNotEmpty } from 'class-validator';

@Entity('jobs')
export class Job {
  @PrimaryGeneratedColumn('uuid')
  job_id: string;

  @Column({ type: 'uuid' })
  @Index()
  @IsNotEmpty()
  user_id: string;

  @Column({ type: 'varchar', length: 50, default: 'QUEUED' })
  @Index()
  status: 'QUEUED' | 'PROCESSING' | 'COMPLETED' | 'FAILED';

  @Column({ type: 'varchar', length: 255 })
  @IsNotEmpty()
  file_key: string;

  @Column({ type: 'varchar', length: 255 })
  @IsNotEmpty()
  original_filename: string;

  @Column({ type: 'text', nullable: true })
  error_message?: string;

  @CreateDateColumn({ type: 'timestamptz' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updated_at: Date;
}
