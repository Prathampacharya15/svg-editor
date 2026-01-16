import { useState } from 'react'
import reactLogo from './assets/react.svg'
import viteLogo from '/vite.svg'
import { Route,Routes } from 'react-router-dom'
import './App.css'
import PenEditor from './components/PenEditor'
import Animator from './pages/Animator'

function App() {
  const [count, setCount] = useState(0)

  return (
    <>
      <Routes>
      <Route path="/" element={<PenEditor />} />
      <Route path="/animate" element={<Animator />} />
    </Routes>
    </>
  )
}

export default App
