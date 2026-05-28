import { useState, useEffect, useRef } from 'react'
import Taro from '@tarojs/taro'
import { View, Text, Image, Video as TaroVideo } from '@tarojs/components'
import { ArrowLeft, Trash2, Calendar, Tag, FileText, Link as LinkIcon, Video, ExternalLink, Image as ImageIcon, Play, Pause } from 'lucide-react-taro'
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
  
  // 下载后的本地媒体路径
  const [localMediaPaths, setLocalMediaPaths] = useState<Record<string, string>>({})
  const [loadingMedia, setLoadingMedia] = useState<Set<string>>(new Set())
  
  // 平台检测
  const env = Taro.getEnv()
  const isMiniApp = env === Taro.ENV_TYPE.WEAPP || env === Taro.ENV_TYPE.TT

  // 格式化日期（处理无效日期）
  const formatDate = (dateStr: string): string => {
    try {
      const date = new Date(dateStr)
      if (Number.isNaN(date.getTime())) {
        return dateStr || '未知时间'
      }
      return format(date, 'yyyy年MM月dd日 HH:mm', { locale: zhCN })
    } catch {
      return dateStr || '未知时间'
    }
  }

  // 获取完整的媒体URL
  const getFullUrl = (url: string): string => {
    // 已经是完整URL
    if (url.startsWith('http://') || url.startsWith('https://')) {
      return url
    }
    // H5端使用相对路径（通过Vite代理）
    if (!isMiniApp) {
      return url
    }
    // 小程序端需要完整URL，使用 PROJECT_DOMAIN
    return `${PROJECT_DOMAIN}${url}`
  }

  // 检查是否是本地URL
  const isLocalServerUrl = (url: string): boolean => {
    return url.startsWith('/api/') || url.includes('localhost') || url.includes('127.0.0.1')
  }

  // 获取可显示的媒体URL（小程序端需要下载本地服务器文件）
  const getDisplayUrl = (url: string): string => {
    // 如果已经下载到本地，使用本地路径
    if (localMediaPaths[url]) {
      return localMediaPaths[url]
    }
    // H5端直接使用完整URL
    if (!isMiniApp) {
      return getFullUrl(url)
    }
    // 小程序端的外部URL直接使用
    if (!isLocalServerUrl(url)) {
      return url
    }
    // 小程序端的本地URL需要先下载
    return ''
  }

  // 下载媒体文件到本地
  const downloadMedia = async (url: string, type: 'image' | 'video' | 'audio') => {
    if (localMediaPaths[url] || loadingMedia.has(url)) return
    
    setLoadingMedia(prev => new Set(prev).add(url))
    
    try {
      const fullUrl = getFullUrl(url)
      console.log(`下载${type}文件:`, fullUrl)
      
      const res = await Network.downloadFile({
        url: fullUrl
      })
      
      if (res.statusCode === 200 && res.tempFilePath) {
        console.log(`${type}下载成功:`, res.tempFilePath)
        setLocalMediaPaths(prev => ({ ...prev, [url]: res.tempFilePath }))
      } else {
        console.error(`${type}下载失败:`, res.statusCode)
        Taro.showToast({ title: `${type}加载失败`, icon: 'none' })
      }
    } catch (error) {
      console.error(`${type}下载错误:`, error)
      Taro.showToast({ title: `${type}加载失败`, icon: 'none' })
    } finally {
      setLoadingMedia(prev => {
        const next = new Set(prev)
        next.delete(url)
        return next
      })
    }
  }

  // 批量下载媒体文件
  useEffect(() => {
    if (!record || !isMiniApp) return
    
    const urls = record.mediaUrls || []
    urls.forEach(url => {
      if (isLocalServerUrl(url) && !localMediaPaths[url] && !loadingMedia.has(url)) {
        downloadMedia(url, record.contentType as 'image' | 'video' | 'audio')
      }
    })
  }, [record, isMiniApp])

  // 清理音频上下文
  useEffect(() => {
    return () => {
      if (audioContextRef.current) {
        audioContextRef.current.stop()
        audioContextRef.current.destroy()
      }
    }
  }, [])

  useEffect(() => {
    const params = Taro.getCurrentInstance().router?.params
    const id = params?.id
    if (id) {
      fetchRecord(id)
    }
  }, [])

  const fetchRecord = async (id: string) => {
    try {
      const res = await Network.request({
        url: `/api/knowledge/${id}`,
        method: 'GET'
      })
      console.log('获取知识详情响应:', res.data)
      // 后端返回结构: { code, msg, data: { record } }
      if (res.data?.data?.record) {
        setRecord(res.data.data.record)
      } else if (res.data?.data) {
        // 兼容旧格式
        setRecord(res.data.data)
      }
    } catch (error) {
      console.error('获取知识详情失败:', error)
      Taro.showToast({ title: '加载失败', icon: 'none' })
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async () => {
    if (!record) return
    setDeleting(true)
    try {
      await Network.request({
        url: `/api/knowledge/${record.id}`,
        method: 'DELETE'
      })
      Taro.showToast({ title: '删除成功', icon: 'success' })
      setTimeout(() => {
        Taro.navigateBack()
      }, 500)
    } catch (error) {
      console.error('删除失败:', error)
      Taro.showToast({ title: '删除失败', icon: 'none' })
    } finally {
      setDeleting(false)
      setDeleteDialogOpen(false)
    }
  }

  // 格式化时间
  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60)
    const secs = Math.floor(seconds % 60)
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  // 播放/暂停音频
  const handlePlayAudio = async (index: number, url: string) => {
    const displayUrl = getDisplayUrl(url)
    
    // 如果还没有下载，先下载
    if (isMiniApp && isLocalServerUrl(url) && !displayUrl) {
      await downloadMedia(url, 'audio')
      const newUrl = localMediaPaths[url]
      if (!newUrl) return
    }

    const audioUrl = displayUrl || getFullUrl(url)

    // 如果点击的是当前播放的音频
    if (playingIndex === index && audioContextRef.current) {
      if (isPlaying) {
        audioContextRef.current.pause()
        setIsPlaying(false)
      } else {
        audioContextRef.current.play()
        setIsPlaying(true)
      }
      return
    }

    // 停止之前的音频
    if (audioContextRef.current) {
      audioContextRef.current.stop()
      audioContextRef.current.destroy()
    }

    // 创建新的音频上下文
    const audioContext = Taro.createInnerAudioContext()
    audioContext.src = audioUrl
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
    })

    audioContext.onEnded(() => {
      setIsPlaying(false)
      setPlayingIndex(null)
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

  // 预览图片
  const handlePreviewImage = async (index: number) => {
    if (!record?.mediaUrls) return
    
    const urls = record.mediaUrls.map(url => getDisplayUrl(url) || getFullUrl(url))
    
    Taro.previewImage({
      current: urls[index],
      urls: urls
    })
  }

  // 在浏览器中打开链接
  const handleOpenInBrowser = () => {
    if (!record?.content) return
    
    const url = record.content
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
      Taro.showToast({ title: '无效的链接地址', icon: 'none' })
      return
    }

    if (isMiniApp) {
      // 小程序端：复制链接到剪贴板
      Taro.setClipboardData({
        data: url,
        success: () => {
          Taro.showModal({
            title: '链接已复制',
            content: `链接已复制到剪贴板，请在浏览器中粘贴打开：\n\n${url}`,
            showCancel: false
          })
        }
      })
    } else {
      // H5端：新窗口打开
      window.open(url, '_blank')
    }
  }

  // 在应用内打开链接
  const handleOpenInApp = () => {
    if (!record?.content) return
    
    const url = record.content
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
      Taro.showToast({ title: '无效的链接地址', icon: 'none' })
      return
    }

    Taro.navigateTo({
      url: `/pages/webview/index?url=${encodeURIComponent(url)}`
    })
  }

  if (loading) {
    return (
      <View className="min-h-screen bg-gray-50 p-4">
        <Skeleton className="h-8 w-3/4 mb-4" />
        <Skeleton className="h-4 w-full mb-2" />
        <Skeleton className="h-4 w-2/3 mb-4" />
        <Skeleton className="h-32 w-full" />
      </View>
    )
  }

  if (!record) {
    return (
      <View className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Text className="block text-gray-500">记录不存在</Text>
      </View>
    )
  }

  return (
    <View className="min-h-screen bg-gray-50">
      {/* 顶部导航栏 */}
      <View className="bg-white px-4 py-3 border-b border-gray-100 flex items-center justify-between">
        <View className="flex items-center gap-3" onClick={() => Taro.navigateBack()}>
          <ArrowLeft size={20} color="#374151" />
          <Text className="block text-base font-medium text-gray-900">详情</Text>
        </View>
        <View className="flex items-center gap-2">
          <Button variant="ghost" size="icon" onClick={() => setDeleteDialogOpen(true)}>
            <Trash2 size={18} color="#EF4444" />
          </Button>
        </View>
      </View>

      {/* 内容区域 */}
      <View className="p-4">
        <Card>
          <CardContent className="p-4">
            {/* 标题 */}
            <Text className="block text-xl font-bold text-gray-900 mb-2">
              {record.title || '无标题'}
            </Text>

            {/* 类型和日期 */}
            <View className="flex items-center gap-3 mb-4">
              <Badge>{contentTypeLabels[record.contentType]}</Badge>
              <View className="flex items-center gap-1">
                <Calendar size={14} color="#9CA3AF" />
                <Text className="block text-xs text-gray-500">
                  {formatDate(record.createdAt)}
                </Text>
              </View>
            </View>

            {/* 标签 */}
            {record.tags && record.tags.length > 0 && (
              <View className="flex flex-wrap gap-2 mb-4">
                <Tag size={14} color="#6B7280" className="mr-1" />
                {record.tags.map((tag, idx) => (
                  <Badge key={idx} variant="secondary" className="text-xs">
                    {tag}
                  </Badge>
                ))}
              </View>
            )}

            {/* 文本内容 */}
            {record.contentType === 'text' && record.content && (
              <View className="bg-gray-50 rounded-lg p-4 mt-2">
                <Text className="block text-sm text-gray-700 whitespace-pre-wrap leading-relaxed">
                  {record.content}
                </Text>
              </View>
            )}

            {/* 图片内容 */}
            {record.contentType === 'image' && record.mediaUrls && record.mediaUrls.length > 0 && (
              <View className="mt-4">
                <Text className="block text-sm font-medium text-gray-700 mb-3">
                  图片 ({record.mediaUrls.length}张)
                </Text>
                <View style={{ display: 'flex', flexWrap: 'wrap', marginLeft: '-6px' }}>
                  {record.mediaUrls.map((url, idx) => {
                    const displayUrl = getDisplayUrl(url)
                    const isLoading = loadingMedia.has(url)
                    
                    return (
                      <View key={idx} style={{ width: '50%', paddingLeft: '6px', marginBottom: '6px' }}>
                        {isLoading ? (
                          <View className="w-full rounded-lg bg-gray-100 flex items-center justify-center" style={{ paddingBottom: '100%', position: 'relative' }}>
                            <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                              <Text className="block text-sm text-gray-400">加载中...</Text>
                            </View>
                          </View>
                        ) : displayUrl ? (
                          <Image
                            src={displayUrl}
                            className="w-full rounded-lg bg-gray-100"
                            mode="aspectFill"
                            style={{ paddingBottom: '100%' }}
                            onClick={() => handlePreviewImage(idx)}
                          />
                        ) : (
                          <View 
                            className="w-full rounded-lg bg-gray-100 flex items-center justify-center cursor-pointer"
                            style={{ paddingBottom: '100%', position: 'relative' }}
                            onClick={() => downloadMedia(url, 'image')}
                          >
                            <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }} className="text-center">
                              <ImageIcon size={24} color="#9CA3AF" />
                              <Text className="block text-xs text-gray-400 mt-1">点击加载</Text>
                            </View>
                          </View>
                        )}
                      </View>
                    )
                  })}
                </View>
              </View>
            )}

            {/* 视频内容 */}
            {record.contentType === 'video' && record.mediaUrls && record.mediaUrls.length > 0 && (
              <View className="mt-4">
                <Text className="block text-sm font-medium text-gray-700 mb-3">
                  视频 ({record.mediaUrls.length}个)
                </Text>
                {record.mediaUrls.map((url, idx) => {
                  const displayUrl = getDisplayUrl(url)
                  const isLoading = loadingMedia.has(url)
                  
                  return (
                    <View key={idx} className="mb-4">
                      {isLoading ? (
                        <View className="w-full h-48 rounded-lg bg-gray-100 flex items-center justify-center">
                          <Text className="block text-sm text-gray-400">视频加载中...</Text>
                        </View>
                      ) : displayUrl ? (
                        <TaroVideo
                          src={displayUrl}
                          className="w-full h-48 rounded-lg bg-black"
                          controls
                          showFullscreenBtn
                          showPlayBtn
                          showCenterPlayBtn
                        />
                      ) : (
                        <View 
                          className="w-full h-48 rounded-lg bg-gray-100 flex items-center justify-center cursor-pointer"
                          onClick={() => downloadMedia(url, 'video')}
                        >
                          <View className="text-center">
                            <Video size={32} color="#9CA3AF" />
                            <Text className="block text-sm text-gray-400 mt-2">点击加载视频</Text>
                          </View>
                        </View>
                      )}
                    </View>
                  )
                })}
              </View>
            )}

            {/* 语音内容 */}
            {record.contentType === 'audio' && record.mediaUrls && record.mediaUrls.length > 0 && (
              <View className="mt-4">
                <Text className="block text-sm font-medium text-gray-700 mb-3">
                  语音 ({record.mediaUrls.length}条)
                </Text>
                {record.mediaUrls.map((url, idx) => {
                  const isLoading = loadingMedia.has(url)
                  const isThisPlaying = playingIndex === idx && isPlaying
                  
                  return (
                    <View key={idx} className="bg-gray-50 rounded-lg p-4 mb-3">
                      <View className="flex items-center gap-3">
                        <View 
                          className="w-12 h-12 rounded-full bg-blue-500 flex items-center justify-center"
                          onClick={() => handlePlayAudio(idx, url)}
                        >
                          {isLoading ? (
                            <Text className="block text-xs text-white">...</Text>
                          ) : isThisPlaying ? (
                            <Pause size={20} color="#fff" />
                          ) : (
                            <Play size={20} color="#fff" />
                          )}
                        </View>
                        <View className="flex-1">
                          <Text className="block text-sm font-medium text-gray-700">
                            语音 {idx + 1}
                          </Text>
                          {playingIndex === idx && (
                            <Text className="block text-xs text-gray-500">
                              {formatTime(currentTime)} / {formatTime(duration || 0)}
                            </Text>
                          )}
                          {isLoading && (
                            <Text className="block text-xs text-gray-500">加载中...</Text>
                          )}
                        </View>
                      </View>
                      {playingIndex === idx && duration > 0 && (
                        <View className="mt-3">
                          <View className="h-1 bg-gray-200 rounded-full overflow-hidden">
                            <View 
                              className="h-full bg-blue-500"
                              style={{ width: `${(currentTime / duration) * 100}%` }}
                            />
                          </View>
                        </View>
                      )}
                    </View>
                  )
                })}
              </View>
            )}

            {/* 链接内容 */}
            {record.contentType === 'link' && (
              <View className="mt-4">
                <View className="bg-gray-50 rounded-lg p-4 mb-4">
                  <View className="flex items-center gap-2 mb-2">
                    <LinkIcon size={16} color="#6B7280" />
                    <Text className="block text-sm font-medium text-gray-700">链接地址</Text>
                  </View>
                  <Text className="block text-sm text-blue-600 break-all underline">
                    {record.content}
                  </Text>
                </View>
                
                <View className="flex gap-3">
                  <Button className="flex-1" onClick={handleOpenInApp}>
                    <ExternalLink size={16} color="#fff" className="mr-2" />
                    应用内打开
                  </Button>
                  <Button variant="outline" className="flex-1" onClick={handleOpenInBrowser}>
                    浏览器打开
                  </Button>
                </View>
              </View>
            )}

            {/* 关联论文 */}
            {record.relatedPapers && record.relatedPapers.length > 0 && (
              <View className="mt-4">
                <View className="flex items-center gap-2 mb-2">
                  <FileText size={16} color="#6B7280" />
                  <Text className="block text-sm font-medium text-gray-700">关联论文</Text>
                </View>
                {record.relatedPapers.map((paper, idx) => (
                  <Badge key={idx} variant="outline" className="mr-2 mb-2">
                    {paper}
                  </Badge>
                ))}
              </View>
            )}
          </CardContent>
        </Card>
      </View>

      {/* 删除确认弹窗 */}
      <Dialog
        open={deleteDialogOpen}
        onOpenChange={(open) => setDeleteDialogOpen(open)}
      >
        <View className="p-4">
          <Text className="block text-lg font-medium text-gray-900 mb-2">确认删除</Text>
          <Text className="block text-sm text-gray-500">删除后将无法恢复，确定要删除这条知识记录吗？</Text>
        </View>
        <View className="flex justify-end gap-3 px-4 pb-4">
          <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>
            取消
          </Button>
          <Button onClick={handleDelete} disabled={deleting}>
            {deleting ? '删除中...' : '确认删除'}
          </Button>
        </View>
      </Dialog>
    </View>
  )
}
