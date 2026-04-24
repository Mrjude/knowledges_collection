import { Module } from '@nestjs/common';
import { AppController } from '@/app.controller';
import { AppService } from '@/app.service';
import { KnowledgeModule } from '@/knowledge/knowledge.module';
import { UploadModule } from '@/upload/upload.module';
import { FetchModule } from '@/fetch/fetch.module';

@Module({
  imports: [KnowledgeModule, UploadModule, FetchModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
