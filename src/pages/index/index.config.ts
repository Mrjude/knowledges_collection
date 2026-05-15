export default typeof definePageConfig === 'function'
  ? definePageConfig({
      navigationBarTitleText: '知识收藏',
      enablePullDownRefresh: true,
      backgroundTextStyle: 'dark'
    })
  : {
      navigationBarTitleText: '知识收藏',
      enablePullDownRefresh: true,
      backgroundTextStyle: 'dark'
    }
