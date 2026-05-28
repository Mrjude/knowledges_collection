import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Param,
  Body,
  HttpCode,
  HttpStatus,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { NovelService } from './novel.service';

@Controller('novel')
export class NovelController {
  constructor(private readonly novelService: NovelService) {}

  @Get()
  async findAll() {
    const novels = await this.novelService.findAll();
    // 列表不需要返回章节内容，只返回摘要信息
    const list = novels.map((n) => ({
      id: n.id,
      title: n.title,
      author: n.author,
      description: n.description,
      coverUrl: n.coverUrl,
      fileType: n.fileType,
      seriesName: n.seriesName,
      chapterCount: n.chapters.length,
      totalWords: n.totalWords,
      lastReadChapterId: n.lastReadChapterId,
      lastReadChapterTitle:
        n.chapters.find((ch) => ch.id === n.lastReadChapterId)?.title || '',
      createdAt: n.createdAt,
      updatedAt: n.updatedAt,
    }));
    return {
      code: 200,
      msg: 'success',
      data: { novels: list },
    };
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    const novel = await this.novelService.findOne(id);
    if (!novel) {
      return { code: 404, msg: '小说不存在', data: null };
    }
    return {
      code: 200,
      msg: 'success',
      data: { novel },
    };
  }

  @Post()
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(FileInterceptor('file', {
    limits: { fileSize: 50 * 1024 * 1024 }, // 50MB
  }))
  async create(
    @UploadedFile() file: Express.Multer.File,
    @Body()
    body: {
      title?: string;
      author?: string;
      description?: string;
      coverUrl?: string;
      seriesName?: string;
    },
  ) {
    if (!file) {
      throw new BadRequestException('请选择要导入的文件');
    }

    const originalName = file.originalname || 'unknown.txt';
    const ext = originalName.split('.').pop()?.toLowerCase();

    if (ext !== 'md' && ext !== 'txt') {
      throw new BadRequestException('仅支持 .md 或 .txt 文件');
    }

    // 读取文件内容
    let fileContent: string;
    if (file.path) {
      const buffer = require('fs').readFileSync(file.path);
      fileContent = buffer.toString('utf-8');
    } else if (file.buffer) {
      fileContent = file.buffer.toString('utf-8');
    } else {
      throw new BadRequestException('无法读取文件内容');
    }

    const novel = await this.novelService.create({
      title: body.title || originalName.replace(/\.(md|txt)$/i, ''),
      author: body.author,
      description: body.description,
      coverUrl: body.coverUrl,
      fileName: originalName,
      fileType: ext as 'md' | 'txt',
      fileContent,
    });

    return {
      code: 200,
      msg: '导入成功',
      data: { novel },
    };
  }

  @Put(':id')
  async update(
    @Param('id') id: string,
    @Body()
    body: {
      title?: string;
      author?: string;
      description?: string;
      coverUrl?: string;
      seriesName?: string;
      lastReadChapterId?: string;
    },
  ) {
    const novel = await this.novelService.update(id, body);
    if (!novel) {
      return { code: 404, msg: '小说不存在', data: null };
    }
    return {
      code: 200,
      msg: '更新成功',
      data: { novel },
    };
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  async remove(@Param('id') id: string) {
    const deleted = await this.novelService.remove(id);
    return {
      code: deleted ? 200 : 404,
      msg: deleted ? '删除成功' : '小说不存在',
      data: { deleted },
    };
  }
}
