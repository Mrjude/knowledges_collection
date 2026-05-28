export default typeof definePageConfig === 'function'
  ? definePageConfig({
      navigationBarTitleText: '阅读',
    })
  : {
      navigationBarTitleText: '阅读',
    }
