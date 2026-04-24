import { Injectable } from '@nestjs/common';
import { S3Storage } from 'coze-coding-dev-sdk';

@Injectable()
export class StorageService {
  private storage: S3Storage;

  constructor() {
    this.storage = new S3Storage({
      endpointUrl: process.env.COZE_BUCKET_ENDPOINT_URL,
      accessKey: '',
      secretKey: '',
      bucketName: process.env.COZE_BUCKET_NAME,
      region: 'cn-beijing',
    });
  }

  async uploadFile(
    fileContent: Buffer,
    fileName: string,
    contentType: string,
  ): Promise<string> {
    try {
      const key = await this.storage.uploadFile({
        fileContent,
        fileName,
        contentType,
      });
      console.log('文件上传成功, key:', key);
      return key;
    } catch (error) {
      console.error('文件上传失败:', error);
      throw error;
    }
  }

  async generatePresignedUrl(key: string, expireTime: number = 86400): Promise<string> {
    try {
      const url = await this.storage.generatePresignedUrl({
        key,
        expireTime,
      });
      console.log('生成签名 URL 成功:', url.substring(0, 50) + '...');
      return url;
    } catch (error) {
      console.error('生成签名 URL 失败:', error);
      throw error;
    }
  }
}
