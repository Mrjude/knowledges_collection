export default typeof definePageConfig === 'function'
  ? definePageConfig({
      navigationBarTitleText: '小说书架',
      enablePullDownRefresh: true,
      backgroundTextStyle: 'dark'
    })
  : {
      navigationBarTitleText: '小说书架',
      enablePullDownRefresh: true,
      backgroundTextStyle: 'dark'
    }
