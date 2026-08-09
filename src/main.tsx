import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { refreshAssets } from './data/registry'

// 启动即拉取用户自建素材（自定义场景等）。失败不阻塞首屏：内置素材照常可用，
// 组件已通过 useRegistry 订阅，拉到后自动出现。
void refreshAssets()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
