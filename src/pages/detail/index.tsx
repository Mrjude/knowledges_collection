import { useState, useEffect, useRef } from 'react'
import Taro from '@tarojs/taro'
import { View, Text, Image } from '@tarojs/components'
import { ArrowLeft, Trash2, Calendar, Tag, FileText, Link as LinkIcon, Video, ExternalLink, Image as ImageIcon, Mic, Play, Pause } from 'lucide-react-taro'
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
  
  // 音频播放状态
  const [playingIndex, setPlayingIndex] = useState<number | null>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const audioContextRef = useRef<Taro.InnerAudioContext | null>(null)
  
  // 下载后的本地图片路径映射
  const [downloadedImages, setDownloadedImages] = useState<Record<string, string>>({})
  const [downloadingImages, setDownloadingImages] = useState<Set<string>>(new Set())
  
  // 平台检测
  const env = Taro.getEnv()
  const isMiniApp = env === Taro.ENV_TYPE.WEAPP || env === Taro.ENV_TYPE.TT

  // 处理媒体URL（将相对路径转为完整URL）
  const getMediaUrl = (url: string): string => {
    if (url.startsWith('http://') || url.startsWith('https://')) {
      return url
    }
    // 本地相对路径，转为完整URL
    // 开发环境使用 localhost:3000
    return `http://localhost:3000${url}`
  }

  // 检查是否是本地服务器URL
  const isLocalUrl = (url: string): boolean => {
    return url.startsWith('/api/') || url.includes('localhost') || url.includes('127.0.0.1')
  }

  // 预览图片
  const handlePreviewImage = async (url: string) => {
    const fullUrl = getMediaUrl(url)
    
    // 小程序端：对于本地URL，先下载再预览
    if (isMiniApp && isLocalUrl(url)) {
      try {
        Taro.showLoading({ title: '加载中...' })
        const res = await Network.downloadFile({ url: fullUrl })
        Taro.hideLoading()
        if (res.statusCode === 200 && res.tempFilePath) {
          Taro.previewImage({
            current: res.tempFilePath,
            urls: [res.tempFilePath]
          })
        }
      } catch (error) {
        Taro.hideLoading()
        Taro.showToast({ title: '图片加载失败', icon: 'none' })
      }
    } else {
      // 外部URL或H5：直接预览
      Taro.previewImage({
        current: fullUrl,
        urls: [fullUrl]
      })
    }
  }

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

  // 下载图片到本地（用于小程序端显示本地服务器图片）
  const downloadImage = async (url: string) => {
    if (!isMiniApp || !isLocalUrl(url) || downloadedImages[url] || downloadingImages.has(url)) {
      return
    }

    setDownloadingImages(prev => new Set(prev).add(url))
    
    try {
      const fullUrl = getMediaUrl(url)
      const res = await Network.downloadFile({ url: fullUrl })
      
      if (res.statusCode === 200 && res.tempFilePath) {
        setDownloadedImages(prev => ({ ...prev, [url]: res.tempFilePath }))
      }
    } catch (error) {
      console.error('下载图片失败:', error)
    } finally {
      setDownloadingImages(prev => {
        const newSet = new Set(prev)
        newSet.delete(url)
        return newSet
      })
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

  // 在应用内打开链接（webview）
  const handleOpenLink = (url: string) => {
    if (!url) return
    Taro.navigateTo({ url: `/pages/webview/index?url=${encodeURIComponent(url)}` })
  }

  // 在外部浏览器中打开链接
  const handleOpenInBrowser = (url: string) => {
    if (!url) return
    
    if (isMiniApp) {
      // 小程序：复制链接到剪贴板
      Taro.setClipboardData({
        data: url,
        success: () => {
          Taro.showModal({
            title: '链接已复制',
            content: '链接已复制到剪贴板，请在浏览器中粘贴打开',
            showCancel: false
          })
        },
        fail: () => {
          Taro.showToast({ title: '复制失败', icon: 'none' })
        }
      })
    } else {
      // H5：直接打开新窗口
      window.open(url, '_blank')
    }
  }

  const handleOpenPaper = (paper: string) => {
    // 如果是链接，尝试打开
    if (paper.startsWith('http://') || paper.startsWith('https://')) {
      handleOpenLink(paper)
    }
  }
  
  // 格式化时间
  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60)
    const secs = Math.floor(seconds % 60)
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }
  
  // 播放音频
  const handlePlayAudio = (url: string, index: number) => {
    if (!isMiniApp) {
      Taro.showToast({ title: 'H5端暂不支持播放', icon: 'none' })
      return
    }
    
    // 如果正在播放同一个音频，则暂停
    if (playingIndex === index && isPlaying) {
      audioContextRef.current?.pause()
      setIsPlaying(false)
      return
    }
    
    // 销毁之前的音频上下文
    if (audioContextRef.current) {
      audioContextRef.current.destroy()
    }
    
    // 创建新的音频上下文
    const audioContext = Taro.createInnerAudioContext()
    audioContext.src = getMediaUrl(url)
    audioContextRef.current = audioContext
    
    audioContext.onPlay(() => {
      setIsPlaying(true)
      setPlayingIndex(index)
    })
    
    audioContext.onPause(() => {
      setIsPlaying(false)
    })
    
    audioContext.onStop(() => {
      setIsPlaying(false)
      setPlayingIndex(null)
    })
    
    audioContext.onEnded(() => {
      setIsPlaying(false)
      setPlayingIndex(null)
      setCurrentTime(0)
    })
    
    audioContext.onTimeUpdate(() => {
      setCurrentTime(audioContext.currentTime)
      setDuration(audioContext.duration)
    })
    
    audioContext.onError((err) => {
      console.error('音频播放错误:', err)
      Taro.showToast({ title: '播放失败', icon: 'none' })
      setIsPlaying(false)
      setPlayingIndex(null)
    })
    
    audioContext.play()
  }
  
  // 组件卸载时清理音频上下文
  useEffect(() => {
    return () => {
      if (audioContextRef.current) {
        audioContextRef.current.destroy()
      }
    }
  }, [])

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
                    className="bg-gray-50 rounded-lg p-3 active:bg-gray-100"
                    onClick={() => handleOpenLink(record.content)}
                  >
                    <Text className="block text-sm text-blue-600 break-all">{record.content}</Text>
                    <Text className="block text-xs text-gray-400 mt-1">点击在应用内预览</Text>
                  </View>
                  <View className="flex gap-2 mt-3">
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1"
                      onClick={() => handleOpenLink(record.content)}
                    >
                      <Text className="text-sm">应用内打开</Text>
                    </Button>
                    <Button
                      variant="default"
                      size="sm"
                      className="flex-1"
                      onClick={() => handleOpenInBrowser(record.content)}
                    >
                      <ExternalLink size={14} color="#fff" className="mr-1" />
                      <Text className="text-sm text-white">浏览器打开</Text>
                    </Button>
                  </View>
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
                    {record.mediaUrls.map((url, index) => {
                      const fullUrl = getMediaUrl(url)
                      const isLocal = isLocalUrl(url)
                      // 小程序端：使用下载后的本地路径，否则使用原URL
                      const displayUrl = isMiniApp && isLocal && downloadedImages[url] 
                        ? downloadedImages[url] 
                        : fullUrl
                      const isDownloading = downloadingImages.has(url)
                      
                      return (
                        <View 
                          key={index} 
                          className="relative w-full aspect-square rounded-lg bg-gray-100 overflow-hidden"
                          onClick={() => handlePreviewImage(url)}
                        >
                          {isDownloading ? (
                            <View className="absolute inset-0 flex items-center justify-center">
                              <Text className="block text-xs text-gray-500">加载中...</Text>
                            </View>
                          ) : (
                            <Image
                              src={displayUrl}
                              className="w-full h-full"
                              mode="aspectFill"
                              onLoad={() => {
                                // 图片加载成功，如果是本地URL且未下载，则下载
                                if (isMiniApp && isLocal && !downloadedImages[url]) {
                                  downloadImage(url)
                                }
                              }}
                              onError={() => {
                                // 图片加载失败，尝试下载
                                if (isMiniApp && isLocal && !downloadedImages[url]) {
                                  downloadImage(url)
                                }
                              }}
                            />
                          )}
                        </View>
                      )
                    })}
                  </View>
                </View>
              )}

              {record.contentType === 'audio' && record.mediaUrls && (
                <View>
                  <View className="flex items-center gap-2 mb-3">
                    <Mic size={16} color="#6B7280" />
                    <Text className="block text-sm font-medium text-gray-700">语音记录</Text>
                  </View>
                  <View className="space-y-3">
                    {record.mediaUrls.map((url, index) => {
                      const isCurrentPlaying = playingIndex === index && isPlaying
                      const progress = duration > 0 ? (currentTime / duration) * 100 : 0
                      
                      return (
                        <View key={index} className="bg-gray-50 rounded-xl p-3">
                          <View className="flex items-center gap-3">
                            {/* 播放按钮 */}
                            <View 
                              className="w-10 h-10 rounded-full bg-blue-500 flex items-center justify-center shrink-0"
                              onClick={() => handlePlayAudio(url, index)}
                            >
                              {isCurrentPlaying ? (
                                <Pause size={18} color="#ffffff" />
                              ) : (
                                <Play size={18} color="#ffffff" />
                              )}
                            </View>
                            
                            {/* 进度信息 */}
                            <View className="flex-1">
                              <Text className="block text-sm font-medium text-gray-800 mb-1">
                                语音 {index + 1}
                              </Text>
                              {isCurrentPlaying ? (
                                <View>
                                  {/* 进度条 */}
                                  <View className="h-1 bg-gray-200 rounded-full overflow-hidden mb-1">
                                    <View 
                                      className="h-full bg-blue-500 rounded-full"
                                      style={{ width: `${progress}%` }}
                                    />
                                  </View>
                                  {/* 时间显示 */}
                                  <Text className="block text-xs text-gray-500">
                                    {formatTime(currentTime)} / {formatTime(duration)}
                                  </Text>
                                </View>
                              ) : (
                                <Text className="block text-xs text-gray-500">
                                  点击播放
                                </Text>
                              )}
                            </View>
                          </View>
                        </View>
                      )
                    })}
                  </View>
                  {!isMiniApp && (
                    <View className="mt-3 p-3 bg-yellow-50 rounded-lg">
                      <Text className="block text-xs text-yellow-700 text-center">
                        语音播放功能仅在小程序中可用
                      </Text>
                    </View>
                  )}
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
