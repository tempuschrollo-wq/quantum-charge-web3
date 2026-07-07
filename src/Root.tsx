import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { App } from '@/App';
import { WhitepaperPage } from '@/pages/WhitepaperPage';

export function Root() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/whitepaper" element={<WhitepaperPage />} />
        <Route path="/*" element={<App />} />
      </Routes>
    </BrowserRouter>
  );
}
