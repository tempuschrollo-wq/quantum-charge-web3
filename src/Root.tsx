import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { App } from '@/App';
import { WhitepaperPage } from '@/pages/WhitepaperPage';

const router = createBrowserRouter([
  {
    path: '/whitepaper',
    element: <WhitepaperPage />,
  },
  {
    path: '*',
    element: <App />,
  },
]);

export function Root() {
  return <RouterProvider router={router} />;
}
