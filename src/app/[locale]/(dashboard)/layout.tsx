import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import SidebarNav from "./components/sidebar-nav";
import { Hexagon } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { LanguageSwitcher } from "@/components/language-switcher";
import LogoutButton from "./components/logout-button";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getServerSession(authOptions);
  const t = await getTranslations("user");

  if (!session) {
    redirect("/login");
  }

  const roleKey = `role_${session.user?.role?.toLowerCase()}` as Parameters<typeof t>[0];

  return (
    <div className="flex min-h-screen bg-[#F8FAFC] dark:bg-gray-950 font-sans selection:bg-primary/20">
      <aside className="w-[280px] flex-shrink-0 border-r border-gray-200/60 dark:border-gray-800 bg-white/80 dark:bg-gray-900/80 backdrop-blur-xl px-4 py-6 flex flex-col justify-between">
        <div className="space-y-8">
          <div className="px-4 flex items-center gap-3">
            <div className="h-8 w-8 bg-gradient-to-br from-primary to-primary/70 rounded-xl flex items-center justify-center shadow-lg shadow-primary/20">
              <Hexagon className="h-5 w-5 text-white" />
            </div>
            <h1 className="text-xl font-bold tracking-tight bg-gradient-to-br from-gray-900 to-gray-600 dark:from-white dark:to-gray-400 bg-clip-text text-transparent">
              POS
            </h1>
          </div>
          <SidebarNav role={session.user?.role} />
        </div>
        <div className="border-t pt-4">
          <div className="flex items-center gap-3 px-3 py-2 mb-2">
            <div className="h-8 w-8 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold">
              {session.user?.name?.charAt(0) || "U"}
            </div>
            <div className="flex flex-col">
              <span className="text-sm font-medium">{session.user?.name || "User"}</span>
              <span className="text-xs text-gray-500 capitalize">{t(roleKey) || session.user?.role?.toLowerCase()}</span>
            </div>
          </div>
          <LogoutButton />
        </div>
      </aside>
      <main className="flex-1 flex flex-col h-screen overflow-hidden relative">
        <header className="h-16 flex items-center justify-end px-8 border-b bg-white/50 dark:bg-gray-950/50 backdrop-blur-sm z-10">
          <LanguageSwitcher />
        </header>
        <div className="flex-1 overflow-auto p-8 relative">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-primary/5 via-transparent to-transparent pointer-events-none" />
          <div className="max-w-7xl mx-auto relative z-10">
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}
