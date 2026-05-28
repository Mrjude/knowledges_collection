import { useState, useEffect } from 'react'
import Taro from '@tarojs/taro'
import { View, Text } from '@tarojs/components'
import {
  ArrowLeft,
  List,
  ChevronLeft,
  ChevronRight,
  Settings,
} from 'lucide-react-taro'
import { Button } from '@/components/ui/button'
import { Network } from '@/network'

interface NovelChapter {
  id: string
  title: string
  content: string
  order: number
}

interface NovelData {
  id: string
  title: string
  author: string
  description: string
  chapters: NovelChapter[]
  totalWords: number
  lastReadChapterId: string
}

const FONT_SIZES = [14, 16, 18, 20, 22]
const THEMES = [
  { name: '默认', bg: '#fafafa', color: '#1a1a1a' },
  { name: '护眼', bg: '#f5f0e1', color: '#3a3a2a' },
  { name: '夜间', bg: '#1a1a2e', color: '#c8c8d0' },
]

export default function NovelReaderPage() {
  const [novel, setNovel] = useState<NovelData | null>(null)
  const [currentChapterIdx, setCurrentChapterIdx] = useState(0)
  const [loading, setLoading] = useState(true)
  const [showChapterList, setShowChapterList] = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const [fontSizeIdx, setFontSizeIdx] = useState(1)
  const [themeIdx, setThemeIdx] = useState(0)

  useEffect(() => {
    const params = Taro.getCurrentInstance().router?.params || {}
    const novelId = params.id
    if (!novelId) {
      Taro.showToast({ title: '参数错误', icon: 'none' })
      setTimeout(() => Taro.navigateBack(), 1500)
      return
    }
    fetchNovel(novelId)
  }, [])

  const fetchNovel = async (id: string) => {
    try {
      const res = await Network.request({
        url: `/api/novel/${id}`,
        method: 'GET',
      })
      if (res.data?.data?.novel) {
        const data: NovelData = res.data.data.novel
        setNovel(data)

        if (data.lastReadChapterId) {
          const idx = data.chapters.findIndex((ch) => ch.id === data.lastReadChapterId)
          if (idx >= 0) setCurrentChapterIdx(idx)
        }
      } else {
        Taro.showToast({ title: '小说不存在', icon: 'none' })
        setTimeout(() => Taro.navigateBack(), 1500)
      }
    } catch (error) {
      console.error('获取小说失败:', error)
      Taro.showToast({ title: '加载失败', icon: 'none' })
    } finally {
      setLoading(false)
    }
  }

  const saveProgress = async (chapterId: string) => {
    if (!novel) return
    try {
      await Network.request({
        url: `/api/novel/${novel.id}`,
        method: 'PUT',
        data: { lastReadChapterId: chapterId },
      })
    } catch (error) {
      console.error('保存阅读进度失败:', error)
    }
  }

  const handleBack = () => {
    if (novel) {
      const chapter = novel.chapters[currentChapterIdx]
      if (chapter) saveProgress(chapter.id)
    }
    Taro.navigateBack()
  }

  const handlePrevChapter = () => {
    if (currentChapterIdx > 0) {
      const newIdx = currentChapterIdx - 1
      setCurrentChapterIdx(newIdx)
      saveProgress(novel!.chapters[newIdx].id)
      Taro.pageScrollTo({ scrollTop: 0, duration: 0 })
    }
  }

  const handleNextChapter = () => {
    if (novel && currentChapterIdx < novel.chapters.length - 1) {
      const newIdx = currentChapterIdx + 1
      setCurrentChapterIdx(newIdx)
      saveProgress(novel!.chapters[newIdx].id)
      Taro.pageScrollTo({ scrollTop: 0, duration: 0 })
    }
  }

  const handleSelectChapter = (idx: number) => {
    setCurrentChapterIdx(idx)
    setShowChapterList(false)
    if (novel) {
      saveProgress(novel.chapters[idx].id)
    }
    Taro.pageScrollTo({ scrollTop: 0, duration: 0 })
  }

  if (loading) {
    return (
      <View className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Text className="text-gray-400">加载中...</Text>
      </View>
    )
  }

  if (!novel) {
    return (
      <View className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Text className="text-gray-400">小说不存在</Text>
      </View>
    )
  }

  const currentChapter = novel.chapters[currentChapterIdx]
  const theme = THEMES[themeIdx]
  const fontSize = FONT_SIZES[fontSizeIdx]

  return (
    <View className="min-h-screen" style={{ backgroundColor: theme.bg }}>
      {/* 顶部导航栏 */}
      <View
        className="px-4 py-3 flex items-center justify-between border-b"
        style={{
          backgroundColor: theme.bg,
          borderColor: themeIdx === 2 ? '#2a2a4e' : '#e5e5e5',
          position: 'sticky',
          top: 0,
          zIndex: 30,
        }}
      >
        <View className="flex items-center">
          <Button variant="ghost" size="icon" onClick={handleBack}>
            <ArrowLeft size={20} color={theme.color} />
          </Button>
          <View style={{ flex: 1, minWidth: 0, marginLeft: '4px' }}>
            <Text
              className="block text-sm font-medium"
              style={{ color: theme.color, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
            >
              {currentChapter?.title || '阅读'}
            </Text>
            <Text className="block text-xs" style={{ color: theme.color, opacity: 0.5 }}>
              {novel.title}
            </Text>
          </View>
        </View>
        <View className="flex items-center">
          <Button variant="ghost" size="icon" onClick={() => setShowChapterList(!showChapterList)}>
            <List size={20} color={theme.color} />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => setShowSettings(!showSettings)}>
            <Settings size={20} color={theme.color} />
          </Button>
        </View>
      </View>

      {/* 章节目录抽屉 */}
      {showChapterList && (
        <View
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            zIndex: 40,
          }}
          onClick={() => setShowChapterList(false)}
        >
          <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.3)' }} />
          <View
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              bottom: 0,
              width: '75%',
              backgroundColor: '#fff',
              overflowY: 'auto',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <View className="p-4 border-b border-gray-100">
              <Text className="block text-lg font-bold text-gray-900">{novel.title}</Text>
              <Text className="block text-sm text-gray-500 mt-1">
                {novel.author} · {novel.chapters.length}章
              </Text>
            </View>
            <View className="p-2">
              {novel.chapters.map((ch, idx) => (
                <View
                  key={ch.id}
                  className="px-3 py-3 rounded-lg mb-1"
                  style={{ backgroundColor: idx === currentChapterIdx ? '#EFF6FF' : 'transparent' }}
                  onClick={() => handleSelectChapter(idx)}
                >
                  <Text
                    className="block text-sm"
                    style={{
                      color: idx === currentChapterIdx ? '#2563EB' : '#374151',
                      fontWeight: idx === currentChapterIdx ? '500' : 'normal',
                    }}
                  >
                    {ch.title}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        </View>
      )}

      {/* 设置面板 */}
      {showSettings && (
        <View
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            zIndex: 40,
          }}
          onClick={() => setShowSettings(false)}
        >
          <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.3)' }} />
          <View
            style={{
              position: 'absolute',
              bottom: 0,
              left: 0,
              right: 0,
              backgroundColor: '#fff',
              borderTopLeftRadius: '16px',
              borderTopRightRadius: '16px',
              padding: '20px',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* 字号设置 */}
            <Text className="block text-sm font-medium text-gray-900 mb-3">字号</Text>
            <View className="flex items-center mb-6" style={{ justifyContent: 'center' }}>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setFontSizeIdx(Math.max(0, fontSizeIdx - 1))}
                disabled={fontSizeIdx === 0}
              >
                A-
              </Button>
              <Text className="block text-base font-medium text-gray-700" style={{ width: '40px', textAlign: 'center' }}>
                {fontSize}
              </Text>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setFontSizeIdx(Math.min(FONT_SIZES.length - 1, fontSizeIdx + 1))}
                disabled={fontSizeIdx === FONT_SIZES.length - 1}
              >
                A+
              </Button>
            </View>

            {/* 主题设置 */}
            <Text className="block text-sm font-medium text-gray-900 mb-3">主题</Text>
            <View className="flex">
              {THEMES.map((t, idx) => (
                <View
                  key={idx}
                  style={{
                    flex: 1,
                    backgroundColor: t.bg,
                    borderRadius: '8px',
                    border: themeIdx === idx ? '2px solid #3B82F6' : '2px solid transparent',
                    padding: '12px 8px',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    marginLeft: idx > 0 ? '8px' : '0',
                  }}
                  onClick={() => setThemeIdx(idx)}
                >
                  <Text
                    className="block text-sm font-medium"
                    style={{ color: t.color }}
                  >
                    {t.name}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        </View>
      )}

      {/* 正文内容 */}
      <View style={{ padding: '20px 20px 24px' }}>
        {/* 章节标题 */}
        <View className="mb-6">
          <Text
            className="block font-bold mb-2"
            style={{ color: theme.color, fontSize: `${fontSize + 4}px` }}
          >
            {currentChapter?.title}
          </Text>
          <View
            className="rounded-full"
            style={{ backgroundColor: theme.color, opacity: 0.2, height: '2px', width: '48px' }}
          />
        </View>

        {/* 正文 */}
        <View>
          {currentChapter?.content.split(/\r?\n/).map((paragraph, idx) => {
            if (!paragraph.trim()) return null
            return (
              <Text
                key={idx}
                className="block mb-4"
                style={{
                  color: theme.color,
                  fontSize: `${fontSize}px`,
                  lineHeight: `${fontSize * 1.8}px`,
                  textIndent: `${fontSize * 2}px`,
                }}
              >
                {paragraph.trim()}
              </Text>
            )
          })}
        </View>

        {/* 翻页按钮 */}
        <View className="flex items-center justify-between mt-8 mb-4" style={{ paddingLeft: '8px', paddingRight: '8px' }}>
          <Button
            variant="outline"
            size="sm"
            onClick={handlePrevChapter}
            disabled={currentChapterIdx === 0}
          >
            <ChevronLeft size={16} color={currentChapterIdx === 0 ? '#9CA3AF' : theme.color} />
            <Text className="ml-1" style={{ color: currentChapterIdx === 0 ? '#9CA3AF' : theme.color }}>
              上一章
            </Text>
          </Button>

          <Text className="block text-xs" style={{ color: theme.color, opacity: 0.4 }}>
            {currentChapterIdx + 1} / {novel.chapters.length}
          </Text>

          <Button
            variant="outline"
            size="sm"
            onClick={handleNextChapter}
            disabled={currentChapterIdx === novel.chapters.length - 1}
          >
            <Text className="mr-1" style={{ color: currentChapterIdx === novel.chapters.length - 1 ? '#9CA3AF' : theme.color }}>
              下一章
            </Text>
            <ChevronRight size={16} color={currentChapterIdx === novel.chapters.length - 1 ? '#9CA3AF' : theme.color} />
          </Button>
        </View>

        {/* 已读完 */}
        {currentChapterIdx === novel.chapters.length - 1 && (
          <View className="text-center py-8">
            <Text className="block text-sm" style={{ color: theme.color, opacity: 0.4 }}>
              —— 已读完 ——
            </Text>
          </View>
        )}
      </View>
    </View>
  )
}
