import { useEffect, useState } from 'react';
import { BrowserRouter } from 'react-router-dom';
import { ConfigProvider, Spin } from 'antd';
import { AppRoutes } from './routes/AppRoutes';
import { useAuthStore } from './store/authStore';

function App() {
  const [loading, setLoading] = useState(true);
  const refresh = useAuthStore((state) => state.refresh);

  useEffect(() => {
    // Attempt silent refresh on app load via centralized store
    refresh({
      successCallback: () => setLoading(false),
      errorCallback: () => {
        console.log('No valid session found, starting unauthenticated.');
        setLoading(false);
      },
    });
  }, [refresh]);

  if (loading) {
    return (
      <div className="flex h-screen w-full items-center justify-center">
        <Spin size="large" />
      </div>
    );
  }

  return (
    <ConfigProvider
      theme={{
        token: {
          colorPrimary: '#1677ff',
        },
      }}
    >
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </ConfigProvider>
  );
}

export default App;
