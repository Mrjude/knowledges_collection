import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  Body,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { KnowledgeService } from './knowledge.service';

@Controller('knowledge')
export class KnowledgeController {
  constructor(private readonly knowledgeService: KnowledgeService) {}

  @Post()
  @HttpCode(HttpStatus.OK)
  async create(
    @Body()
    body: {
      title: string;
      contentType: string;
      content: string;
      mediaUrls?: string[];
      summary?: string;
      tags?: string[];
      relatedPapers?: string[];
      source?: string;
      sourceUrl?: string;
    },
  ) {
    console.log('创建知识记录:', body);
    const record = this.knowledgeService.create(body);
    return {
      code: 200,
      msg: 'success',
      data: { record },
    };
  }

  @Get()
  async findAll() {
    console.log('获取知识列表');
    const records = await this.knowledgeService.findAll();
    return {
      code: 200,
      msg: 'success',
      data: { records },
    };
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    console.log('获取知识详情:', id);
    const record = await this.knowledgeService.findOne(id);
    if (!record) {
      return {
        code: 404,
        msg: '记录不存在',
        data: null,
      };
    }
    return {
      code: 200,
      msg: 'success',
      data: { record },
    };
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  async remove(@Param('id') id: string) {
    console.log('删除知识记录:', id);
    const deleted = await this.knowledgeService.remove(id);
    return {
      code: deleted ? 200 : 404,
      msg: deleted ? 'success' : '记录不存在',
      data: { deleted },
    };
  }
}
