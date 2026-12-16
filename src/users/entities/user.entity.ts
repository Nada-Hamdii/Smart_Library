import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  OneToOne,
  type Relation,
} from 'typeorm';
import { Profile } from './profile.entity';
import { TimestampEntity } from '../../common/entities/timestamp.entity';

export enum UserRole {
  ADMIN = 'ADMIN',
  STUDENT = 'STUDENT',
}

@Entity('users')
export class User extends TimestampEntity {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ unique: true }) email: string;
  @Column({ select: false }) password: string;
  @Column({ type: 'varchar', length: 64, nullable: true, select: false })
  resetTokenHash: string | null;
  @Column({ type: 'datetime', nullable: true, select: false })
  resetTokenExpiresAt: Date | null;
  @Column({ type: 'enum', enum: UserRole, default: UserRole.STUDENT })
  role: UserRole;
  @OneToOne(() => Profile, (p) => p.user) profile: Relation<Profile>;
}
