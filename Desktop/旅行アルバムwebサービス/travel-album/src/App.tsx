import { BrowserRouter, Routes, Route } from 'react-router-dom';
import HomePage from './pages/HomePage';
import AlbumViewPage from './pages/AlbumViewPage';
import PageEditPage from './pages/PageEditPage';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/album/:albumId" element={<AlbumViewPage />} />
        <Route path="/album/:albumId/page/:pageId/edit" element={<PageEditPage />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
