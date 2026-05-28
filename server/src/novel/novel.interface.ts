export interface NovelChapter {
  id: string;
  title: string;
  content: string;
  order: number;
}

export interface NovelRecord {
  id: string;
  title: string;
  author: string;
  description: string;
  coverUrl: string;
  fileName: string;
  fileType: 'md' | 'txt';
  seriesName: string;
  chapters: NovelChapter[];
  totalWords: number;
  lastReadChapterId: string;
  createdAt: string;
  updatedAt: string;
}
