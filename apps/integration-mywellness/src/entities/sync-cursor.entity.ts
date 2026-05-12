import { Column, Entity, PrimaryColumn, UpdateDateColumn } from 'typeorm';

@Entity('sync_cursors')
export class SyncCursor {
  @PrimaryColumn({ type: 'uuid' })
  tenantId!: string;

  @Column({ type: 'varchar', default: 'users' })
  resource!: string;

  @Column({ type: 'varchar', nullable: true })
  cursor!: string | null;

  @UpdateDateColumn()
  updatedAt!: Date;
}
