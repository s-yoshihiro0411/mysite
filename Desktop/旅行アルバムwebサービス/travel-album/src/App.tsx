import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { ToastProvider } from './components/ui/Toast';
import HomePage from './pages/HomePage';
import PageEditPage from './pages/PageEditPage';
import TemplateSelectPage from './pages/TemplateSelectPage';
import ViewModePage from './pages/ViewModePage';
import TemplateEditorPage from './pages/TemplateEditorPage';

function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/album/:albumId/edit" element={<PageEditPage />} />
          <Route path="/album/:albumId/template" element={<TemplateSelectPage />} />
          <Route path="/album/:albumId/view" element={<ViewModePage />} />
          {/* Template editor */}
          <Route path="/editor/template/:templateId" element={<TemplateEditorPage />} />
          {/* Legacy routes */}
          <Route path="/album/:albumId" element={<PageEditPage />} />
        </Routes>
      </ToastProvider>
    </BrowserRouter>
  );
}

export default App;
