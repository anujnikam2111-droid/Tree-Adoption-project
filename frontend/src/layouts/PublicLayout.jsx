import { Outlet } from 'react-router-dom';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { PersonaSwitcher } from './components/PersonaSwitcher';

export const PublicLayout = () => {
  return (
    <div className="min-h-screen flex flex-col bg-warm-50 text-charcoal-900 selection:bg-forest-100 selection:text-forest-800">
      <Navbar />
      <a href="#public-main-content" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:rounded-md focus:bg-white focus:px-3 focus:py-2 focus:text-sm focus:font-semibold focus:text-forest-800">
        Skip to main content
      </a>
      <main id="public-main-content" tabIndex="-1" className="min-w-0 flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Outlet />
      </main>
      <Footer />
      <PersonaSwitcher />
    </div>
  );
};
