export default typeof definePageConfig === 'function'
  ? definePageConfig({ navigationBarTitleText: '知识收藏' })
  : { navigationBarTitleText: '知识收藏' }
