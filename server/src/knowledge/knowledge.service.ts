import { Injectable, OnModuleInit } from '@nestjs/common';
import { randomUUID } from 'crypto';
import * as fs from 'fs';
import * as path from 'path';

export interface KnowledgeRecord {
  id: string;
  title: string;
  contentType: 'text' | 'image' | 'video' | 'link' | 'audio';
  content: string;
  mediaUrls?: string[];
  summary?: string;
  tags?: string[];
  relatedPapers?: string[];
  source?: string;
  sourceUrl?: string;
  createdAt: string;
  updatedAt: string;
}

const DATA_DIR = path.join(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIR, 'knowledge.json');

@Injectable()
export class KnowledgeService implements OnModuleInit {
  private records: Map<string, KnowledgeRecord> = new Map();

  async onModuleInit() {
    // 模块初始化时从文件加载数据
    await this.loadFromFile();
  }

  private async loadFromFile(): Promise<void> {
    try {
      // 确保数据目录存在
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }

      // 读取数据文件
      if (fs.existsSync(DATA_FILE)) {
        const data = fs.readFileSync(DATA_FILE, 'utf-8');
        const records: KnowledgeRecord[] = JSON.parse(data);
        records.forEach(record => {
          this.records.set(record.id, record);
        });
        console.log(`[KnowledgeService] 已从文件加载 ${records.length} 条知识记录`);
      } else {
        // 创建空文件
        fs.writeFileSync(DATA_FILE, '[]', 'utf-8');
        console.log('[KnowledgeService] 创建新的数据文件');
      }
    } catch (error) {
      console.error('[KnowledgeService] 加载数据失败:', error);
      // 初始化为空
      fs.writeFileSync(DATA_FILE, '[]', 'utf-8');
    }
  }

  private async saveToFile(): Promise<void> {
    try {
      const records = Array.from(this.records.values());
      fs.writeFileSync(DATA_FILE, JSON.stringify(records, null, 2), 'utf-8');
      console.log(`[KnowledgeService] 已保存 ${records.length} 条知识记录到文件`);
    } catch (error) {
      console.error('[KnowledgeService] 保存数据失败:', error);
    }
  }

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
    const now = new Date().toISOString();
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
    await this.saveToFile();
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
      updatedAt: new Date().toISOString(),
    };

    this.records.set(id, updated);
    await this.saveToFile();
    return updated;
  }

  async remove(id: string): Promise<boolean> {
    const record = this.records.get(id);
    if (!record) {
      return false;
    }

    // 删除关联的媒体文件
    if (record.mediaUrls && record.mediaUrls.length > 0) {
      const mediaDir = path.join(process.cwd(), 'data', 'media');
      
      for (const url of record.mediaUrls) {
        // 从URL中提取文件名
        // URL格式: /api/upload/file/filename
        const match = url.match(/\/api\/upload\/file\/(.+)$/);
        if (match) {
          const filename = match[1];
          const filePath = path.join(mediaDir, filename);
          
          try {
            if (fs.existsSync(filePath)) {
              fs.unlinkSync(filePath);
              console.log(`[KnowledgeService] 已删除媒体文件: ${filename}`);
            }
          } catch (error) {
            console.error(`[KnowledgeService] 删除媒体文件失败: ${filename}`, error);
          }
        }
      }
    }

    const result = this.records.delete(id);
    if (result) {
      await this.saveToFile();
    }
    return result;
  }
}
