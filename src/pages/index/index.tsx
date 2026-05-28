import { useState, useEffect } from 'react'
import Taro from '@tarojs/taro'
import { View, Text } from '@tarojs/components'
import { Plus, FileText, Image as ImageIcon, Video, Link, Mic, Calendar, Tag, Search, ChevronDown, ChevronLeft, ChevronRight, BookOpen } from 'lucide-react-taro'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Input } from '@/components/ui/input'
import { Network } from '@/network'
import { format } from 'date-fns'
import { zhCN } from 'date-fns/locale'

interface KnowledgeRecord {
  id: string
  title: string
  contentType: 'text' | 'image' | 'video' | 'link' | 'audio'
  content: string
  mediaUrls?: string[]
  summary?: string
  tags?: string[]
  relatedPapers?: string[]
  source?: string
  createdAt: string
}

const contentTypeIcons = {
  text: FileText,
  image: ImageIcon,
  video: Video,
  link: Link,
  audio: Mic
}

const contentTypeLabels = {
  text: '文本',
  image: '图片',
  video: '视频',
  link: '链接',
  audio: '语音'
}

const allTypes = [
  { value: 'all', label: '全部类型' },
  { value: 'text', label: '文本' },
  { value: 'image', label: '图片' },
  { value: 'video', label: '视频' },
  { value: 'audio', label: '语音' },
  { value: 'link', label: '链接' }
]

const PAGE_SIZE = 10

