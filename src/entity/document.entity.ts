import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { DocumentType } from './document-type.entity';

@Entity()
export class Document {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ nullable: true })
  title?: string;

  @Column({ nullable: true })
  author?: string;

  @Column({ nullable: true })
  documentType?: string; // pdf, doc, docx, txt, etc.

  @Column({ nullable: true })
  documentTypeId?: number; // ID của loại tài liệu từ bảng document_types

  @Column({ nullable: true })
  documentTypeName?: string; // Tên loại tài liệu

  @ManyToOne(() => DocumentType, { nullable: true })
  @JoinColumn({ name: 'documentTypeId' })
  documentTypeInfo?: DocumentType;

  @Column()
  filename: string;

  @Column()
  originalName: string;

  @Column()
  path: string;

  @Column('bigint')
  size: number;

  @Column()
  mimetype: string;

  @Column({ nullable: true, type: 'text' })
  description?: string;

  @CreateDateColumn()
  uploadDate: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
