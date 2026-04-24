import { Injectable } from '@nestjs/common';
import { randomUUID } from 'crypto';

export interface KnowledgeRecord {
  id: string;
  title: string;
  contentType: 'text' | 'image' | 'video' | 'link';
  content: string;
  mediaUrls?: string[];
  summary?: string;
  tags?: string[];
  relatedPapers?: string[];
  source?: string;
  sourceUrl?: string;
  createdAt: Date;
  updatedAt: Date;
}

@Injectable()
export class KnowledgeService {
  private records: Map<string, KnowledgeRecord> = new Map();

  async create(data: {
    title: string;
    contentType: string;
    content: string;
    mediaUrls?: string[];
    summary?: string;
    tags?: string[];
    relatedPapers?: string[];
    source?: string;
    sourceUrl?: string;
  }): Promise<KnowledgeRecord> {
    const now = new Date();
    const record: KnowledgeRecord = {
      id: randomUUID(),
      title: data.title,
      contentType: data.contentType as KnowledgeRecord['contentType'],
      content: data.content,
      mediaUrls: data.mediaUrls,
      summary: data.summary,
      tags: data.tags,
      relatedPapers: data.relatedPapers,
      source: data.source,
      sourceUrl: data.sourceUrl,
      createdAt: now,
      updatedAt: now,
    };

    this.records.set(record.id, record);
    return record;
  }

  async findAll(): Promise<KnowledgeRecord[]> {
    const records = Array.from(this.records.values());
    return records.sort((a, b) => 
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  async findOne(id: string): Promise<KnowledgeRecord | null> {
    return this.records.get(id) || null;
  }

  async update(
    id: string,
    data: Partial<{
      title: string;
      content: string;
      summary: string;
      tags: string[];
      relatedPapers: string[];
    }>
  ): Promise<KnowledgeRecord | null> {
    const record = this.records.get(id);
    if (!record) {
      return null;
    }

    const updated: KnowledgeRecord = {
      ...record,
      ...data,
      updatedAt: new Date(),
    };

    this.records.set(id, updated);
    return updated;
  }

  async remove(id: string): Promise<boolean> {
    return this.records.delete(id);
  }
}
