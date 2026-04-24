export default typeof definePageConfig === 'function'
  ? definePageConfig({ navigationBarTitleText: '添加知识' })
  : { navigationBarTitleText: '添加知识' }
