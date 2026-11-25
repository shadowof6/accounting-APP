/**
 * React 应用入口 — 把 React 组件挂载到 HTML 页面
 *
 * ReactDOM.createRoot 找到 index.html 里的 <div id="root">，
 * 然后把整个 App 组件渲染进去。StrictMode 是开发辅助工具，
 * 会额外检查潜在问题（如过时的 API），只在开发模式生效。
 */
import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)