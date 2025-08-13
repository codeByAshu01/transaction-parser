import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, Index, OneToMany } from 'typeorm';
import { IsNotEmpty } from 'class-validator';

import { Transaction } from './transaction.entity';

@Entity('accounts')
export class Account {
  @PrimaryGeneratedColumn('uuid')
  account_id: string;

  @Column({ type: 'uuid' })
  @Index()
  @IsNotEmpty()
  user_id: string;

  @Column({ type: 'varchar', length: 100 })
  @IsNotEmpty()
  account_name: string;

  @Column({ type: 'varchar', length: 100 })
  @IsNotEmpty()
  institution: string;

  @Column({ type: 'varchar', length: 50 })
  @IsNotEmpty()
  account_type: string;

  @Column({ type: 'varchar', length: 20, nullable: true })
  account_number_masked?: string;

  @CreateDateColumn({ type: 'timestamptz' })
  created_at: Date;

  @OneToMany(() => Transaction, transaction => transaction.account)
  transactions: Transaction[];
}
