import { Injectable } from '@nestjs/common';
import axios from 'axios';
import * as cheerio from 'cheerio';

@Injectable()
export class FetchService {
  async fetchUrl(url: string): Promise<{
    title: string;
    content: string;
    summary: string;
    images: string[];
    links: string[];
    source: string;
  }> {
    console.log('抓取 URL:', url);

    try {
      const response = await axios.get(url, {
        timeout: 30000,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
          'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8',
        },
      });

      const html = response.data;
      const $ = cheerio.load(html);

      // 移除脚本和样式标签
      $('script, style, nav, footer, header, aside').remove();

      // 提取标题
      const title = $('title').text().trim() ||
        $('h1').first().text().trim() ||
        $('meta[property="og:title"]').attr('content') ||
        '无标题';

      // 提取主要内容
      const mainContent = $('article, main, .content, #content, .post, .article')
        .first()
        .text()
        .trim();

      const bodyText = mainContent || $('body').text().trim();

      // 清理文本（移除多余空白）
      const content = bodyText
        .replace(/\s+/g, ' ')
        .replace(/\n\s*\n/g, '\n\n')
        .trim();

      // 提取图片（相对路径转绝对路径）
      const images: string[] = [];
      $('img').each((_, img) => {
        let src = $(img).attr('src') || $(img).attr('data-src');
        if (src) {
          try {
            if (src.startsWith('//')) {
              src = 'https:' + src;
            } else if (src.startsWith('/')) {
              const urlObj = new URL(url);
              src = urlObj.origin + src;
            } else if (!src.startsWith('http')) {
              const urlObj = new URL(url);
              src = urlObj.origin + '/' + src;
            }
            if (src.startsWith('http')) {
              images.push(src);
            }
          } catch {
            // ignore invalid URLs
          }
        }
      });

      // 提取链接
      const links: string[] = [];
      $('a').each((_, a) => {
        let href = $(a).attr('href');
        if (href) {
          try {
            if (href.startsWith('//')) {
              href = 'https:' + href;
            } else if (href.startsWith('/')) {
              const urlObj = new URL(url);
              href = urlObj.origin + href;
            } else if (!href.startsWith('http')) {
              const urlObj = new URL(url);
              href = urlObj.origin + '/' + href;
            }
            if (href.startsWith('http')) {
              links.push(href);
            }
          } catch {
            // ignore invalid URLs
          }
        }
      });

      // 提取来源
      let source = '网页';
      try {
        const urlObj = new URL(url);
        source = urlObj.hostname.replace('www.', '');
      } catch {
        // ignore
      }

      // 生成摘要（取前200字符）
      const summary = content.substring(0, 200) + (content.length > 200 ? '...' : '');

      console.log('抓取成功:', {
        title,
        contentLength: content.length,
        imagesCount: images.length,
        linksCount: links.length,
      });

      return {
        title,
        content,
        summary,
        images: images.slice(0, 20), // 限制最多20张图片
        links: links.slice(0, 50), // 限制最多50个链接
        source,
      };
    } catch (error) {
      console.error('抓取失败:', error);
      throw error;
    }
  }
}
