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
import * as fs from 'fs';
import * as path from 'path';

const MEDIA_DIR = path.join(process.cwd(), 'data', 'media');

@Controller('upload')
export class UploadController {
  constructor() {
    // 确保媒体文件目录存在
    if (!fs.existsSync(MEDIA_DIR)) {
      fs.mkdirSync(MEDIA_DIR, { recursive: true });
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
      // 获取文件内容
      let fileContent: Buffer;
      if (file.path) {
        // 小程序端：从临时路径读取
        fileContent = fs.readFileSync(file.path);
      } else if (file.buffer) {
        // H5端：直接使用buffer
        fileContent = file.buffer;
      } else {
        throw new BadRequestException('无法获取文件内容');
      }

      // 生成本地文件路径
      const ext = file.originalname.split('.').pop() || 'bin';
      const fileName = `knowledge/${Date.now()}_${Math.random().toString(36).substring(7)}.${ext}`;
      const fullPath = path.join(MEDIA_DIR, fileName);

      // 确保子目录存在
      const dir = path.dirname(fullPath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }

      // 保存文件到本地
      fs.writeFileSync(fullPath, fileContent);

      // 生成本地访问URL
      const url = `/api/media/${fileName}`;

      console.log('上传成功:', { fileName, url });

      return {
        code: 200,
        msg: '上传成功',
        data: {
          url,
          fileKey: fileName,
          fileName: file.originalname,
          size: file.size,
          mimetype: file.mimetype,
        },
      };
    } catch (error) {
      console.error('上传失败:', error);
      throw new BadRequestException('上传失败: ' + error.message);
    }
  }

  // 删除本地媒体文件
  async deleteMedia(fileKey: string): Promise<boolean> {
    try {
      const filePath = path.join(MEDIA_DIR, fileKey);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
        console.log('删除文件成功:', fileKey);
      }
      return true;
    } catch (error) {
      console.error('删除文件失败:', error);
      return false;
    }
  }
}
