import {
  Controller,
  Post,
  Get,
  Param,
  HttpCode,
  HttpStatus,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
  Res,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Response } from 'express';
import * as fs from 'fs';
import * as path from 'path';

@Controller('upload')
export class UploadController {
  private readonly dataDir = path.join(process.cwd(), 'data');
  private readonly mediaDir = path.join(this.dataDir, 'media');

  constructor() {
    // 确保目录存在
    if (!fs.existsSync(this.dataDir)) {
      fs.mkdirSync(this.dataDir, { recursive: true });
    }
    if (!fs.existsSync(this.mediaDir)) {
      fs.mkdirSync(this.mediaDir, { recursive: true });
    }
  }

  @Post('media')
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(
    FileInterceptor('file', {
      limits: {
        fileSize: 100 * 1024 * 1024, // 100MB
      },
    }),
  )
  async uploadMedia(@UploadedFile() file: Express.Multer.File) {
    console.log('上传媒体文件:', {
      originalname: file.originalname,
      mimetype: file.mimetype,
      size: file.size,
    });

    if (!file) {
      throw new BadRequestException('请选择要上传的文件');
    }

    // 支持的文件类型
    const allowedTypes = [
      'image/jpeg',
      'image/png',
      'image/gif',
      'image/webp',
      'video/mp4',
      'video/quicktime',
      'video/webm',
      'audio/mpeg',
      'audio/wav',
      'audio/mp3',
      'audio/x-wav',
      'audio/wave',
    ];
    if (!allowedTypes.includes(file.mimetype)) {
      throw new BadRequestException('不支持的文件类型: ' + file.mimetype);
    }

    try {
      // 生成唯一文件名
      const ext = file.originalname.split('.').pop() || 'bin';
      const fileName = `${Date.now()}_${Math.random().toString(36).substring(7)}.${ext}`;
      const filePath = path.join(this.mediaDir, fileName);

      // 获取文件内容并保存到本地
      if (file.path) {
        // 小程序端：文件已保存在临时路径，直接复制
        fs.copyFileSync(file.path, filePath);
      } else if (file.buffer) {
        // H5 端：文件在内存中
        fs.writeFileSync(filePath, file.buffer);
      } else {
        throw new BadRequestException('无法获取文件内容');
      }

      console.log('文件已保存到:', filePath);

      // 返回本地文件路径（前端通过 /api/upload/file/:filename 访问）
      return {
        code: 200,
        msg: 'success',
        data: {
          key: fileName,
          url: `/api/upload/file/${fileName}`,
          filename: fileName,
        },
      };
    } catch (error) {
      console.error('上传失败:', error);
      throw new BadRequestException('上传失败: ' + (error as Error).message);
    }
  }

  // 提供静态文件访问
  @Get('file/:filename')
  async getFile(@Param('filename') filename: string, @Res() res: Response) {
    const filePath = path.join(this.mediaDir, filename);

    if (!fs.existsSync(filePath)) {
      throw new BadRequestException('文件不存在');
    }

    // 根据扩展名设置 Content-Type
    const ext = filename.split('.').pop()?.toLowerCase() || '';
    const mimeTypes: Record<string, string> = {
      jpg: 'image/jpeg',
      jpeg: 'image/jpeg',
      png: 'image/png',
      gif: 'image/gif',
      webp: 'image/webp',
      mp4: 'video/mp4',
      mov: 'video/quicktime',
      webm: 'video/webm',
      mp3: 'audio/mpeg',
      wav: 'audio/wav',
    };

    const contentType = mimeTypes[ext] || 'application/octet-stream';
    res.setHeader('Content-Type', contentType);
    res.setHeader('Access-Control-Allow-Origin', '*');

    // 流式传输文件
    const fileStream = fs.createReadStream(filePath);
    fileStream.pipe(res);
  }
}
