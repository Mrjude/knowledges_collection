export default typeof definePageConfig === 'function'
  ? definePageConfig({
      navigationBarTitleText: '导入小说',
    })
  : {
      navigationBarTitleText: '导入小说',
    }
