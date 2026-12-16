import { CreateDateColumn, UpdateDateColumn,
 DeleteDateColumn, VersionColumn } from 'typeorm';
export abstract class TimestampEntity {
 @CreateDateColumn() createdAt: Date;
 @UpdateDateColumn() updatedAt: Date;
 @DeleteDateColumn() deletedAt: Date | null;
 @VersionColumn() version: number;
}