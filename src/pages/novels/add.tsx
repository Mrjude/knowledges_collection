import { useState, useEffect } from 'react'
import Taro from '@tarojs/taro'
import { View, Text } from '@tarojs/components'
import { ArrowLeft, Upload, FileText, X } from 'lucide-react-taro'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Network } from '@/network'

export default function NovelAddPage() {
  const [isEdit, setIsEdit] = useState(false)
  const [novelId, setNovelId] = useState('')
  const [title, setTitle] = useState('')
  const [author, setAuthor] = useState('')
  const [description, setDescription] = useState('')
  const [seriesName, setSeriesName] = useState('')
  const [selectedFile, setSelectedFile] = useState<{ name: string; path: string; size: number } | null>(null)
  const [uploading, setUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)

  const isMiniApp = Taro.getEnv() === Taro.ENV_TYPE.WEAPP || Taro.getEnv() === Taro.ENV_TYPE.TT

  useEffect(() => {
    const params = Taro.getCurrentInstance().router?.params || {}
    if (params.id) {
      setIsEdit(true)
      setNovelId(params.id)
      setTitle(decodeURIComponent(params.title || ''))
      setAuthor(decodeURIComponent(params.author || ''))
      setDescription(decodeURIComponent(params.description || ''))
      setSeriesName(decodeURIComponent(params.seriesName || ''))
    }
  }, [])

  const handleBack = () => {
    Taro.navigateBack()
  }

  const handleChooseFile = async () => {
    if (!isMiniApp) {
      Taro.showToast({ title: '请在小程序中选择文件', icon: 'none' })
      return
    }

    try {
      const res = await Taro.chooseMessageFile({
        count: 1,
        type: 'file',
        extension: ['.md', '.txt'],
      })

      if (res.tempFiles && res.tempFiles.length > 0) {
        const file = res.tempFiles[0]
        const ext = file.name.split('.').pop()?.toLowerCase()

        if (ext !== 'md' && ext !== 'txt') {
          Taro.showToast({ title: '仅支持 .md 或 .txt 文件', icon: 'none' })
          return
        }

        setSelectedFile({
          name: file.name,
          path: file.path,
          size: file.size,
        })

        // 如果标题为空，用文件名作为标题
        if (!title) {
          setTitle(file.name.replace(/\.(md|txt)$/i, ''))
        }
      }
    } catch (error) {
      console.error('选择文件失败:', error)
      Taro.showToast({ title: '选择文件失败', icon: 'none' })
    }
  }

  const handleRemoveFile = () => {
    setSelectedFile(null)
  }

  const formatFileSize = (bytes: number): string => {
    if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
    if (bytes >= 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${bytes} B`
  }

  const handleSave = async () => {
    if (isEdit) {
      // 编辑模式：只更新元数据
      if (!title.trim()) {
        Taro.showToast({ title: '请输入小说标题', icon: 'none' })
        return
      }

      setUploading(true)
      try {
        await Network.request({
          url: `/api/novel/${novelId}`,
          method: 'PUT',
          data: {
            title: title.trim(),
            author: author.trim() || '佚名',
            description: description.trim(),
            seriesName: seriesName.trim(),
          },
        })
        Taro.showToast({ title: '更新成功', icon: 'success' })
        setTimeout(() => Taro.navigateBack(), 1500)
      } catch (error) {
        console.error('更新失败:', error)
        Taro.showToast({ title: '更新失败', icon: 'none' })
      } finally {
        setUploading(false)
      }
      return
    }

    // 新建模式：需要上传文件
    if (!selectedFile) {
      Taro.showToast({ title: '请选择要导入的文件', icon: 'none' })
      return
    }
    if (!title.trim()) {
      Taro.showToast({ title: '请输入小说标题', icon: 'none' })
      return
    }

    setUploading(true)
    setUploadProgress(0)

    try {
      const uploadRes = await Network.uploadFile(
        {
          url: '/api/novel',
          filePath: selectedFile.path,
          name: 'file',
          formData: {
            title: title.trim(),
            author: author.trim() || '佚名',
            description: description.trim(),
            seriesName: seriesName.trim(),
          },
        },
        (progress) => {
          setUploadProgress(progress)
        },
      )

      const responseData =
        typeof uploadRes.data === 'string' ? JSON.parse(uploadRes.data) : uploadRes.data

      if (responseData?.code === 200) {
        Taro.showToast({ title: '导入成功', icon: 'success' })
        setTimeout(() => Taro.navigateBack(), 1500)
      } else {
        Taro.showToast({
          title: responseData?.msg || '导入失败',
          icon: 'none',
        })
      }
    } catch (error) {
      console.error('导入失败:', error)
      Taro.showToast({ title: '导入失败', icon: 'none' })
    } finally {
      setUploading(false)
      setUploadProgress(0)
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
          <Text className="block text-lg font-semibold text-gray-900">
            {isEdit ? '编辑小说' : '导入小说'}
          </Text>
        </View>
      </View>

      <View className="p-4 space-y-4">
        {/* 文件选择 - 仅新建模式 */}
        {!isEdit && (
          <Card>
            <CardContent className="p-4">
              <Text className="block text-sm font-medium text-gray-700 mb-3">选择文件</Text>

              {selectedFile ? (
                <View className="bg-blue-50 rounded-xl p-4 flex items-center gap-3">
                  <View className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                    <FileText size={20} color="#3B82F6" />
                  </View>
                  <View className="flex-1">
                    <Text className="block text-sm font-medium text-gray-900" style={{ overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis' }}>
                      {selectedFile.name}
                    </Text>
                    <Text className="block text-xs text-gray-500">
                      {formatFileSize(selectedFile.size)}
                    </Text>
                  </View>
                  <View onClick={handleRemoveFile}>
                    <X size={18} color="#9CA3AF" />
                  </View>
                </View>
              ) : (
                <View
                  className="w-full h-32 rounded-xl border-2 border-dashed border-gray-300 flex flex-col items-center justify-center cursor-pointer"
                  onClick={handleChooseFile}
                >
                  <Upload size={32} color="#9CA3AF" />
                  <Text className="block text-sm text-gray-500 mt-2">点击选择 .md 或 .txt 文件</Text>
                  <Text className="block text-xs text-gray-400 mt-1">
                    支持从微信聊天记录中选择文件
                  </Text>
                </View>
              )}
            </CardContent>
          </Card>
        )}

        {/* 小说信息 */}
        <Card>
          <CardContent className="p-4">
            <Text className="block text-sm font-medium text-gray-700 mb-3">小说信息</Text>

            <View className="space-y-4">
              <View>
                <Text className="block text-xs text-gray-500 mb-1">标题</Text>
                <View className="bg-white rounded-xl border border-gray-200">
                  <Input
                    placeholder="输入小说标题"
                    value={title}
                    onInput={(e) => setTitle(e.detail.value)}
                  />
                </View>
              </View>

              <View>
                <Text className="block text-xs text-gray-500 mb-1">作者</Text>
                <View className="bg-white rounded-xl border border-gray-200">
                  <Input
                    placeholder="输入作者名（默认：佚名）"
                    value={author}
                    onInput={(e) => setAuthor(e.detail.value)}
                  />
                </View>
              </View>

              <View>
                <Text className="block text-xs text-gray-500 mb-1">系列名</Text>
                <View className="bg-white rounded-xl border border-gray-200">
                  <Input
                    placeholder="同一系列的小说将分组显示（可选）"
                    value={seriesName}
                    onInput={(e) => setSeriesName(e.detail.value)}
                  />
                </View>
              </View>

              <View>
                <Text className="block text-xs text-gray-500 mb-1">简介</Text>
                <View className="bg-white rounded-xl border border-gray-200">
                  <Textarea
                    placeholder="输入小说简介（可选）"
                    value={description}
                    onInput={(e) => setDescription(e.detail.value)}
                    style={{ minHeight: '80px' }}
                  />
                </View>
              </View>
            </View>
          </CardContent>
        </Card>

        {/* 导入说明 */}
        {!isEdit && (
          <Card>
            <CardContent className="p-4">
              <Text className="block text-sm font-medium text-gray-700 mb-2">导入说明</Text>
              <View className="space-y-2">
                <View className="flex items-start gap-2">
                  <Badge variant="outline" className="shrink-0 text-xs">MD</Badge>
                  <Text className="block text-xs text-gray-600">
                    Markdown 文件将按 # 和 ## 标题自动分章
                  </Text>
                </View>
                <View className="flex items-start gap-2">
                  <Badge variant="outline" className="shrink-0 text-xs">TXT</Badge>
                  <Text className="block text-xs text-gray-600">
                    纯文本文件将按"第X章"格式自动分章
                  </Text>
                </View>
              </View>
            </CardContent>
          </Card>
        )}
      </View>

      {/* 上传进度 */}
      {uploading && !isEdit && (
        <View style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50 }}>
          <View className="bg-white rounded-xl p-6" style={{ width: '80%' }}>
            <Text className="block text-base font-medium text-gray-900 mb-3 text-center">正在导入</Text>
            <View className="h-2 bg-gray-200 rounded-full overflow-hidden mb-2">
              <View
                className="h-full bg-blue-500 rounded-full"
                style={{ width: `${uploadProgress}%` }}
              />
            </View>
            <Text className="block text-sm text-gray-500 text-center">{uploadProgress}%</Text>
          </View>
        </View>
      )}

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
          zIndex: 100,
        }}
      >
        <Button className="w-full" onClick={handleSave} disabled={uploading}>
          {uploading ? '导入中...' : isEdit ? '保存修改' : '开始导入'}
        </Button>
      </View>
    </View>
  )
}
