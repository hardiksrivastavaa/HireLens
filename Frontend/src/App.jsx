import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext.jsx';
import ClerkWithRouter from './context/ClerkWithRouter.jsx';
import AppRoutes from './routes/Routes.jsx';
import ScrollToTop from './components/ScrollToTop.jsx';

export default function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <ClerkWithRouter>
        <AuthProvider>
          <AppRoutes />
          <Toaster
            position="top-right"
            toastOptions={{
              duration: 4000,
              style: {
                borderRadius: '12px',
                padding: '10px 14px',
                fontSize: '14px',
                color: '#0f172a',
                border: '1px solid #e2e8f0',
                boxShadow: '0 4px 6px -2px rgb(15 23 42 / 0.04), 0 12px 24px -6px rgb(15 23 42 / 0.1)',
              },
              success: { iconTheme: { primary: '#10b981', secondary: '#fff' } },
              error: { iconTheme: { primary: '#f43f5e', secondary: '#fff' } },
            }}
          />
        </AuthProvider>
      </ClerkWithRouter>
    </BrowserRouter>
  );
}
