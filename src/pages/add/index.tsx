import { useState } from 'react'
import Taro from '@tarojs/taro'
import { View, Text, Image } from '@tarojs/components'
import { ArrowLeft, Upload, X, Link as LinkIcon, FileText, Image as ImageIcon, Video } from 'lucide-react-taro'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { Network } from '@/network'

type ContentType = 'text' | 'image' | 'video' | 'link'

export default function AddPage() {
  const [contentType, setContentType] = useState<ContentType>('text')
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [summary, setSummary] = useState('')
  const [tags, setTags] = useState<string[]>([])
  const [tagInput, setTagInput] = useState('')
  const [relatedPapers, setRelatedPapers] = useState<string[]>([])
  const [paperInput, setPaperInput] = useState('')
  const [mediaUrls, setMediaUrls] = useState<string[]>([])
  const [uploading, setUploading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [fetchingLink, setFetchingLink] = useState(false)

  const isMiniApp = Taro.getEnv() === Taro.ENV_TYPE.WEAPP || Taro.getEnv() === Taro.ENV_TYPE.TT

  const handleBack = () => {
    Taro.navigateBack()
  }

  const handleAddTag = () => {
    const trimmed = tagInput.trim()
    if (trimmed && !tags.includes(trimmed)) {
      setTags([...tags, trimmed])
      setTagInput('')
    }
  }

  const handleRemoveTag = (tag: string) => {
    setTags(tags.filter((t) => t !== tag))
  }

  const handleAddPaper = () => {
    const trimmed = paperInput.trim()
    if (trimmed && !relatedPapers.includes(trimmed)) {
      setRelatedPapers([...relatedPapers, trimmed])
      setPaperInput('')
    }
  }

  const handleRemovePaper = (paper: string) => {
    setRelatedPapers(relatedPapers.filter((p) => p !== paper))
  }

  const handleSelectMedia = async () => {
    if (!isMiniApp) {
      Taro.showToast({ title: 'H5端请使用图片链接', icon: 'none' })
      return
    }

    try {
      const res = await Taro.chooseMedia({
        count: 9 - mediaUrls.length,
        mediaType: contentType === 'video' ? ['video'] : ['image']
      })

      if (res.tempFiles) {
        setUploading(true)
        const newUrls: string[] = []

        for (const file of res.tempFiles) {
          const uploadRes = await Network.uploadFile({
            url: '/api/upload/media',
            filePath: file.tempFilePath,
            name: 'file'
          })

          console.log('上传媒体响应:', JSON.stringify(uploadRes))
          // 处理响应数据
          const responseData = typeof uploadRes.data === 'string' ? JSON.parse(uploadRes.data) : uploadRes.data
          if (responseData?.data?.url) {
            newUrls.push(responseData.data.url)
          }
        }

        setMediaUrls([...mediaUrls, ...newUrls])
        Taro.showToast({ title: '上传成功', icon: 'success' })
      }
    } catch (error) {
      console.error('选择媒体失败:', error)
      Taro.showToast({ title: '选择失败', icon: 'none' })
    } finally {
      setUploading(false)
    }
  }

  const handleRemoveMedia = (index: number) => {
    setMediaUrls(mediaUrls.filter((_, i) => i !== index))
  }

  const handleFetchLink = async () => {
    const url = content.trim()
    if (!url) {
      Taro.showToast({ title: '请输入链接', icon: 'none' })
      return
    }

    if (!url.startsWith('http://') && !url.startsWith('https://')) {
      Taro.showToast({ title: '请输入完整链接', icon: 'none' })
      return
    }

    setFetchingLink(true)
    try {
      const res = await Network.request({
        url: '/api/fetch',
        method: 'POST',
        data: { url }
      })

      console.log('获取链接内容响应:', res.data)
      if (res.data?.data) {
        const linkData = res.data.data
        if (linkData.title && !title) {
          setTitle(linkData.title)
        }
        if (linkData.content && !content) {
          setContent(linkData.content)
        }
        if (linkData.summary && !summary) {
          setSummary(linkData.summary)
        }
        Taro.showToast({ title: '获取成功', icon: 'success' })
      }
    } catch (error) {
      console.error('获取链接失败:', error)
      Taro.showToast({ title: '获取失败，请重试', icon: 'none' })
    } finally {
      setFetchingLink(false)
    }
  }

  const handleSave = async () => {
    if (!title.trim()) {
      Taro.showToast({ title: '请输入标题', icon: 'none' })
      return
    }

    setSaving(true)
    try {
      const recordData = {
        title: title.trim(),
        contentType,
        content: content.trim(),
        summary: summary.trim() || undefined,
        tags: tags.length > 0 ? tags : undefined,
        relatedPapers: relatedPapers.length > 0 ? relatedPapers : undefined,
        mediaUrls: mediaUrls.length > 0 ? mediaUrls : undefined
      }

      const res = await Network.request({
        url: '/api/knowledge',
        method: 'POST',
        data: recordData
      })

      console.log('保存知识记录响应:', res.data)
      Taro.showToast({ title: '保存成功', icon: 'success' })

      setTimeout(() => {
        Taro.navigateBack()
      }, 1500)
    } catch (error) {
      console.error('保存失败:', error)
      Taro.showToast({ title: '保存失败', icon: 'none' })
    } finally {
      setSaving(false)
    }
  }

  return (
    <View className="min-h-screen bg-gray-50 pb-24">
      {/* 顶部导航 */}
      <View className="bg-white px-4 py-4 border-b border-gray-100 sticky top-0 z-10">
        <View className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={handleBack}>
            <ArrowLeft size={20} color="#374151" />
          </Button>
          <Text className="block text-lg font-semibold text-gray-900">添加知识</Text>
        </View>
      </View>

      <View className="p-4 space-y-4">
        {/* 内容类型选择 */}
        <Card>
          <CardContent className="p-4">
            <Text className="block text-sm font-medium text-gray-700 mb-3">内容类型</Text>
            <View className="flex gap-2 flex-wrap">
              <Button
                variant={contentType === 'text' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setContentType('text')}
              >
                <FileText size={16} color={contentType === 'text' ? '#fff' : '#374151'} className="mr-1" />
                文本
              </Button>
              <Button
                variant={contentType === 'image' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setContentType('image')}
              >
                <ImageIcon size={16} color={contentType === 'image' ? '#fff' : '#374151'} className="mr-1" />
                图片
              </Button>
              <Button
                variant={contentType === 'video' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setContentType('video')}
              >
                <Video size={16} color={contentType === 'video' ? '#fff' : '#374151'} className="mr-1" />
                视频
              </Button>
              <Button
                variant={contentType === 'link' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setContentType('link')}
              >
                <LinkIcon size={16} color={contentType === 'link' ? '#fff' : '#374151'} className="mr-1" />
                链接
              </Button>
            </View>
          </CardContent>
        </Card>

        {/* 标题 */}
        <Card>
          <CardContent className="p-4">
            <Text className="block text-sm font-medium text-gray-700 mb-2">标题</Text>
            <View className="bg-white rounded-xl border border-gray-200">
              <Input placeholder="为这条知识起个标题..." value={title} onInput={(e) => setTitle(e.detail.value)} />
            </View>
          </CardContent>
        </Card>

        {/* 内容输入 */}
        <Card>
          <CardContent className="p-4">
            <View className="flex items-center justify-between mb-2">
              <Text className="block text-sm font-medium text-gray-700">内容</Text>
              {contentType === 'link' && (
                <Button size="sm" variant="secondary" onClick={handleFetchLink} disabled={fetchingLink}>
                  {fetchingLink ? '获取中...' : '抓取链接'}
                </Button>
              )}
            </View>

            {contentType === 'text' && (
              <View className="bg-white rounded-xl border border-gray-200">
                <Textarea
                  placeholder="输入文本内容..."
                  value={content}
                  onInput={(e) => setContent(e.detail.value)}
                  style={{ minHeight: '120px' }}
                />
              </View>
            )}

            {contentType === 'link' && (
              <View className="bg-white rounded-xl border border-gray-200">
                <Input placeholder="粘贴链接地址..." value={content} onInput={(e) => setContent(e.detail.value)} />
              </View>
            )}

            {(contentType === 'image' || contentType === 'video') && (
              <View>
                {/* 已上传的媒体 */}
                {mediaUrls.length > 0 && (
                  <View className="flex gap-2 flex-wrap mb-3">
                    {mediaUrls.map((url, index) => (
                      <View key={index} className="relative">
                        {contentType === 'image' ? (
                          <Image src={url} className="w-20 h-20 rounded-lg object-cover bg-gray-100" mode="aspectFill" />
                        ) : (
                          <View className="w-20 h-20 rounded-lg bg-gray-100 flex items-center justify-center">
                            <Video size={24} color="#9CA3AF" />
                          </View>
                        )}
                        <View
                          className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 rounded-full flex items-center justify-center"
                          onClick={() => handleRemoveMedia(index)}
                        >
                          <X size={14} color="#fff" />
                        </View>
                      </View>
                    ))}
                  </View>
                )}

                {/* 上传按钮 */}
                {mediaUrls.length < 9 && (
                  <View
                    className="w-full h-24 rounded-xl border-2 border-dashed border-gray-300 flex flex-col items-center justify-center"
                    onClick={handleSelectMedia}
                  >
                    {uploading ? (
                      <Text className="block text-sm text-gray-500">上传中...</Text>
                    ) : (
                      <>
                        <Upload size={24} color="#9CA3AF" />
                        <Text className="block text-sm text-gray-500 mt-1">
                          点击上传{contentType === 'image' ? '图片' : '视频'}
                        </Text>
                      </>
                    )}
                  </View>
                )}
              </View>
            )}
          </CardContent>
        </Card>

        {/* 知识梗概 */}
        <Card>
          <CardContent className="p-4">
            <Text className="block text-sm font-medium text-gray-700 mb-2">知识梗概</Text>
            <View className="bg-white rounded-xl border border-gray-200">
              <Textarea
                placeholder="简要总结这条知识的要点..."
                value={summary}
                onInput={(e) => setSummary(e.detail.value)}
                style={{ minHeight: '80px' }}
              />
            </View>
          </CardContent>
        </Card>

        {/* 标签 */}
        <Card>
          <CardContent className="p-4">
            <Text className="block text-sm font-medium text-gray-700 mb-2">标签</Text>
            <View className="flex gap-2 mb-3">
              <View className="flex-1 bg-white rounded-xl border border-gray-200">
                <Input
                  placeholder="输入标签后回车添加"
                  value={tagInput}
                  onInput={(e) => setTagInput(e.detail.value)}
                  onConfirm={handleAddTag}
                />
              </View>
              <Button onClick={handleAddTag} disabled={!tagInput.trim()}>
                添加
              </Button>
            </View>
            {tags.length > 0 && (
              <View className="flex gap-2 flex-wrap">
                {tags.map((tag) => (
                  <Badge
                    key={tag}
                    variant="secondary"
                    className="cursor-pointer"
                    onClick={() => handleRemoveTag(tag)}
                  >
                    {tag} <X size={12} color="#6B7280" className="ml-1" />
                  </Badge>
                ))}
              </View>
            )}
          </CardContent>
        </Card>

        {/* 关联论文 */}
        <Card>
          <CardContent className="p-4">
            <Text className="block text-sm font-medium text-gray-700 mb-2">关联论文</Text>
            <View className="flex gap-2 mb-3">
              <View className="flex-1 bg-white rounded-xl border border-gray-200">
                <Input
                  placeholder="输入论文标题或链接"
                  value={paperInput}
                  onInput={(e) => setPaperInput(e.detail.value)}
                  onConfirm={handleAddPaper}
                />
              </View>
              <Button onClick={handleAddPaper} disabled={!paperInput.trim()}>
                添加
              </Button>
            </View>
            {relatedPapers.length > 0 && (
              <View className="space-y-2">
                {relatedPapers.map((paper, index) => (
                  <View key={index} className="flex items-center gap-2 bg-gray-50 rounded-lg px-3 py-2">
                    <LinkIcon size={14} color="#9CA3AF" className="shrink-0" />
                    <Text className="block text-sm text-gray-700 flex-1 line-clamp-1">{paper}</Text>
                    <X size={14} color="#9CA3AF" className="shrink-0 cursor-pointer" onClick={() => handleRemovePaper(paper)} />
                  </View>
                ))}
              </View>
            )}
          </CardContent>
        </Card>
      </View>

      {/* 底部保存按钮 */}
      <View
        style={{
          position: 'fixed',
          bottom: 0,
          left: 0,
          right: 0,
          padding: '12px',
          backgroundColor: '#fff',
          borderTop: '1px solid #e5e5e5',
          zIndex: 100
        }}
      >
        <Button className="w-full" onClick={handleSave} disabled={saving}>
          {saving ? '保存中...' : '保存知识'}
        </Button>
      </View>
    </View>
  )
}
