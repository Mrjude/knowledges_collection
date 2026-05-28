import { useState, useEffect, useMemo } from 'react'
import Taro from '@tarojs/taro'
import { View, Text } from '@tarojs/components'
import { Plus, BookOpen, Trash2, Pencil, RefreshCw } from 'lucide-react-taro'
import { Button } from '@/components/ui/button'
import { Network } from '@/network'

interface NovelItem {
  id: string
  title: string
  author: string
  description: string
  coverUrl: string
  fileType: 'md' | 'txt'
  seriesName: string
  chapterCount: number
  totalWords: number
  lastReadChapterId: string
  lastReadChapterTitle: string
  createdAt: string
  updatedAt: string
}

const COVER_COLORS = [
  '#3B82F6', '#22C55E', '#A855F7', '#EF4444',
  '#F59E0B', '#14B8A6', '#6366F1', '#EC4899',
]

export default function NovelsPage() {
  const [novels, setNovels] = useState<NovelItem[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [showActions, setShowActions] = useState<string | null>(null)
  const [collapsedGroups, setCollapsedGroups] = useState<Set<string>>(new Set())

  useEffect(() => {
    fetchNovels()
  }, [])

  Taro.usePullDownRefresh(() => {
    setRefreshing(true)
    fetchNovels().finally(() => {
      setRefreshing(false)
      Taro.stopPullDownRefresh()
    })
  })

  Taro.useDidShow(() => {
    fetchNovels()
  })

  const fetchNovels = async () => {
    try {
      const res = await Network.request({
        url: '/api/novel',
        method: 'GET',
      })
      if (res.data?.data?.novels) {
        setNovels(res.data.data.novels)
      }
    } catch (error) {
      console.error('获取小说列表失败:', error)
      Taro.showToast({ title: '获取小说列表失败，请检查网络', icon: 'none', duration: 2000 })
    } finally {
      setLoading(false)
    }
  }

  const handleAdd = () => {
    Taro.navigateTo({ url: '/pages/novels/add' })
  }

  const handleRead = (id: string) => {
    Taro.navigateTo({ url: `/pages/novels/reader?id=${id}` })
  }

  const handleEdit = (novel: NovelItem) => {
    Taro.navigateTo({
      url: `/pages/novels/add?id=${novel.id}&title=${encodeURIComponent(novel.title)}&author=${encodeURIComponent(novel.author)}&description=${encodeURIComponent(novel.description)}&seriesName=${encodeURIComponent(novel.seriesName || '')}`
    })
  }

  const handleDelete = async (id: string, title: string) => {
    const res = await Taro.showModal({
      title: '确认删除',
      content: `确定要删除《${title}》吗？此操作不可恢复。`,
    })
    if (!res.confirm) return

    try {
      await Network.request({
        url: `/api/novel/${id}`,
        method: 'DELETE',
      })
      Taro.showToast({ title: '删除成功', icon: 'success' })
      fetchNovels()
    } catch (error) {
      console.error('删除失败:', error)
      Taro.showToast({ title: '删除失败', icon: 'none' })
    }
  }

  const formatWords = (count: number): string => {
    if (count >= 10000) return `${(count / 10000).toFixed(1)}万字`
    if (count >= 1000) return `${(count / 1000).toFixed(1)}千字`
    return `${count}字`
  }

  const getCoverColor = (title: string): string => {
    let hash = 0
    for (let i = 0; i < title.length; i++) {
      hash = title.charCodeAt(i) + ((hash << 5) - hash)
    }
    return COVER_COLORS[Math.abs(hash) % COVER_COLORS.length]
  }

  // 按系列分组
  const groupedNovels = useMemo(() => {
    const groups: { key: string; label: string; novels: NovelItem[] }[] = []
    const seriesMap = new Map<string, NovelItem[]>()
    const standalone: NovelItem[] = []

    for (const novel of novels) {
      if (novel.seriesName && novel.seriesName.trim()) {
        const key = novel.seriesName.trim()
        if (!seriesMap.has(key)) {
          seriesMap.set(key, [])
        }
        seriesMap.get(key)!.push(novel)
      } else {
        standalone.push(novel)
      }
    }

    // 系列分组
    for (const [name, items] of seriesMap) {
      groups.push({
        key: `series:${name}`,
        label: name,
        novels: items,
      })
    }

    // 独立小说
    for (const item of standalone) {
      groups.push({
        key: `single:${item.id}`,
        label: '',
        novels: [item],
      })
    }

    return groups
  }, [novels])

  const toggleGroup = (key: string) => {
    setCollapsedGroups(prev => {
      const next = new Set(prev)
      if (next.has(key)) {
        next.delete(key)
      } else {
        next.add(key)
      }
      return next
    })
  }

  const renderNovelCard = (novel: NovelItem) => {
    const coverColor = getCoverColor(novel.title)
    return (
      <View
        key={novel.id}
        style={{ width: '33.333%', paddingLeft: '8px', marginBottom: '12px' }}
      >
        <View
          className="active:opacity-80"
          onClick={() => handleRead(novel.id)}
          onLongPress={() => setShowActions(showActions === novel.id ? null : novel.id)}
        >
          {/* 书籍封面 */}
          <View
            className="rounded-lg flex flex-col items-center justify-center mb-2"
            style={{
              backgroundColor: coverColor,
              paddingTop: '24px',
              paddingBottom: '24px',
              paddingLeft: '8px',
              paddingRight: '8px',
              position: 'relative',
            }}
          >
            <BookOpen size={28} color="#fff" />
            <Text className="block text-white text-sm font-bold text-center mt-2" style={{ overflow: 'hidden', textOverflow: 'ellipsis', display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical' }}>
              {novel.title}
            </Text>
            <Text className="block text-xs mt-1" style={{ color: 'rgba(255,255,255,0.7)' }}>{novel.author}</Text>

            {/* 系列标识 */}
            {novel.seriesName && (
              <View
                style={{
                  position: 'absolute',
                  top: '4px',
                  right: '4px',
                  backgroundColor: 'rgba(255,255,255,0.25)',
                  borderRadius: '4px',
                  paddingLeft: '4px',
                  paddingRight: '4px',
                  paddingTop: '1px',
                  paddingBottom: '1px',
                }}
              >
                <Text className="text-white" style={{ fontSize: '9px' }}>系列</Text>
              </View>
            )}

            {/* 长按操作菜单 */}
            {showActions === novel.id && (
              <View
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  backgroundColor: 'rgba(0,0,0,0.6)',
                  borderRadius: '8px',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  zIndex: 20,
                }}
                onClick={(e) => e.stopPropagation()}
              >
                <View
                  style={{ backgroundColor: 'rgba(255,255,255,0.9)', borderRadius: '8px', padding: '6px 12px', marginBottom: '8px', display: 'flex', alignItems: 'center' }}
                  onClick={(e) => { e.stopPropagation(); handleRead(novel.id); setShowActions(null) }}
                >
                  <BookOpen size={16} color="#3B82F6" />
                  <Text className="text-sm ml-1" style={{ color: '#3B82F6' }}>阅读</Text>
                </View>
                <View
                  style={{ backgroundColor: 'rgba(255,255,255,0.9)', borderRadius: '8px', padding: '6px 12px', marginBottom: '8px', display: 'flex', alignItems: 'center' }}
                  onClick={(e) => { e.stopPropagation(); handleEdit(novel); setShowActions(null) }}
                >
                  <Pencil size={16} color="#374151" />
                  <Text className="text-sm ml-1" style={{ color: '#374151' }}>编辑</Text>
                </View>
                <View
                  style={{ backgroundColor: 'rgba(255,255,255,0.9)', borderRadius: '8px', padding: '6px 12px', marginBottom: '8px', display: 'flex', alignItems: 'center' }}
                  onClick={(e) => { e.stopPropagation(); handleDelete(novel.id, novel.title); setShowActions(null) }}
                >
                  <Trash2 size={16} color="#EF4444" />
                  <Text className="text-sm ml-1" style={{ color: '#EF4444' }}>删除</Text>
                </View>
                <View
                  style={{ backgroundColor: 'rgba(255,255,255,0.7)', borderRadius: '8px', padding: '6px 12px', display: 'flex', alignItems: 'center' }}
                  onClick={() => setShowActions(null)}
                >
                  <Text className="text-sm" style={{ color: '#6B7280' }}>取消</Text>
                </View>
              </View>
            )}
          </View>

          {/* 标题和信息 */}
          <Text className="block text-sm font-medium text-gray-900" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {novel.title}
          </Text>
          <View className="flex items-center mt-1">
            <Text className="block text-xs text-gray-400">
              {formatWords(novel.totalWords)} · {novel.chapterCount}章
            </Text>
          </View>

          {/* 阅读进度提示 */}
          {novel.lastReadChapterTitle && (
            <Text className="block text-xs text-blue-500 mt-1" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              读至: {novel.lastReadChapterTitle}
            </Text>
          )}
        </View>
      </View>
    )
  }

  return (
    <View className="min-h-screen bg-gray-50">
      {/* 顶部标题栏 */}
      <View className="bg-white px-4 py-4 border-b border-gray-100">
        <View className="flex items-center justify-between">
          <View className="flex items-center">
            <Text className="block text-2xl font-bold text-gray-900">小说书架</Text>
            {refreshing && (
              <View className="flex items-center ml-2">
                <RefreshCw size={14} color="#3B82F6" />
                <Text className="block text-xs text-blue-500 ml-1">刷新中</Text>
              </View>
            )}
          </View>
          <Button size="icon" onClick={handleAdd}>
            <Plus size={20} color="#fff" />
          </Button>
        </View>
        <Text className="block text-sm text-gray-500 mt-1">下拉刷新 · 导入和管理你的小说作品</Text>
      </View>

      {/* 内容区域 */}
      <View style={{ padding: '16px' }}>
        {loading ? (
          <View className="flex items-center justify-center py-16">
            <Text className="text-gray-400">加载中...</Text>
          </View>
        ) : novels.length === 0 ? (
          <View className="flex flex-col items-center justify-center py-16">
            <View className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mb-4">
              <BookOpen size={32} color="#9CA3AF" />
            </View>
            <Text className="block text-lg font-medium text-gray-900 mb-2">书架空空如也</Text>
            <Text className="block text-sm text-gray-500 mb-6">点击右上角导入你的第一部小说</Text>
            <Button onClick={handleAdd}>
              <Plus size={16} color="#fff" className="mr-2" />
              导入小说
            </Button>
          </View>
        ) : (
          <View>
            {groupedNovels.map((group) => {
              const isCollapsed = collapsedGroups.has(group.key)
              const isSeries = group.label !== ''

              return (
                <View key={group.key} style={{ marginBottom: isSeries ? '16px' : '0' }}>
                  {/* 系列分组标题 */}
                  {isSeries && (
                    <View
                      className="flex items-center mb-2 px-1"
                      onClick={() => toggleGroup(group.key)}
                    >
                      <View
                        style={{
                          width: '3px',
                          height: '14px',
                          backgroundColor: '#3B82F6',
                          borderRadius: '2px',
                          marginRight: '6px',
                        }}
                      />
                      <Text className="block text-sm font-semibold text-gray-700 flex-1">
                        {group.label}
                      </Text>
                      <Text className="block text-xs text-gray-400 mr-2">
                        {group.novels.length}本
                      </Text>
                      <Text className="block text-xs text-gray-400">
                        {isCollapsed ? '展开' : '收起'}
                      </Text>
                    </View>
                  )}

                  {/* 小说卡片 */}
                  {!isCollapsed && (
                    <View style={{ display: 'flex', flexWrap: 'wrap', marginLeft: '-8px' }}>
                      {group.novels.map((novel) => renderNovelCard(novel))}
                    </View>
                  )}

                  {/* 系列分隔线 */}
                  {isSeries && (
                    <View style={{ height: '1px', backgroundColor: '#f0f0f0', marginTop: '8px' }} />
                  )}
                </View>
              )
            })}
          </View>
        )}
      </View>
    </View>
  )
}