export default function Index() {
  const [records, setRecords] = useState<KnowledgeRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [searchKeyword, setSearchKeyword] = useState('')
  const [selectedType, setSelectedType] = useState('all')
  const [showTypeDropdown, setShowTypeDropdown] = useState(false)
  const [currentPage, setCurrentPage] = useState(1)

  // 格式化日期（处理无效日期）
  const formatDate = (dateStr: string): string => {
    try {
      const date = new Date(dateStr)
      if (Number.isNaN(date.getTime())) {
        return dateStr || '未知时间'
      }
      return format(date, 'MM/dd HH:mm', { locale: zhCN })
    } catch {
      return dateStr || '未知时间'
    }
  }

  useEffect(() => {
    fetchRecords()
  }, [])

  // 下拉刷新
  Taro.usePullDownRefresh(() => {
    handleRefresh()
  })

  // 页面显示时刷新（从添加/详情页返回时更新列表）
  Taro.useDidShow(() => {
    fetchRecords()
  })

  const fetchRecords = async () => {
    try {
      const res = await Network.request({
        url: '/api/knowledge',
        method: 'GET'
      })
      console.log('获取知识列表响应:', res.data)
      if (res.data?.data?.records) {
        setRecords(res.data.data.records)
      }
    } catch (error) {
      console.error('获取知识列表失败:', error)
      Taro.showToast({ title: '获取知识列表失败，请检查网络', icon: 'none', duration: 2000 })
    } finally {
      setLoading(false)
    }
  }

  const handleRefresh = async () => {
    setRefreshing(true)
    try {
      await fetchRecords()
    } finally {
      setRefreshing(false)
      Taro.stopPullDownRefresh()
    }
  }

  const handleAdd = () => {
    Taro.navigateTo({ url: '/pages/add/index' })
  }

  const handleNovels = () => {
    Taro.navigateTo({ url: '/pages/novels/index' })
  }

  const handleViewDetail = (id: string) => {
    Taro.navigateTo({ url: `/pages/detail/index?id=${id}` })
  }

  // 筛选后的记录
  const filteredRecords = records.filter((record) => {
    // 类型筛选
    if (selectedType !== 'all' && record.contentType !== selectedType) {
      return false
    }
    // 关键词搜索
    if (searchKeyword.trim()) {
      const keyword = searchKeyword.toLowerCase()
      const titleMatch = record.title.toLowerCase().includes(keyword)
      const contentMatch = record.content.toLowerCase().includes(keyword)
      const tagMatch = record.tags?.some(tag => tag.toLowerCase().includes(keyword))
      return titleMatch || contentMatch || tagMatch
    }
    return true
  })

  // 分页计算
  const totalPages = Math.ceil(filteredRecords.length / PAGE_SIZE)
  const startIndex = (currentPage - 1) * PAGE_SIZE
  const endIndex = startIndex + PAGE_SIZE
  const paginatedRecords = filteredRecords.slice(startIndex, endIndex)

  // 当筛选条件改变时重置页码
  useEffect(() => {
    setCurrentPage(1)
  }, [searchKeyword, selectedType])

  const handlePrevPage = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1)
    }
  }

  const handleNextPage = () => {
    if (currentPage < totalPages) {
      setCurrentPage(currentPage + 1)
    }
  }

  const TypeIcon = ({ type }: { type: keyof typeof contentTypeIcons }) => {
    const Icon = contentTypeIcons[type]
    return <Icon size={16} color="#6B7280" />
  }

  const currentTypeLabel = allTypes.find(t => t.value === selectedType)?.label || '全部类型'

  return (
    <View className="min-h-screen bg-gray-50">
      {/* 顶部标题栏 */}
      <View className="bg-white px-4 py-4 border-b border-gray-100">
        <View className="flex items-center justify-between">
          <View className="flex items-center gap-2">
            <Text className="block text-2xl font-bold text-gray-900">知识收藏</Text>
            {refreshing && (
              <Text className="block text-xs text-blue-500">刷新中...</Text>
            )}
          </View>
          <View className="flex items-center gap-2">
            <Button size="icon" variant="outline" onClick={handleNovels}>
              <BookOpen size={20} color="#374151" />
            </Button>
            <Button size="icon" onClick={handleAdd}>
              <Plus size={20} color="#fff" />
            </Button>
          </View>
        </View>
        <Text className="block text-sm text-gray-500 mt-1">下拉刷新 · 记录你的知识灵感</Text>
      </View>

      {/* 搜索和筛选栏 */}
      <View className="bg-white px-4 py-3 border-b border-gray-100">
        <View className="flex gap-3">
          {/* 搜索框 */}
          <View className="flex-1 relative">
            <View className="absolute left-3 top-1/2 -translate-y-1/2">
              <Search size={16} color="#9CA3AF" />
            </View>
            <View className="bg-gray-50 rounded-lg pl-9 pr-3">
              <Input
                placeholder="搜索标题、内容或标签..."
                value={searchKeyword}
                onInput={(e) => setSearchKeyword(e.detail.value)}
                className="bg-transparent"
              />
            </View>
          </View>

          {/* 类型筛选下拉 */}
          <View className="relative">
            <View
              className="flex items-center gap-1 px-3 py-2 bg-gray-50 rounded-lg"
              onClick={() => setShowTypeDropdown(!showTypeDropdown)}
            >
              <Text className="block text-sm text-gray-700">{currentTypeLabel}</Text>
              <ChevronDown size={16} color="#6B7280" />
            </View>

            {/* 下拉菜单 */}
            {showTypeDropdown && (
              <View className="absolute top-full right-0 mt-1 bg-white rounded-lg shadow-lg border border-gray-100 z-20 min-w-32">
                {allTypes.map((type) => (
                  <View
                    key={type.value}
                    className={`px-4 py-2 ${selectedType === type.value ? 'bg-blue-50' : ''}`}
                    onClick={() => {
                      setSelectedType(type.value)
                      setShowTypeDropdown(false)
                    }}
                  >
                    <Text className={`block text-sm ${selectedType === type.value ? 'text-blue-600 font-medium' : 'text-gray-700'}`}>
                      {type.label}
                    </Text>
                  </View>
                ))}
              </View>
            )}
          </View>
        </View>

        {/* 筛选结果数量 */}
        {(searchKeyword || selectedType !== 'all') && (
          <Text className="block text-xs text-gray-500 mt-2">
            找到 {filteredRecords.length} 条记录
          </Text>
        )}
      </View>

      {/* 内容区域 */}
      <View className="p-4">
        {loading ? (
          // 加载状态
          <View className="space-y-3">
            {[1, 2, 3].map((i) => (
              <Card key={i}>
                <CardContent className="p-4">
                  <Skeleton className="h-5 w-3/4 mb-2" />
                  <Skeleton className="h-4 w-full mb-2" />
                  <Skeleton className="h-4 w-1/2" />
                </CardContent>
              </Card>
            ))}
          </View>
        ) : filteredRecords.length === 0 ? (
          // 空状态
          <View className="flex flex-col items-center justify-center py-16">
            <View className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mb-4">
              <FileText size={32} color="#9CA3AF" />
            </View>
            <Text className="block text-lg font-medium text-gray-900 mb-2">
              {searchKeyword || selectedType !== 'all' ? '没有找到匹配的记录' : '暂无知识记录'}
            </Text>
            <Text className="block text-sm text-gray-500 mb-6">
              {searchKeyword || selectedType !== 'all' ? '试试其他搜索条件' : '点击右上角添加按钮开始记录'}
            </Text>
            {(searchKeyword || selectedType !== 'all') ? (
              <Button variant="outline" onClick={() => { setSearchKeyword(''); setSelectedType('all') }}>
                清除筛选
              </Button>
            ) : (
              <Button onClick={handleAdd}>
                <Plus size={16} color="#fff" className="mr-2" />
                添加第一条知识
              </Button>
            )}
          </View>
        ) : (
          <>
            {/* 列表 */}
            <View className="space-y-3">
              {paginatedRecords.map((record) => (
                <Card
                  key={record.id}
                  className="cursor-pointer active:opacity-80"
                  onClick={() => handleViewDetail(record.id)}
                >
                  <CardContent className="p-4">
                    {/* 标题行 */}
                    <View className="flex items-start gap-3 mb-2">
                      <View className="mt-1">
                        <TypeIcon type={record.contentType} />
                      </View>
                      <View className="flex-1">
                        <Text className="block text-base font-medium text-gray-900" style={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                          {record.title || '无标题'}
                        </Text>
                      </View>
                      <Badge variant="secondary" className="shrink-0">
                        {contentTypeLabels[record.contentType]}
                      </Badge>
                    </View>

                    {/* 媒体数量提示 */}
                    {record.mediaUrls && record.mediaUrls.length > 0 && (
                      <View className="mb-3 pl-9">
                        <Badge variant="outline" className="text-xs">
                          {record.contentType === 'image' && `${record.mediaUrls.length} 张图片`}
                          {record.contentType === 'video' && `${record.mediaUrls.length} 个视频`}
                          {record.contentType === 'audio' && `${record.mediaUrls.length} 条语音`}
                        </Badge>
                      </View>
                    )}

                    {/* 底部信息 */}
                    <View className="flex items-center gap-4 pl-9">
                      <View className="flex items-center gap-1">
                        <Calendar size={14} color="#9CA3AF" />
                        <Text className="block text-xs text-gray-400">
                          {formatDate(record.createdAt)}
                        </Text>
                      </View>

                      {record.tags && record.tags.length > 0 && (
                        <View className="flex items-center gap-1">
                          <Tag size={14} color="#9CA3AF" />
                          <Text className="block text-xs text-gray-400">
                            {record.tags.slice(0, 2).join(', ')}
                            {record.tags.length > 2 && ` +${record.tags.length - 2}`}
                          </Text>
                        </View>
                      )}

                      {record.source && (
                        <Badge variant="outline" className="text-xs">
                          {record.source}
                        </Badge>
                      )}
                    </View>
                  </CardContent>
                </Card>
              ))}
            </View>

            {/* 分页组件 */}
            {totalPages > 1 && (
              <View className="flex items-center justify-center gap-4 mt-6 py-4">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handlePrevPage}
                  disabled={currentPage === 1}
                >
                  <ChevronLeft size={16} color={currentPage === 1 ? '#9CA3AF' : '#374151'} />
                  <Text className={`ml-1 ${currentPage === 1 ? 'text-gray-400' : 'text-gray-700'}`}>上一页</Text>
                </Button>

                <View className="flex items-center gap-2">
                  <Text className="block text-sm text-gray-700">
                    第 {currentPage} / {totalPages} 页
                  </Text>
                </View>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleNextPage}
                  disabled={currentPage === totalPages}
                >
                  <Text className={`mr-1 ${currentPage === totalPages ? 'text-gray-400' : 'text-gray-700'}`}>下一页</Text>
                  <ChevronRight size={16} color={currentPage === totalPages ? '#9CA3AF' : '#374151'} />
                </Button>
              </View>
            )}

            {/* 数据统计 */}
            <View className="text-center mt-4">
              <Text className="block text-xs text-gray-400">
                共 {filteredRecords.length} 条记录，当前显示第 {startIndex + 1}-{Math.min(endIndex, filteredRecords.length)} 条
              </Text>
            </View>
          </>
        )}
      </View>

      {/* 底部 TabBar */}
      <View style={{ height: '50px' }} />
    </View>
  )
}
