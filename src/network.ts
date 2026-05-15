import Taro from '@tarojs/taro'

/**
 * 网络请求模块
 * 封装 Taro.request、Taro.uploadFile、Taro.downloadFile，自动添加项目域名前缀
 * 如果请求的 url 以 http:// 或 https:// 开头，则不会添加域名前缀
 *
 * IMPORTANT: 项目已经全局注入 PROJECT_DOMAIN
 * IMPORTANT: 除非你需要添加全局参数，如给所有请求加上 header，否则不能修改此文件
 */

// 进度回调类型
type ProgressCallback = (progress: number) => void

export namespace Network {
    const createUrl = (url: string): string => {
        if (url.startsWith('http://') || url.startsWith('https://')) {
            return url
        }
        return `${PROJECT_DOMAIN}${url}`
    }

    export const request: typeof Taro.request = option => {
        return Taro.request({
            ...option,
            url: createUrl(option.url),
        })
    }

    // 支持进度回调的 uploadFile
    export const uploadFile = (
        option: Parameters<typeof Taro.uploadFile>[0],
        onProgress?: ProgressCallback
    ): ReturnType<typeof Taro.uploadFile> => {
        const task = Taro.uploadFile({
            ...option,
            url: createUrl(option.url),
        })
        
        // 如果提供了进度回调，监听上传进度
        if (onProgress) {
            task.onProgressUpdate((res) => {
                onProgress(res.progress)
            })
        }
        
        return task
    }

    export const downloadFile: typeof Taro.downloadFile = option => {
        return Taro.downloadFile({
            ...option,
            url: createUrl(option.url),
        })
    }
}
