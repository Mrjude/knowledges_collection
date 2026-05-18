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
import { S3Storage } from 'coze-coding-dev-sdk';

@Controller('upload')
export class UploadController {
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
        const fs = await import('fs');
        fileContent = fs.readFileSync(file.path);
      } else if (file.buffer) {
        // H5端：直接使用buffer
        fileContent = file.buffer;
      } else {
        throw new BadRequestException('无法获取文件内容');
      }

      // 上传到对象存储
      const ext = file.originalname.split('.').pop() || 'bin';
      const fileName = `knowledge/${Date.now()}_${Math.random().toString(36).substring(7)}.${ext}`;

      const fileKey = await this.storage.uploadFile({
        fileContent,
        fileName,
        contentType: file.mimetype,
      });

      // 生成签名URL（有效期30天）
      const url = await this.storage.generatePresignedUrl({
        key: fileKey,
        expireTime: 30 * 24 * 60 * 60, // 30天
      });

      console.log('上传成功:', { fileKey, url });

      return {
        code: 200,
        msg: '上传成功',
        data: {
          url,
          fileKey,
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

  // 删除对象存储中的文件
  async deleteMedia(fileKey: string): Promise<boolean> {
    try {
      await this.storage.deleteFile({ fileKey });
      console.log('删除文件成功:', fileKey);
      return true;
    } catch (error) {
      console.error('删除文件失败:', error);
      return false;
    }
  }

  // 生成签名URL
  async getSignedUrl(fileKey: string): Promise<string> {
    return await this.storage.generatePresignedUrl({
      key: fileKey,
      expireTime: 30 * 24 * 60 * 60, // 30天
    });
  }
}
