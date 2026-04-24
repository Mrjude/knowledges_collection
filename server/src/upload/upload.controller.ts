import {
  Controller,
  Post,
  HttpCode,
  HttpStatus,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { StorageService } from './storage.service';

@Controller('upload')
export class UploadController {
  constructor(private readonly storageService: StorageService) {}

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

    // 验证文件类型
    const allowedTypes = [
      'image/jpeg',
      'image/png',
      'image/gif',
      'image/webp',
      'video/mp4',
      'video/quicktime',
      'video/webm',
    ];
    if (!allowedTypes.includes(file.mimetype)) {
      throw new BadRequestException('不支持的文件类型');
    }

    try {
      // 生成唯一文件名
      const ext = file.originalname.split('.').pop() || '';
      const fileName = `media/${Date.now()}_${Math.random().toString(36).substring(7)}.${ext}`;

      // 获取文件内容
      let fileContent: Buffer;
      if (file.path) {
        // 小程序端：文件保存在本地路径
        const fs = await import('fs');
        fileContent = fs.readFileSync(file.path);
      } else if (file.buffer) {
        // H5 端：文件在内存中
        fileContent = file.buffer;
      } else {
        throw new BadRequestException('无法获取文件内容');
      }

      // 上传到对象存储
      const key = await this.storageService.uploadFile(
        fileContent,
        fileName,
        file.mimetype,
      );

      // 生成可访问的 URL
      const url = await this.storageService.generatePresignedUrl(key);

      console.log('上传成功, URL:', url.substring(0, 50) + '...');

      return {
        code: 200,
        msg: 'success',
        data: { key, url },
      };
    } catch (error) {
      console.error('上传失败:', error);
      throw new BadRequestException('上传失败: ' + (error as Error).message);
    }
  }
}
