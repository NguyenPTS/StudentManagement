import { ReactNode, useState } from "react";
import { Outlet } from "react-router-dom";
import { Drawer } from "antd";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import Header from "./Header";
import Sidebar from "./Sidebar";

interface LayoutProps {
  children?: ReactNode;
  showSidebar?: boolean;
  role?: "admin" | "teacher" | "student";
}

const Layout = ({ children, showSidebar = true, role }: LayoutProps) => {
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const resolvedRole: "admin" | "teacher" | "student" =
    role || user?.role || "teacher";

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 transition-colors duration-200">
      <Header
        onToggleTheme={toggleTheme}
        theme={theme}
        onToggleMobileMenu={() => setIsMobileMenuOpen((prev) => !prev)}
        sidebarCollapsed={sidebarCollapsed}
        onToggleSidebar={() => setSidebarCollapsed((prev) => !prev)}
      />

      <div className="flex pt-16">
        {showSidebar && (
          <>
            <aside
              style={{ width: sidebarCollapsed ? 80 : 244 }}
              className="hidden md:block fixed top-16 left-0 h-[calc(100vh-4rem)] bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 transition-all duration-200 z-30"
            >
              <Sidebar role={resolvedRole} collapsed={sidebarCollapsed} />
            </aside>

            <Drawer
              placement="left"
              open={isMobileMenuOpen}
              onClose={() => setIsMobileMenuOpen(false)}
              width={256}
              styles={{ body: { padding: 0 } }}
              className="md:hidden"
            >
              <Sidebar role={resolvedRole} collapsed={false} />
            </Drawer>
          </>
        )}

        <main
          className={`flex-1 min-w-0 transition-all duration-200 ${
            showSidebar ? (sidebarCollapsed ? "md:ml-20" : "md:ml-[244px]") : ""
          }`}
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
            {children ?? <Outlet />}
          </div>
        </main>
      </div>
    </div>
  );
};

export default Layout;
