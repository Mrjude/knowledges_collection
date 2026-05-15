import { useEffect } from 'react'
import Taro from '@tarojs/taro'
import { View, Text, WebView } from '@tarojs/components'
import { ArrowLeft, ExternalLink } from 'lucide-react-taro'
import { Button } from '@/components/ui/button'

export default function WebViewPage() {
  const env = Taro.getEnv()
  const isMiniApp = env === Taro.ENV_TYPE.WEAPP || env === Taro.ENV_TYPE.TT
  
  // 获取URL参数
  let webUrl = ''
  try {
    const params = Taro.getCurrentInstance().router?.params
    webUrl = decodeURIComponent(params?.url || '')
  } catch (e) {
    console.error('解析URL失败', e)
  }

  useEffect(() => {
    if (!webUrl) {
      Taro.showToast({ title: '链接无效', icon: 'none' })
    }
  }, [])

  // 在浏览器中打开
  const handleOpenInBrowser = () => {
    if (!webUrl) return
    
    if (isMiniApp) {
      // 小程序：复制链接提示用户在浏览器打开
      Taro.setClipboardData({
        data: webUrl,
        success: () => {
          Taro.showModal({
            title: '链接已复制',
            content: '链接已复制到剪贴板，请在浏览器中打开查看',
            showCancel: false
          })
        }
      })
    } else {
      // H5：直接打开新窗口
      window.open(webUrl, '_blank')
    }
  }

  // 返回上一页
  const handleBack = () => {
    Taro.navigateBack()
  }

  if (!webUrl) {
    return (
      <View className="flex flex-col h-full items-center justify-center bg-gray-50">
        <Text className="block text-gray-500 mb-4">链接无效</Text>
        <Button onClick={handleBack}>返回</Button>
      </View>
    )
  }

  return (
    <View className="flex flex-col h-full bg-white">
      {/* 顶部操作栏 */}
      <View 
        className="flex items-center justify-between px-4 py-3 bg-white border-b border-gray-100"
        style={{ paddingTop: 'env(safe-area-inset-top)' }}
      >
        <View onClick={handleBack} className="flex items-center gap-1">
          <ArrowLeft size={20} color="#374151" />
          <Text className="block text-sm text-gray-700">返回</Text>
        </View>
        <Text className="block text-sm font-medium text-gray-900 truncate flex-1 mx-4">
          {webUrl.length > 30 ? webUrl.substring(0, 30) + '...' : webUrl}
        </Text>
        <Button variant="outline" size="sm" onClick={handleOpenInBrowser}>
          <ExternalLink size={14} color="#374151" />
        </Button>
      </View>

      {/* WebView 内容 */}
      {isMiniApp ? (
        // 小程序：使用 web-view 组件
        <WebView src={webUrl} className="flex-1" />
      ) : (
        // H5：使用 iframe
        <View className="flex-1 relative">
          <iframe 
            src={webUrl}
            style={{ 
              width: '100%', 
              height: '100%', 
              border: 'none',
              position: 'absolute',
              top: 0,
              left: 0
            }}
            title="链接内容预览"
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
          />
        </View>
      )}
    </View>
  )
}
