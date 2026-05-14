import { useState, useEffect } from 'react'
import Taro from '@tarojs/taro'
import { View, Text, Image } from '@tarojs/components'
import { Plus, FileText, Image as ImageIcon, Video, Link, Mic, Calendar, Tag } from 'lucide-react-taro'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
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

export default function Index() {
  const [records, setRecords] = useState<KnowledgeRecord[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchRecords()
  }, [])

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
    } finally {
      setLoading(false)
    }
  }

  const handleAdd = () => {
    Taro.navigateTo({ url: '/pages/add/index' })
  }

  const handleViewDetail = (id: string) => {
    Taro.navigateTo({ url: `/pages/detail/index?id=${id}` })
  }

  const TypeIcon = ({ type }: { type: keyof typeof contentTypeIcons }) => {
    const Icon = contentTypeIcons[type]
    return <Icon size={16} color="#6B7280" />
  }

  return (
    <View className="min-h-screen bg-gray-50">
      {/* 顶部标题栏 */}
      <View className="bg-white px-4 py-4 border-b border-gray-100">
        <View className="flex items-center justify-between">
          <Text className="block text-2xl font-bold text-gray-900">知识收藏</Text>
          <Button size="icon" onClick={handleAdd}>
            <Plus size={20} color="#fff" />
          </Button>
        </View>
        <Text className="block text-sm text-gray-500 mt-1">记录你的知识灵感</Text>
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
        ) : records.length === 0 ? (
          // 空状态
          <View className="flex flex-col items-center justify-center py-16">
            <View className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mb-4">
              <FileText size={32} color="#9CA3AF" />
            </View>
            <Text className="block text-lg font-medium text-gray-900 mb-2">暂无知识记录</Text>
            <Text className="block text-sm text-gray-500 mb-6">点击右上角添加按钮开始记录</Text>
            <Button onClick={handleAdd}>
              <Plus size={16} color="#fff" className="mr-2" />
              添加第一条知识
            </Button>
          </View>
        ) : (
          // 列表
          <View className="space-y-3">
            {records.map((record) => (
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
                      <Text className="block text-base font-medium text-gray-900 line-clamp-2">
                        {record.title || '无标题'}
                      </Text>
                    </View>
                    <Badge variant="secondary" className="shrink-0">
                      {contentTypeLabels[record.contentType]}
                    </Badge>
                  </View>

                  {/* 摘要 */}
                  {record.summary && (
                    <Text className="block text-sm text-gray-600 line-clamp-2 mb-3 pl-9">
                      {record.summary}
                    </Text>
                  )}

                  {/* 图片预览 */}
                  {record.contentType === 'image' && record.mediaUrls && record.mediaUrls.length > 0 && (
                    <View className="mb-3 pl-9">
                      <View className="flex gap-2">
                        {record.mediaUrls.slice(0, 3).map((url, idx) => (
                          <Image
                            key={idx}
                            src={url}
                            className="w-20 h-20 rounded-lg bg-gray-100"
                            mode="aspectFill"
                          />
                        ))}
                        {record.mediaUrls.length > 3 && (
                          <View className="w-20 h-20 rounded-lg bg-gray-100 flex items-center justify-center">
                            <Text className="block text-sm text-gray-500">
                              +{record.mediaUrls.length - 3}
                            </Text>
                          </View>
                        )}
                      </View>
                    </View>
                  )}

                  {/* 底部信息 */}
                  <View className="flex items-center gap-4 pl-9">
                    <View className="flex items-center gap-1">
                      <Calendar size={14} color="#9CA3AF" />
                      <Text className="block text-xs text-gray-400">
                        {format(new Date(record.createdAt), 'MM/dd HH:mm', { locale: zhCN })}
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
        )}
      </View>

      {/* 底部 TabBar */}
      <View style={{ height: '50px' }} />
    </View>
  )
}
