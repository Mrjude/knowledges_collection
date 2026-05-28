import { Module } from '@nestjs/common';
import { AppController } from '@/app.controller';
import { AppService } from '@/app.service';
import { KnowledgeModule } from '@/knowledge/knowledge.module';
import { UploadModule } from '@/upload/upload.module';
import { FetchModule } from '@/fetch/fetch.module';
import { NovelModule } from '@/novel/novel.module';

@Module({
  imports: [KnowledgeModule, UploadModule, FetchModule, NovelModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
