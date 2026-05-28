import { Injectable, OnModuleInit } from '@nestjs/common';
import { randomUUID } from 'crypto';
import * as fs from 'fs';
import * as path from 'path';
import { NovelRecord, NovelChapter } from './novel.interface';

const DATA_DIR = path.join(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIR, 'novels.json');

@Injectable()
export class NovelService implements OnModuleInit {
  private records: Map<string, NovelRecord> = new Map();

  async onModuleInit() {
    await this.loadFromFile();
  }

  private async loadFromFile(): Promise<void> {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }

      if (fs.existsSync(DATA_FILE)) {
        const data = fs.readFileSync(DATA_FILE, 'utf-8');
        const records: NovelRecord[] = JSON.parse(data);
        records.forEach((record) => {
          this.records.set(record.id, record);
        });
        console.log(`[NovelService] 已从文件加载 ${records.length} 部小说`);
      } else {
        fs.writeFileSync(DATA_FILE, '[]', 'utf-8');
        console.log('[NovelService] 创建新的数据文件');
      }
    } catch (error) {
      console.error('[NovelService] 加载数据失败:', error);
      fs.writeFileSync(DATA_FILE, '[]', 'utf-8');
    }
  }

  private async saveToFile(): Promise<void> {
    try {
      const records = Array.from(this.records.values());
      fs.writeFileSync(DATA_FILE, JSON.stringify(records, null, 2), 'utf-8');
      console.log(`[NovelService] 已保存 ${records.length} 部小说到文件`);
    } catch (error) {
      console.error('[NovelService] 保存数据失败:', error);
    }
  }

  /**
   * 解析 .md 文件内容为章节
   * 按 # 或 ## 标题分割
   */
  private parseMarkdown(content: string): NovelChapter[] {
    const chapters: NovelChapter[] = [];
    const lines = content.split(/\r?\n/);

    let currentChapter: { title: string; lines: string[] } | null = null;
    let order = 0;

    for (const line of lines) {
      // 匹配 # 或 ## 标题行
      const headingMatch = line.match(/^(#{1,2})\s+(.+)/);
      if (headingMatch) {
        if (currentChapter) {
          chapters.push({
            id: randomUUID(),
            title: currentChapter.title,
            content: currentChapter.lines.join('\n').trim(),
            order: order++,
          });
        }
        currentChapter = {
          title: headingMatch[2].trim(),
          lines: [],
        };
      } else {
        if (currentChapter) {
          currentChapter.lines.push(line);
        } else {
          // 标题前的内容作为"序章"
          if (line.trim()) {
            if (!currentChapter) {
              currentChapter = {
                title: '序章',
                lines: [],
              };
            }
            currentChapter.lines.push(line);
          }
        }
      }
    }

    // 最后一章
    if (currentChapter) {
      chapters.push({
        id: randomUUID(),
        title: currentChapter.title,
        content: currentChapter.lines.join('\n').trim(),
        order: order++,
      });
    }

    // 如果没有找到标题，把整个内容作为一个章节
    if (chapters.length === 0) {
      chapters.push({
        id: randomUUID(),
        title: '全文',
        content: content.trim(),
        order: 0,
      });
    }

    return chapters;
  }

  /**
   * 解析 .txt 文件内容为章节
   * 优先匹配"第X章"等中文章节格式，否则按行数分割
   */
  private parseTxt(content: string): NovelChapter[] {
    const chapters: NovelChapter[] = [];

    // 尝试匹配中文章节格式：第X章、第X节、Chapter X 等
    const chapterPattern = /^(第[零一二三四五六七八九十百千万\d]+[章节回卷集部篇]\s*.{0,30}|[Cc]hapter\s+\d+.{0,30})/gm;

    const matches: { index: number; title: string }[] = [];
    let match;
    while ((match = chapterPattern.exec(content)) !== null) {
      matches.push({
        index: match.index,
        title: match[1].trim(),
      });
    }

    if (matches.length > 0) {
      // 按章节标题分割
      for (let i = 0; i < matches.length; i++) {
        const startIdx = matches[i].index;
        const endIdx = i + 1 < matches.length ? matches[i + 1].index : content.length;
        const chapterContent = content.substring(startIdx, endIdx).trim();
        // 移除章节标题行
        const contentLines = chapterContent.split(/\r?\n/);
        const bodyContent = contentLines.slice(1).join('\n').trim();

        chapters.push({
          id: randomUUID(),
          title: matches[i].title,
          content: bodyContent,
          order: i,
        });
      }
    } else {
      // 没有匹配到章节格式，按大约3000字一段分割
      const LINES_PER_CHAPTER = 80;
      const lines = content.split(/\r?\n/);
      let order = 0;

      for (let i = 0; i < lines.length; i += LINES_PER_CHAPTER) {
        const chunk = lines.slice(i, i + LINES_PER_CHAPTER);
        const chunkContent = chunk.join('\n').trim();

        if (chunkContent) {
          chapters.push({
            id: randomUUID(),
            title: `第 ${order + 1} 部分`,
            content: chunkContent,
            order: order++,
          });
        }
      }
    }

    // 如果没有内容
    if (chapters.length === 0) {
      chapters.push({
        id: randomUUID(),
        title: '全文',
        content: content.trim(),
        order: 0,
      });
    }

    return chapters;
  }

  /**
   * 从文件内容解析章节
   */
  parseFileContent(content: string, fileType: 'md' | 'txt'): NovelChapter[] {
    if (fileType === 'md') {
      return this.parseMarkdown(content);
    }
    return this.parseTxt(content);
  }

  /**
   * 创建小说（从上传的文件内容）
   */
  async create(data: {
    title: string;
    author?: string;
    description?: string;
    coverUrl?: string;
    seriesName?: string;
    fileName: string;
    fileType: 'md' | 'txt';
    fileContent: string;
  }): Promise<NovelRecord> {
    const chapters = this.parseFileContent(data.fileContent, data.fileType);
    const totalWords = chapters.reduce((sum, ch) => sum + ch.content.length, 0);
    const now = new Date().toISOString();

    const record: NovelRecord = {
      id: randomUUID(),
      title: data.title,
      author: data.author || '佚名',
      description: data.description || '',
      coverUrl: data.coverUrl || '',
      fileName: data.fileName,
      fileType: data.fileType,
      seriesName: data.seriesName || '',
      chapters,
      totalWords,
      lastReadChapterId: chapters[0]?.id || '',
      createdAt: now,
      updatedAt: now,
    };

    this.records.set(record.id, record);
    await this.saveToFile();
    return record;
  }

  async findAll(): Promise<NovelRecord[]> {
    const records = Array.from(this.records.values());
    return records.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
  }

  async findOne(id: string): Promise<NovelRecord | null> {
    return this.records.get(id) || null;
  }

  async update(
    id: string,
    data: Partial<{
      title: string;
      author: string;
      description: string;
      coverUrl: string;
      seriesName: string;
      lastReadChapterId: string;
    }>,
  ): Promise<NovelRecord | null> {
    const record = this.records.get(id);
    if (!record) {
      return null;
    }

    const updated: NovelRecord = {
      ...record,
      ...data,
      updatedAt: new Date().toISOString(),
    };

    this.records.set(id, updated);
    await this.saveToFile();
    return updated;
  }

  async remove(id: string): Promise<boolean> {
    const result = this.records.delete(id);
    if (result) {
      await this.saveToFile();
    }
    return result;
  }

  async getChapter(novelId: string, chapterId: string): Promise<NovelChapter | null> {
    const record = this.records.get(novelId);
    if (!record) {
      return null;
    }
    return record.chapters.find((ch) => ch.id === chapterId) || null;
  }
}
