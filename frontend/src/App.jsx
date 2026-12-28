import { useEffect, useState } from "react";
import "./App.css";
import { useBusiness } from "./context/useBusiness";

import AuthScreen from "./components/AuthScreen";
import Sidebar from "./components/Sidebar";
import Header from "./components/Header";
import GlobalOverlays from "./components/GlobalOverlays";
import Dashboard from "./components/Dashboard";
import CustomerList from "./components/CustomerList";
import ProjectList from "./components/ProjectList";
import TaskList from "./components/TaskList";
import CalendarView from "./components/CalendarView";
import IncomeExpense from "./components/IncomeExpense";
import Invoices from "./components/Invoices";
import CreatorCampaigns from "./components/CreatorCampaigns";
import Reports from "./components/Reports";
import SettingsAudit from "./components/SettingsAudit";

const VALID_PAGES = new Set([
  "dashboard",
  "customers",
  "projects",
  "tasks",
  "calendar",
  "finance",
  "invoices",
  "campaigns",
  "reports",
  "settings"
]);

function getInitialPage() {
  const hash = window.location.hash.replace(/^#/, "");
  return VALID_PAGES.has(hash) ? hash : "dashboard";
}

function App() {
  const { currentUser } = useBusiness();
  const [activePage, setActivePage] = useState(getInitialPage);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    function handleHashChange() {
      setActivePage(getInitialPage());
    }
    function handleShortcut(e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen(prev => !prev);
      }
    }
    window.addEventListener("hashchange", handleHashChange);
    window.addEventListener("keydown", handleShortcut);
    return () => {
      window.removeEventListener("hashchange", handleHashChange);
      window.removeEventListener("keydown", handleShortcut);
    };
  }, []);

  if (!currentUser) {
    return <AuthScreen />;
  }

  function navigateTo(page) {
    if (!VALID_PAGES.has(page)) return;
    setActivePage(page);
    if (window.location.hash !== `#${page}`) {
      window.location.hash = page;
    }
  }

  function renderPage() {
    switch (activePage) {
      case "customers":
        return <CustomerList />;
      case "projects":
        return <ProjectList />;
      case "tasks":
        return <TaskList />;
      case "calendar":
        return <CalendarView onNavigate={navigateTo} />;
      case "finance":
        return <IncomeExpense />;
      case "invoices":
        return <Invoices />;
      case "campaigns":
        return <CreatorCampaigns />;
      case "reports":
        return <Reports />;
      case "settings":
        return <SettingsAudit />;
      case "dashboard":
      default:
        return <Dashboard onNavigate={navigateTo} />;
    }
  }

  return (
    <div className="app-layout">
      <Sidebar
        activePage={activePage}
        onNavigate={navigateTo}
        isOpen={menuOpen}
        onClose={() => setMenuOpen(false)}
      />

      <main className="main-content">
        <Header
          activePage={activePage}
          onToggleMenu={() => setMenuOpen(prev => !prev)}
          onNavigate={navigateTo}
          onOpenSearch={() => setSearchOpen(true)}
        />

        <section className="dashboard-content">{renderPage()}</section>
      </main>

      <GlobalOverlays
        searchOpen={searchOpen}
        onCloseSearch={() => setSearchOpen(false)}
        onNavigate={navigateTo}
      />
    </div>
  );
}

export default App;
