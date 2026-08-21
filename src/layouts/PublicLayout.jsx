import { Outlet } from 'react-router-dom';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { PersonaSwitcher } from './components/PersonaSwitcher';

export const PublicLayout = () => {
  return (
    <div className="min-h-screen flex flex-col bg-warm-50 text-charcoal-900 selection:bg-forest-100 selection:text-forest-800">
      <Navbar />
      <main className="min-w-0 flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Outlet />
      </main>
      <Footer />
      <PersonaSwitcher />
    </div>
  );
};
