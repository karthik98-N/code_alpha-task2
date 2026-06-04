import { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { useStore } from './store/useStore';
import ChatbotUI from './pages/ChatbotUI';
import Dashboard from './pages/Dashboard';
import Login from './pages/Login';
import Layout from './components/Layout';

function App() {
  const { theme } = useStore();

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  return (
    <Router>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/" element={<Layout />}>
          <Route index element={<ChatbotUI />} />
          <Route path="admin" element={<Dashboard />} />
        </Route>
      </Routes>
    </Router>
  );
}

export default App;
