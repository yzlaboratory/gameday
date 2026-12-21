import { Outlet } from "react-router-dom";
import Header from "./Header";
import { useTabTracking } from "../utilities/tabTracking";
import "../styles/public.css";

export default function Layout() {
  useTabTracking();
  return (
    <div className="public-shell flex min-h-screen flex-col">
      <Header />
      <Outlet />
    </div>
  );
}
