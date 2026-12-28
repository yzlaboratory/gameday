import { useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Sidebar from "./shell/Sidebar";
import Topbar from "./shell/Topbar";
import { ToastProvider } from "./ui";
import "../styles/admin.css";

export default function AdminLayout() {
  const { pathname } = useLocation();
  const [navOpen, setNavOpen] = useState(false);

  useEffect(() => {
    setNavOpen(false);
  }, [pathname]);

  return (
    <ToastProvider>
      <div className="admin-shell flex min-h-screen">
        <Sidebar open={navOpen} onClose={() => setNavOpen(false)} />
        <main className="flex-1 min-w-0 relative h-screen overflow-y-auto">
          <Topbar navOpen={navOpen} onToggleNav={() => setNavOpen((v) => !v)} />
          <div key={pathname} className="page-enter">
            <Outlet />
          </div>
        </main>
      </div>
    </ToastProvider>
  );
}
