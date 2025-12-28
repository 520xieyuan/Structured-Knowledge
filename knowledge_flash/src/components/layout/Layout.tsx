import type { ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { BookOpen, Layers, PlusCircle, Settings, BarChart3 } from 'lucide-react';
import { cn } from '../../lib/utils';

interface LayoutProps {
    children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
    const location = useLocation();
    const path = location.pathname;

    const navItems = [
        { icon: Layers, label: '卡组', href: '/' },
        { icon: PlusCircle, label: '创建', href: '/create' },
        { icon: BarChart3, label: '统计', href: '/stats' },
        { icon: Settings, label: '设置', href: '/settings' },
    ];

    return (
        <div className="flex flex-col min-h-screen bg-gray-50 text-gray-900 font-sans">
            {/* Mobile-first Header */}
            <header className="sticky top-0 z-10 bg-white border-b border-gray-200 px-4 py-3 flex items-center justify-between shadow-sm">
                <div className="flex items-center gap-2 text-indigo-600">
                    <BookOpen className="w-6 h-6" />
                    <h1 className="text-xl font-bold tracking-tight">Knowledge Flash</h1>
                </div>
            </header>

            {/* Main Content */}
            <main className="flex-1 p-4 pb-20 max-w-md mx-auto w-full">
                {children}
            </main>

            {/* Bottom Navigation (Mobile) */}
            <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 px-6 py-2 flex justify-between items-center z-20 shadow-[0_-1px_3px_rgba(0,0,0,0.05)]">
                {navItems.map((item) => {
                    const isActive = path === item.href;
                    return (
                        <Link
                            key={item.label}
                            to={item.href}
                            className={cn(
                                "flex flex-col items-center gap-1 transition-colors",
                                isActive ? "text-indigo-600" : "text-gray-400 hover:text-gray-600"
                            )}
                        >
                            <item.icon className={cn("w-6 h-6", isActive && "fill-current/10")} />
                            <span className="text-[10px] font-medium">{item.label}</span>
                        </Link>
                    );
                })}
            </nav>
        </div>
    );
}
