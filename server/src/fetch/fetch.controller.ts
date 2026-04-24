import { Controller, Post, Body, HttpCode, HttpStatus, BadRequestException } from '@nestjs/common';
import { FetchService } from './fetch.service';

@Controller('fetch')
export class FetchController {
  constructor(private readonly fetchService: FetchService) {}

  @Post()
  @HttpCode(HttpStatus.OK)
  async fetchUrl(@Body() body: { url: string }) {
    console.log('抓取 URL 请求:', body);

    if (!body.url) {
      throw new BadRequestException('请提供要抓取的 URL');
    }

    if (!body.url.startsWith('http://') && !body.url.startsWith('https://')) {
      throw new BadRequestException('请提供完整的 URL（以 http:// 或 https:// 开头）');
    }

    try {
      const result = await this.fetchService.fetchUrl(body.url);
      console.log('抓取成功:', {
        title: result.title,
        contentLength: result.content.length,
        imagesCount: result.images.length,
      });

      return {
        code: 200,
        msg: 'success',
        data: result,
      };
    } catch (error) {
      console.error('抓取失败:', error);
      throw new BadRequestException('抓取失败: ' + (error as Error).message);
    }
  }
}
