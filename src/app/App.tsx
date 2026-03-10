import { useState, useCallback } from 'react';
import { Header } from './components/Header';
import { NavigatorPanel } from './components/NavigatorPanel';
import { MethodologySettings } from './components/MethodologySettings';
import { AdvancedSearch } from './components/AdvancedSearch';

interface Tab {
  id: string;
  label: string;
  closeable?: boolean;
  dot?: string;
  component: React.ReactNode;
}

// ── Home page content ────────────────────────────────────────────────────────

function HomePage() {
  return (
    <div className="flex-1 flex flex-col items-center justify-center bg-white gap-3">
      {/* House icon */}
      <svg width="56" height="56" viewBox="0 0 56 56" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect width="56" height="56" rx="8" fill="#f0f4ff" />
        {/* Roof */}
        <path d="M28 10L10 26H16V44H40V26H46L28 10Z" fill="#1976d2" opacity="0.15" />
        <path d="M28 12L12 27H17V43H39V27H44L28 12Z" stroke="#1976d2" strokeWidth="2" strokeLinejoin="round" fill="none" />
        {/* Door */}
        <rect x="23" y="33" width="10" height="10" rx="1" fill="#1976d2" opacity="0.3" />
        <rect x="23" y="33" width="10" height="10" rx="1" stroke="#1976d2" strokeWidth="1.5" fill="none" />
        {/* Windows */}
        <rect x="19" y="28" width="7" height="6" rx="0.5" fill="#1976d2" opacity="0.2" stroke="#1976d2" strokeWidth="1.2" />
        <rect x="30" y="28" width="7" height="6" rx="0.5" fill="#1976d2" opacity="0.2" stroke="#1976d2" strokeWidth="1.2" />
      </svg>
      <h2 className="text-lg text-gray-700" style={{ fontWeight: 600 }}>Главная страница</h2>
      <p className="text-sm text-gray-400">Добро пожаловать в SILA UNION</p>
    </div>
  );
}

// ── App ───────────────────────────────────────────────────────────────────────

export default function App() {
  const [tabs, setTabs] = useState<Tab[]>([
    {
      id: 'home',
      label: 'Главная страница',
      closeable: false,
      component: <HomePage />,
    },
    {
      id: 'methodology',
      label: 'Настройка методологии',
      closeable: true,
      dot: 'green',
      component: <MethodologySettings />,
    },
  ]);

  const [activeTab,   setActiveTab]   = useState<string>('home');
  const [navVisible,  setNavVisible]  = useState(true);
  const [navWidth,    setNavWidth]    = useState(240);

  const handleTabClose = (tabId: string) => {
    const newTabs = tabs.filter(t => t.id !== tabId);
    setTabs(newTabs);
    if (activeTab === tabId && newTabs.length > 0) {
      setActiveTab(newTabs[newTabs.length - 1].id);
    }
  };

  const handleNavigatorSelect = (nodeId: string) => {
    if (nodeId === '10-5') setActiveTab('methodology');
  };

  // Open / activate AdvancedSearch tab when user clicks "Поиск" from context menu
  const handleOpenSearch = useCallback((_nodeId: string) => {
    setTabs(prev => {
      const exists = prev.find(t => t.id === 'advanced-search');
      if (exists) return prev;
      return [...prev, {
        id: 'advanced-search',
        label: 'Расширенный поиск',
        closeable: true,
        dot: 'blue',
        component: <AdvancedSearch />,
      }];
    });
    setActiveTab('advanced-search');
  }, []);

  const activeTabData = tabs.find(t => t.id === activeTab);

  return (
    <div className="size-full flex flex-col overflow-hidden bg-gray-50">
      <Header
        tabs={tabs}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onTabClose={handleTabClose}
        onNavClose={() => setNavVisible(false)}
      />

      <div className="flex flex-1 overflow-hidden">
        {navVisible ? (
          <NavigatorPanel
            width={navWidth}
            onWidthChange={setNavWidth}
            onClose={() => setNavVisible(false)}
            onItemSelect={handleNavigatorSelect}
            onOpenSearch={handleOpenSearch}
          />
        ) : (
          <button
            onClick={() => setNavVisible(true)}
            className="flex items-center justify-center w-6 bg-white border-r border-gray-200 hover:bg-blue-50 transition-colors group flex-shrink-0"
            title="Открыть навигатор"
          >
            <span className="text-gray-400 group-hover:text-blue-600 text-xs rotate-90 select-none">▶</span>
          </button>
        )}

        <div className="flex-1 flex flex-col overflow-hidden">
          {activeTabData?.component}
        </div>
      </div>
    </div>
  );
}