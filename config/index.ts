import fs from 'node:fs';
import path from 'node:path';

import tailwindcss from '@tailwindcss/postcss';
import { UnifiedViteWeappTailwindcssPlugin } from 'weapp-tailwindcss/vite';
import { defineConfig, type UserConfigExport } from '@tarojs/cli';
import type { PluginItem } from '@tarojs/taro/types/compile/config/project';
import dotenv from 'dotenv';
import devConfig from './dev';
import prodConfig from './prod';
import pkg from '../package.json';

dotenv.config({ path: path.resolve(__dirname, '../.env.local') });

// 本地开发服务器地址（小程序真机预览时请修改为本机局域网IP）
const LOCAL_SERVER_URL = process.env.SERVER_URL || 'http://localhost:3000';

const generateTTProjectConfig = (outputRoot: string) => {
  const config = {
    miniprogramRoot: './',
    projectname: 'knowledges-collection',
    appid: process.env.TARO_APP_TT_APPID || '',
    setting: {
      urlCheck: false,
      es6: false,
      postcss: false,
      minified: false,
    },
  };
  const outputDir = path.resolve(__dirname, '..', outputRoot);
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }
  fs.writeFileSync(
    path.resolve(outputDir, 'project.config.json'),
    JSON.stringify(config, null, 2),
  );
};

