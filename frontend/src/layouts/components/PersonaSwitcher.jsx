import { useState, useEffect } from 'react';
import { Shield, UserCheck, ChevronDown, Check } from 'lucide-react';
import { authService } from '@/services';
import { useToast } from '@/components/ui/Toast';

export const PersonaSwitcher = () => {
  const [currentUser, setCurrentUser] = useState(null);
  const [personas, setPersonas] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const { showToast } = useToast();

  useEffect(() => {
    authService.getCurrentUser().then(setCurrentUser);
    authService.getAllPersonas().then(setPersonas);
  }, []);

  const handleSelectRole = async (role) => {
    try {
      const user = await authService.switchPersona(role);
      setCurrentUser(user);
      setIsOpen(false);
      showToast({
        type: 'info',
        title: `Switched Persona: ${user.name}`,
        message: `Now viewing as ${user.role.toUpperCase()} (${user.organization || 'Individual'})`,
      });
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Persona switch failed',
        message: err.message || 'The demo persona could not be loaded.',
      });
    }
  };

  const roleBadgeColors = {
    adopter: 'bg-emerald-50 text-emerald-800 border-emerald-300',
    ngo: 'bg-teal-50 text-teal-800 border-teal-300',
    government: 'bg-indigo-50 text-indigo-800 border-indigo-300',
    corporate: 'bg-amber-50 text-amber-800 border-amber-300',
    forester: 'bg-leaf-50 text-leaf-800 border-leaf-300',
    auditor: 'bg-sky-50 text-sky-800 border-sky-300',
    admin: 'bg-red-50 text-red-800 border-red-300',
  };

  return (
    <div className="fixed bottom-4 left-4 z-50">
      <div className="relative">
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-white border border-warm-300 text-charcoal-900 hover:border-forest-400 shadow-card hover:shadow-card-hover transition-all active:scale-95 cursor-pointer"
          title="Switch Demo Persona"
        >
          <div className="p-1.5 rounded-lg bg-forest-50 border border-forest-200 text-forest-700">
            <UserCheck className="w-4 h-4" />
          </div>
          <div className="text-left text-xs">
            <div className="text-[10px] text-charcoal-500 uppercase font-mono tracking-wider font-semibold">
              Active Persona
            </div>
            <div className="font-bold text-charcoal-900">
              {currentUser?.name || 'Loading...'}
            </div>
          </div>
          <span
            className={`text-[10px] px-1.5 py-0.5 rounded-md border uppercase font-mono font-bold ${
              currentUser ? roleBadgeColors[currentUser.role] : ''
            }`}
          >
            {currentUser?.role}
          </span>
          <ChevronDown className={`w-3.5 h-3.5 text-charcoal-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
        </button>

        {isOpen && (
          <div className="absolute bottom-full mb-2 left-0 w-72 rounded-2xl bg-white border border-warm-200 shadow-modal p-2 z-50 animate-in fade-in slide-in-from-bottom-2">
            <div className="px-3 py-2 text-xs font-bold text-charcoal-600 border-b border-warm-200 uppercase tracking-wider flex items-center gap-1.5 font-mono">
              <Shield className="w-3.5 h-3.5 text-forest-700" />
              Switch Testing Persona
            </div>
            <div className="mt-1 space-y-1">
              {personas.map((p) => (
                <button
                  key={p.id}
                  onClick={() => handleSelectRole(p.role)}
                  className={`w-full flex items-center justify-between p-2.5 rounded-xl text-left text-xs transition-colors cursor-pointer ${
                    currentUser?.id === p.id
                      ? 'bg-forest-50 border border-forest-200 text-forest-900 font-semibold'
                      : 'hover:bg-warm-100 text-charcoal-800'
                  }`}
                >
                  <div>
                    <div className="font-bold flex items-center gap-2">
                      {p.name}
                      <span
                        className={`text-[9px] px-1.5 py-0.2 rounded border uppercase font-mono font-bold ${
                          roleBadgeColors[p.role]
                        }`}
                      >
                        {p.role}
                      </span>
                    </div>
                    <div className="text-[11px] text-charcoal-500 mt-0.5">
                      {p.organization || p.email}
                    </div>
                  </div>
                  {currentUser?.id === p.id && (
                    <Check className="w-4 h-4 text-forest-700 shrink-0" />
                  )}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
