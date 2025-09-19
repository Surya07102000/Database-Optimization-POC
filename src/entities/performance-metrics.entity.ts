import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Index,
} from 'typeorm';

@Entity('performance_metrics')
@Index(['optimizationType'])
@Index(['timestamp'])
export class PerformanceMetrics {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'text' })
  query: string;

  @Column({ type: 'decimal', precision: 10, scale: 4 })
  executionTime: number;

  @Column({ type: 'int' })
  rowsReturned: number;

  @Column({ type: 'boolean', default: false })
  indexUsed: boolean;

  @Column({ type: 'varchar', length: 50, nullable: true })
  optimizationType: string;

  @CreateDateColumn()
  timestamp: Date;
}
