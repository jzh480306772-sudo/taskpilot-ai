import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HomePage } from '../ui/HomePage'
import '../styles.css'

const root = document.getElementById('root')
if (!root) throw new Error('页面缺少 React 挂载节点 #root')

createRoot(root).render(
  <StrictMode>
    <HomePage />
  </StrictMode>,
)