// https://taro-docs.jd.com/docs/next/config#defineconfig-辅助函数
export default defineConfig<'vite'>(async (merge, _env) => {
  const outputRootMap: Record<string, string> = {
    weapp: 'dist',
    tt: 'dist-tt',
    h5: 'dist-web',
  };
  const defaultOutputRoot = outputRootMap[process.env.TARO_ENV || ''] || 'dist';
  const outputRoot = process.env.OUTPUT_ROOT?.trim() || defaultOutputRoot;
  const isH5 = process.env.TARO_ENV === 'h5';

  const buildMiniCIPluginConfig = () => {
    const hasWeappConfig = !!process.env.TARO_APP_WEAPP_APPID;
    const hasTTConfig = !!process.env.TARO_APP_TT_EMAIL;
    if (!hasWeappConfig && !hasTTConfig) {
      return [];
    }
    const miniCIConfig: Record<string, any> = {
      version: pkg.version,
      desc: pkg.description,
    };
    if (hasWeappConfig) {
      miniCIConfig.weapp = {
        appid: process.env.TARO_APP_WEAPP_APPID,
        privateKeyPath: 'key/private.appid.key',
      };
    }
    if (hasTTConfig) {
      miniCIConfig.tt = {
        email: process.env.TARO_APP_TT_EMAIL,
        password: process.env.TARO_APP_TT_PASSWORD,
        setting: {
          skipDomainCheck: true,
        },
      };
    }
    return [['@tarojs/plugin-mini-ci', miniCIConfig]] as PluginItem[];
  };

  const baseConfig: UserConfigExport<'vite'> = {
    projectName: 'knowledges-collection',
    date: '2026-1-13',
    alias: {
      '@': path.resolve(__dirname, '..', 'src'),
    },
    designWidth: 750,
    deviceRatio: {
      640: 2.34 / 2,
      750: 1,
      375: 2,
      828: 1.81 / 2,
    },
    sourceRoot: 'src',
    outputRoot,
    plugins: ['@tarojs/plugin-generator', ...buildMiniCIPluginConfig()],
    defineConstants: {
      PROJECT_DOMAIN: JSON.stringify(
        process.env.PROJECT_DOMAIN ||
          LOCAL_SERVER_URL,
      ),
      TARO_ENV: JSON.stringify(process.env.TARO_ENV),
    },
    copy: {
      patterns: [],
      options: {},
    },
    ...(process.env.TARO_ENV === 'tt' && {
      tt: {
        appid: process.env.TARO_APP_TT_APPID,
        projectName: 'knowledges-collection',
      },
    }),
    jsMinimizer: 'esbuild',
    framework: 'react',
    compiler: {
      type: 'vite',
      vitePlugins: [
        {
          name: 'postcss-config-loader-plugin',
          config(config) {
            // 通过 postcss 配置注册 tailwindcss 插件
            if (typeof config.css?.postcss === 'object') {
              config.css?.postcss.plugins?.unshift(tailwindcss());
            }
          },
        },
        {
          name: 'hmr-config-plugin',
          config() {
            return {
              server: {
                hmr: {
                  overlay: true,
                },
              },
            };
          },
        },
        ...(isH5
          ? []
          : [
              UnifiedViteWeappTailwindcssPlugin({
                rem2rpx: true,
                cssEntries: [path.resolve(__dirname, '../src/app.css')],
              }),
            ]),
        {
          name: 'strip-incompatible-wxss',
          closeBundle() {
            const wxssFile = path.resolve(__dirname, '..', outputRoot, 'app-origin.wxss');
            if (!fs.existsSync(wxssFile)) return;
            let content = fs.readFileSync(wxssFile, 'utf-8');

            // 不兼容的选择器关键词（整条规则移除）
            const removeSelectorKeywords = [
              ':has(',
              '[data-',
              '[disabled',
              '[class*=',
              '[class~=',
              '[class|=',
              '[class^=',
              '[class$=',
              '::-moz-',
              '::-ms-backdrop',
              '::-moz-selection',
              '::selection',
            ];

            // 不兼容的@规则
            const removeAtKeywords = [
              '@supports',
              '@media (color-gamut',
            ];

            // 不兼容的属性（只移除属性行，保留规则）
            const removePropertyNames = [
              'aspect-ratio',
              'isolation',
              'caption-side',
              'object-fit',
              '-o-object-fit',
              'clip-path',
              '-webkit-clip-path',
              'text-wrap',
              'touch-action',
              '-ms-touch-action',
              'resize',
              'user-select',
              '-webkit-user-select',
              '-moz-user-select',
              '-ms-user-select',
              'cursor',
            ];

            // 不兼容的值模式（移除包含这些值的属性行）
            const removeValuePatterns = [
              /color\(display-p3/i,
              /display\s*:\s*(-webkit-)?grid/i,
              // transform 使用 var() 多值语法（如 translate: var(--tw-translate-x) var(--tw-translate-y)）小程序不支持
              /^(?:-webkit-|-ms-)?transform\s*:\s*var\(/i,
              // rotate / translate / scale 的 var() 赋值语法，小程序不支持
              /^(?:rotate|translate|scale)\s*:\s*var\(/i,
            ];

            // === 步骤1：按顶层花括号拆分 CSS 为 规则 ===
            // 使用简单的字符逐个扫描，正确处理括号嵌套
            function extractTopLevelRules(css: string): string[] {
              const rules: string[] = [];
              let i = 0;
              const len = css.length;

              while (i < len) {
                // 跳过空白
                while (i < len && /\s/.test(css[i])) i++;
                if (i >= len) break;

                // 检查是否是注释
                if (css[i] === '/' && i + 1 < len && css[i + 1] === '*') {
                  const end = css.indexOf('*/', i + 2);
                  if (end === -1) break;
                  rules.push(css.substring(i, end + 2));
                  i = end + 2;
                  continue;
                }

                // 收集选择器（到第一个 { 为止）
                const selStart = i;
                let depth = 0;
                // 找到第一个 {
                while (i < len && css[i] !== '{') i++;
                if (i >= len) {
                  // 没有花括号的尾部内容
                  if (i > selStart) rules.push(css.substring(selStart));
                  break;
                }
                const selector = css.substring(selStart, i);
                i++; // 跳过 {

                // 收集规则体，注意括号嵌套
                const bodyStart = i;
                depth = 1;
                while (i < len && depth > 0) {
                  if (css[i] === '{') depth++;
                  else if (css[i] === '}') depth--;
                  // 跳过字符串
                  if (css[i] === '"' || css[i] === "'") {
                    const quote = css[i];
                    i++;
                    while (i < len && css[i] !== quote) {
                      if (css[i] === '\\') i++;
                      i++;
                    }
                  }
                  i++;
                }
                // i 现在指向匹配的 } 之后
                const body = css.substring(bodyStart, i - 1); // 不含末尾的 }
                rules.push(selector + '{' + body + '}');
              }
              return rules;
            }

            // 从规则体中移除不兼容的属性
            function stripBody(body: string): string {
              // 拆分为属性
              const props: string[] = [];
              let current = '';
              let inString = false;
              let stringChar = '';

              for (let j = 0; j < body.length; j++) {
                const ch = body[j];
                if (inString) {
                  current += ch;
                  if (ch === stringChar) inString = false;
                  continue;
                }
                if (ch === '"' || ch === "'") {
                  inString = true;
                  stringChar = ch;
                  current += ch;
                  continue;
                }
                if (ch === ';') {
                  props.push(current);
                  current = '';
                  continue;
                }
                current += ch;
              }
              if (current.trim()) props.push(current);

              const filtered = props.filter(prop => {
                const trimmed = prop.trim();
                if (!trimmed) return true;
                // 检查不兼容属性名
                for (const name of removePropertyNames) {
                  if (trimmed.startsWith(name + ':') || trimmed.startsWith('-' + name + ':')) {
                    return false;
                  }
                }
                // 检查不兼容值
                for (const pat of removeValuePatterns) {
                  if (pat.test(trimmed)) return false;
                }
                return true;
              });

              // 移除同一属性名中值为空白的声明（如 "-webkit-transform:          ;"）
              // 当同一属性出现多次时，只保留有实际值的
              const propNameMap = new Map<string, string[]>();
              for (const prop of filtered) {
                const trimmed = prop.trim();
                const colonIdx = trimmed.indexOf(':');
                if (colonIdx < 0) {
                  if (!propNameMap.has('')) propNameMap.set('', []);
                  propNameMap.get('')!.push(prop);
                  continue;
                }
                const propName = trimmed.substring(0, colonIdx).trim();
                const propValue = trimmed.substring(colonIdx + 1).trim();
                if (!propNameMap.has(propName)) propNameMap.set(propName, []);
                propNameMap.get(propName)!.push(propValue);
              }
              const deduped: string[] = [];
              for (const [name, values] of propNameMap) {
                if (!name) {
                  deduped.push(...values);
                  continue;
                }
                // 只保留有实际值的声明（跳过纯空白的值）
                const nonEmpty = values.filter(v => v && v !== ';');
                if (nonEmpty.length === 0) {
                  // 所有值都为空，整条属性移除
                  continue;
                }
                // 重新生成属性行
                for (const v of nonEmpty) {
                  deduped.push(name + ':' + v);
                }
              }

              let result = deduped.join(';');
              // 替换 display:grid 为 display:flex
              result = result.replace(/display\s*:\s*grid/g, 'display:flex');
              return result;
            }

            // === 处理每条规则 ===
            const rules = extractTopLevelRules(content);
            const processed: string[] = [];

            for (const rule of rules) {
              // 跳过注释
              if (rule.startsWith('/*')) {
                processed.push(rule);
                continue;
              }

              // 检查@规则
              if (rule.startsWith('@')) {
                let shouldRemove = false;
                for (const kw of removeAtKeywords) {
                  if (rule.includes(kw)) {
                    shouldRemove = true;
                    break;
                  }
                }
                if (shouldRemove) continue;
              }

              // 检查不兼容选择器
              const braceIdx = rule.indexOf('{');
              const selector = braceIdx > 0 ? rule.substring(0, braceIdx) : '';
              let shouldRemoveRule = false;
              for (const kw of removeSelectorKeywords) {
                if (selector.includes(kw)) {
                  shouldRemoveRule = true;
                  break;
                }
              }
              if (shouldRemoveRule) continue;

              // 处理规则体
              if (braceIdx > 0) {
                const body = rule.substring(braceIdx + 1, rule.length - 1);
                const newBody = stripBody(body);
                if (!newBody.trim()) continue; // 空规则移除
                processed.push(selector + '{' + newBody + '}');
              } else {
                processed.push(rule);
              }
            }

            const result = processed.join('');
            fs.writeFileSync(wxssFile, result);
          },
        },
        ...(process.env.TARO_ENV === 'tt'
          ? [
              {
                name: 'generate-tt-project-config',
                closeBundle() {
                  generateTTProjectConfig(outputRoot);
                },
              },
            ]
          : []),
      ],
    },
    mini: {
      postcss: {
        pxtransform: {
          enable: true,
          config: {},
        },
        cssModules: {
          enable: false, // 默认为 false，如需使用 css modules 功能，则设为 true
          config: {
            namingPattern: 'module', // 转换模式，取值为 global/module
            generateScopedName: '[name]__[local]___[hash:base64:5]',
          },
        },
      },
    },
    h5: {
      publicPath: './',
      staticDirectory: 'static',
      router: {
        mode: 'hash',
      },
      devServer: {
        port: 5000,
        host: '0.0.0.0',
        open: false,
        proxy: {
          '/api': {
            target: 'http://localhost:3000',
            changeOrigin: true,
          },
        },
      },
      miniCssExtractPluginOption: {
        ignoreOrder: true,
        filename: 'css/[name].[hash].css',
        chunkFilename: 'css/[name].[chunkhash].css',
      },
      postcss: {
        autoprefixer: {
          enable: true,
          config: {},
        },
        pxtransform: {
          enable: true,
          config: {
            platform: 'h5',
          },
        },
        cssModules: {
          enable: false, // 默认为 false，如需使用 css modules 功能，则设为 true
          config: {
            namingPattern: 'module', // 转换模式，取值为 global/module
            generateScopedName: '[name]__[local]___[hash:base64:5]',
          },
        },
      },
    },
    rn: {
      appName: 'knowledges-collection',
      postcss: {
        cssModules: {
          enable: false, // 默认为 false，如需使用 css modules 功能，则设为 true
        },
      },
    },
  };

  process.env.BROWSERSLIST_ENV = process.env.NODE_ENV;

  if (process.env.NODE_ENV === 'development') {
    // 本地开发构建配置（不混淆压缩）
    return merge({}, baseConfig, devConfig);
  }
  // 生产构建配置（默认开启压缩混淆等）
  return merge({}, baseConfig, prodConfig);
});
