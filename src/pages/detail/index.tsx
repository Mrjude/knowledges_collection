import { useState, useEffect } from 'react'
import Taro from '@tarojs/taro'
import { View, Text, Image } from '@tarojs/components'
import { ArrowLeft, Trash2, Calendar, Tag, FileText, Link as LinkIcon, Video, ExternalLink, Image as ImageIcon, Mic } from 'lucide-react-taro'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Dialog } from '@/components/ui/dialog'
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
  sourceUrl?: string
  createdAt: string
  updatedAt: string
}

const contentTypeLabels = {
  text: '文本',
  image: '图片',
  video: '视频',
  link: '链接',
  audio: '语音'
}

export default function DetailPage() {
  const [record, setRecord] = useState<KnowledgeRecord | null>(null)
  const [loading, setLoading] = useState(true)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    const { id } = Taro.getCurrentInstance().router?.params || {}
    if (id) {
      fetchDetail(id)
    }
  }, [])

  const fetchDetail = async (id: string) => {
    try {
      const res = await Network.request({
        url: `/api/knowledge/${id}`,
        method: 'GET'
      })
      console.log('获取知识详情响应:', res.data)
      if (res.data?.data?.record) {
        setRecord(res.data.data.record)
      }
    } catch (error) {
      console.error('获取知识详情失败:', error)
      Taro.showToast({ title: '获取详情失败', icon: 'none' })
    } finally {
      setLoading(false)
    }
  }

  const handleBack = () => {
    Taro.navigateBack()
  }

  const handleDelete = async () => {
    if (!record) return

    setDeleting(true)
    try {
      await Network.request({
        url: `/api/knowledge/${record.id}`,
        method: 'DELETE'
      })
      console.log('删除成功')
      Taro.showToast({ title: '删除成功', icon: 'success' })
      setTimeout(() => {
        Taro.navigateBack()
      }, 1500)
    } catch (error) {
      console.error('删除失败:', error)
      Taro.showToast({ title: '删除失败', icon: 'none' })
    } finally {
      setDeleting(false)
      setDeleteDialogOpen(false)
    }
  }

  const handleOpenLink = (url: string) => {
    Taro.navigateTo({ url: `/pages/webview/index?url=${encodeURIComponent(url)}` })
  }

  const handleOpenPaper = (paper: string) => {
    // 如果是链接，尝试打开
    if (paper.startsWith('http://') || paper.startsWith('https://')) {
      Taro.navigateTo({ url: `/pages/webview/index?url=${encodeURIComponent(paper)}` })
    }
  }

  return (
    <View className="min-h-screen bg-gray-50 pb-8">
      {/* 顶部导航 */}
      <View className="bg-white px-4 py-4 border-b border-gray-100 sticky top-0 z-10">
        <View className="flex items-center justify-between">
          <View className="flex items-center gap-3">
            <Button variant="ghost" size="icon" onClick={handleBack}>
              <ArrowLeft size={20} color="#374151" />
            </Button>
            <Text className="block text-lg font-semibold text-gray-900">知识详情</Text>
          </View>
          <Button variant="ghost" size="icon" onClick={() => setDeleteDialogOpen(true)}>
            <Trash2 size={20} color="#EF4444" />
          </Button>
        </View>
      </View>

      {loading ? (
        <View className="p-4 space-y-4">
          <Skeleton className="h-8 w-3/4" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-2/3" />
        </View>
      ) : record ? (
        <View className="p-4 space-y-4">
          {/* 标题卡片 */}
          <Card>
            <CardContent className="p-4">
              <View className="flex items-start gap-3">
                <Badge variant="secondary" className="shrink-0 mt-1">
                  {contentTypeLabels[record.contentType]}
                </Badge>
                <View className="flex-1">
                  <Text className="block text-xl font-semibold text-gray-900">
                    {record.title}
                  </Text>
                </View>
              </View>

              {/* 来源和时间 */}
              <View className="flex items-center gap-4 mt-3 pt-3 border-t border-gray-100">
                <View className="flex items-center gap-1">
                  <Calendar size={14} color="#9CA3AF" />
                  <Text className="block text-xs text-gray-500">
                    {format(new Date(record.createdAt), 'yyyy年MM月dd日 HH:mm', { locale: zhCN })}
                  </Text>
                </View>
                {record.source && (
                  <Badge variant="outline" className="text-xs">
                    {record.source}
                  </Badge>
                )}
              </View>
            </CardContent>
          </Card>

          {/* 标签 */}
          {record.tags && record.tags.length > 0 && (
            <Card>
              <CardContent className="p-4">
                <View className="flex items-center gap-2 mb-2">
                  <Tag size={16} color="#6B7280" />
                  <Text className="block text-sm font-medium text-gray-700">标签</Text>
                </View>
                <View className="flex gap-2 flex-wrap">
                  {record.tags.map((tag) => (
                    <Badge key={tag} variant="secondary">
                      {tag}
                    </Badge>
                  ))}
                </View>
              </CardContent>
            </Card>
          )}

          {/* 内容区域 */}
          <Card>
            <CardContent className="p-4">
              {record.contentType === 'text' && (
                <View>
                  <View className="flex items-center gap-2 mb-3">
                    <FileText size={16} color="#6B7280" />
                    <Text className="block text-sm font-medium text-gray-700">文本内容</Text>
                  </View>
                  <Text className="block text-base text-gray-800 whitespace-pre-wrap leading-relaxed">
                    {record.content}
                  </Text>
                </View>
              )}

              {record.contentType === 'link' && (
                <View>
                  <View className="flex items-center gap-2 mb-3">
                    <LinkIcon size={16} color="#6B7280" />
                    <Text className="block text-sm font-medium text-gray-700">链接内容</Text>
                  </View>
                  <View
                    className="bg-gray-50 rounded-lg p-3"
                    onClick={() => handleOpenLink(record.content)}
                  >
                    <Text className="block text-sm text-blue-600 break-all">{record.content}</Text>
                  </View>
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-3"
                    onClick={() => handleOpenLink(record.content)}
                  >
                    <ExternalLink size={14} color="#374151" className="mr-1" />
                    在浏览器中打开
                  </Button>
                </View>
              )}

              {(record.contentType === 'image' || record.contentType === 'video') && record.mediaUrls && (
                <View>
                  <View className="flex items-center gap-2 mb-3">
                    {record.contentType === 'image' ? (
                      <ImageIcon size={16} color="#6B7280" />
                    ) : (
                      <Video size={16} color="#6B7280" />
                    )}
                    <Text className="block text-sm font-medium text-gray-700">
                      {record.contentType === 'image' ? '图片' : '视频'}
                    </Text>
                  </View>
                  <View className="grid grid-cols-3 gap-2">
                    {record.mediaUrls.map((url, index) => (
                      <Image
                        key={index}
                        src={url}
                        className="w-full aspect-square rounded-lg bg-gray-100"
                        mode="aspectFill"
                        onClick={() => {
                          Taro.previewImage({ urls: record.mediaUrls!, current: url })
                        }}
                      />
                    ))}
                  </View>
                </View>
              )}

              {record.contentType === 'audio' && record.mediaUrls && (
                <View>
                  <View className="flex items-center gap-2 mb-3">
                    <Mic size={16} color="#6B7280" />
                    <Text className="block text-sm font-medium text-gray-700">语音记录</Text>
                  </View>
                  <View className="space-y-2">
                    {record.mediaUrls.map((_, index) => (
                      <View key={index} className="flex items-center gap-2 bg-gray-50 rounded-lg px-3 py-2">
                        <Mic size={18} color="#3B82F6" />
                        <Text className="block text-sm text-gray-700 flex-1">语音 {index + 1}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              )}
            </CardContent>
          </Card>

          {/* 知识梗概 */}
          {record.summary && (
            <Card>
              <CardContent className="p-4">
                <View className="flex items-center gap-2 mb-3">
                  <FileText size={16} color="#6B7280" />
                  <Text className="block text-sm font-medium text-gray-700">知识梗概</Text>
                </View>
                <Text className="block text-sm text-gray-700 leading-relaxed whitespace-pre-wrap">
                  {record.summary}
                </Text>
              </CardContent>
            </Card>
          )}

          {/* 关联论文 */}
          {record.relatedPapers && record.relatedPapers.length > 0 && (
            <Card>
              <CardContent className="p-4">
                <View className="flex items-center gap-2 mb-3">
                  <FileText size={16} color="#6B7280" />
                  <Text className="block text-sm font-medium text-gray-700">关联论文</Text>
                </View>
                <View className="space-y-2">
                  {record.relatedPapers.map((paper, index) => (
                    <View
                      key={index}
                      className="flex items-start gap-2 bg-gray-50 rounded-lg px-3 py-2 cursor-pointer"
                      onClick={() => handleOpenPaper(paper)}
                    >
                      <LinkIcon size={14} color="#9CA3AF" className="mt-1 shrink-0" />
                      <Text className="block text-sm text-gray-700 flex-1">{paper}</Text>
                    </View>
                  ))}
                </View>
              </CardContent>
            </Card>
          )}
        </View>
      ) : (
        <View className="p-4">
          <Text className="block text-center text-gray-500">未找到该知识记录</Text>
        </View>
      )}

      {/* 删除确认弹窗 */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <View className="p-6">
          <Text className="block text-lg font-semibold text-gray-900 mb-2">确认删除</Text>
          <Text className="block text-sm text-gray-600 mb-6">
            确定要删除这条知识记录吗？此操作无法撤销。
          </Text>
          <View className="flex gap-3">
            <Button variant="outline" className="flex-1" onClick={() => setDeleteDialogOpen(false)}>
              取消
            </Button>
            <Button variant="destructive" className="flex-1" onClick={handleDelete} disabled={deleting}>
              {deleting ? '删除中...' : '删除'}
            </Button>
          </View>
        </View>
      </Dialog>
    </View>
  )
}
