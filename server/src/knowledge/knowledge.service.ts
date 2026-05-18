import { Injectable, OnModuleInit } from '@nestjs/common';
import { randomUUID } from 'crypto';
import * as fs from 'fs';
import * as path from 'path';
import { S3Storage } from 'coze-coding-dev-sdk';

export interface KnowledgeRecord {
  id: string;
  title: string;
  contentType: 'text' | 'image' | 'video' | 'link' | 'audio';
  content: string;
  mediaUrls?: string[];
  mediaKeys?: string[]; // 存储对象存储的key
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
  private storage: S3Storage;

  constructor() {
    // 初始化对象存储
    this.storage = new S3Storage({
      endpointUrl: process.env.COZE_BUCKET_ENDPOINT_URL,
      accessKey: '',
      secretKey: '',
      bucketName: process.env.COZE_BUCKET_NAME,
      region: 'cn-beijing',
    });
  }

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
    mediaKeys?: string[];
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
      mediaKeys: data.mediaKeys,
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
    
    // 为每个记录重新生成签名URL（因为URL可能已过期）
    for (const record of records) {
      if (record.mediaKeys && record.mediaKeys.length > 0) {
        try {
          record.mediaUrls = await Promise.all(
            record.mediaKeys.map(key => 
              this.storage.generatePresignedUrl({ key, expireTime: 30 * 24 * 60 * 60 })
            )
          );
        } catch (error) {
          console.error(`[KnowledgeService] 生成签名URL失败: ${record.id}`, error);
        }
      }
    }
    
    return records.sort((a, b) => 
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  async findOne(id: string): Promise<KnowledgeRecord | null> {
    const record = this.records.get(id);
    if (!record) {
      return null;
    }
    
    // 重新生成签名URL
    if (record.mediaKeys && record.mediaKeys.length > 0) {
      try {
        record.mediaUrls = await Promise.all(
          record.mediaKeys.map(key => 
            this.storage.generatePresignedUrl({ key, expireTime: 30 * 24 * 60 * 60 })
          )
        );
      } catch (error) {
        console.error(`[KnowledgeService] 生成签名URL失败: ${id}`, error);
      }
    }
    
    return record;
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

    // 删除对象存储中的媒体文件
    if (record.mediaKeys && record.mediaKeys.length > 0) {
      for (const key of record.mediaKeys) {
        try {
          await this.storage.deleteFile({ fileKey: key });
          console.log(`[KnowledgeService] 已删除对象存储文件: ${key}`);
        } catch (error) {
          console.error(`[KnowledgeService] 删除对象存储文件失败: ${key}`, error);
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
