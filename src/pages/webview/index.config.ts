export default typeof definePageConfig === 'function'
  ? definePageConfig({
      navigationBarTitleText: '链接预览',
      navigationBarBackgroundColor: '#ffffff',
      navigationBarTextStyle: 'black'
    })
  : {
      navigationBarTitleText: '链接预览',
      navigationBarBackgroundColor: '#ffffff',
      navigationBarTextStyle: 'black'
    }
