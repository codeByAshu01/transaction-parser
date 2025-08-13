import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, Index, ManyToOne, JoinColumn } from 'typeorm';
import { IsNotEmpty, IsNumber, IsDate } from 'class-validator';

import { Account } from './account.entity';

@Entity('transactions')
export class Transaction {
  @PrimaryGeneratedColumn('uuid')
  transaction_id: string;

  @Column({ type: 'uuid' })
  @Index()
  @IsNotEmpty()
  account_id: string;

  @Column({ type: 'date' })
  @IsDate()
  transaction_date: Date;

  @Column({ type: 'text' })
  @IsNotEmpty()
  description_raw: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  description_clean?: string;

  @Column({ type: 'numeric', precision: 12, scale: 2 })
  @IsNumber()
  amount: number;

  @Column({ type: 'enum', enum: ['DEBIT', 'CREDIT'] })
  @IsNotEmpty()
  transaction_type: 'DEBIT' | 'CREDIT';

  @Column({ type: 'varchar', length: 100, nullable: true })
  category?: string;

  @Column({ type: 'boolean', default: false })
  is_upi: boolean;

  @CreateDateColumn({ type: 'timestamptz' })
  created_at: Date;

  @ManyToOne(() => Account, account => account.transactions)
  @JoinColumn({ name: 'account_id' })
  account: Account;
}
