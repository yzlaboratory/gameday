import { Outlet } from "react-router-dom";
import Header from "./Header";
import { useTabTracking } from "../utilities/tabTracking";
import "../styles/public.css";

export default function Layout() {
  useTabTracking();
  return (
    <div className="public-shell flex min-h-screen flex-col">
      <a href="#main-content" className="skip-link cs-focus">
        Zum Inhalt springen
      </a>
      <Header />
      <main
        id="main-content"
        tabIndex={-1}
        className="flex min-h-0 flex-1 flex-col"
      >
        <Outlet />
      </main>
    </div>
  );
}
