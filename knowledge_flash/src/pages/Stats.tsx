import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Layout } from '../components/layout/Layout';
import { api } from '../lib/api';
import type { LearningStats } from '../types';
import {
    TrendingUp,
    Calendar,
    Flame,
    Target,
    BookOpen,
    Clock,
    Loader2
} from 'lucide-react';

export default function Stats() {
    const { t } = useTranslation();
    const [stats, setStats] = useState<LearningStats | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        loadStats();
    }, []);

    const loadStats = async () => {
        try {
            setIsLoading(true);
            const data = await api.getStats();
            setStats(data);
        } catch (e) {
            setError(t('stats.loadError'));
            console.error(e);
        } finally {
            setIsLoading(false);
        }
    };

    if (isLoading) {
        return (
            <Layout>
                <div className="flex items-center justify-center h-64">
                    <Loader2 className="w-8 h-8 animate-spin text-indigo-500" />
                </div>
            </Layout>
        );
    }

    if (error || !stats) {
        return (
            <Layout>
                <div className="text-center text-red-500 py-12">{error || t('stats.loadError')}</div>
            </Layout>
        );
    }

    return (
        <Layout>
            <div className="max-w-4xl mx-auto">
                {/* Header */}
                <div className="mb-8">
                    <h1 className="text-3xl font-bold text-gray-900 mb-2">{t('stats.title')}</h1>
                    <p className="text-gray-500">{t('stats.subtitle')}</p>
                </div>

                {/* Stats Grid */}
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-8">
                    {/* Today Reviewed */}
                    <StatCard
                        icon={<Calendar className="w-5 h-5" />}
                        label={t('stats.todayReviewed')}
                        value={stats.todayReviewed}
                        unit={t('stats.unit.cards')}
                        color="indigo"
                    />

                    {/* Weekly Reviewed */}
                    <StatCard
                        icon={<TrendingUp className="w-5 h-5" />}
                        label={t('stats.weeklyReviewed')}
                        value={stats.weeklyReviewed}
                        unit={t('stats.unit.cards')}
                        color="blue"
                    />

                    {/* Streak */}
                    <StatCard
                        icon={<Flame className="w-5 h-5" />}
                        label={t('stats.streak')}
                        value={stats.streak}
                        unit={t('stats.unit.days')}
                        color="orange"
                        highlight={stats.streak >= 7}
                    />

                    {/* Mastery Rate */}
                    <StatCard
                        icon={<Target className="w-5 h-5" />}
                        label={t('stats.masteryRate')}
                        value={stats.masteryRate}
                        unit="%"
                        color="green"
                    />

                    {/* Total Cards */}
                    <StatCard
                        icon={<BookOpen className="w-5 h-5" />}
                        label={t('stats.totalCards')}
                        value={stats.totalCards}
                        unit={t('stats.unit.cards')}
                        color="purple"
                    />

                    {/* Due Today */}
                    <StatCard
                        icon={<Clock className="w-5 h-5" />}
                        label={t('stats.dueToday')}
                        value={stats.dueToday}
                        unit={t('stats.unit.cards')}
                        color="rose"
                        highlight={stats.dueToday > 0}
                    />
                </div>

                {/* Streak Motivation */}
                {stats.streak > 0 && (
                    <StreakMotivation streak={stats.streak} />
                )}

                {/* Empty State */}
                {stats.totalCards === 0 && (
                    <div className="text-center py-12 bg-gray-50 rounded-2xl">
                        <BookOpen className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                        <h3 className="text-xl font-semibold text-gray-700 mb-2">{t('stats.empty.title')}</h3>
                        <p className="text-gray-500">{t('stats.empty.desc')}</p>
                    </div>
                )}
            </div>
        </Layout>
    );
}

function StreakMotivation({ streak }: { streak: number }) {
    const { t } = useTranslation();

    const getMessage = () => {
        if (streak >= 30) return t('stats.streakMessage.high');
        if (streak >= 7) return t('stats.streakMessage.medium');
        return t('stats.streakMessage.low');
    };

    return (
        <div className="bg-gradient-to-r from-orange-500 to-amber-500 rounded-2xl p-6 text-white text-center">
            <Flame className="w-12 h-12 mx-auto mb-3 animate-pulse" />
            <h3 className="text-2xl font-bold mb-1">
                🔥 {streak} {t('stats.unit.days')} {t('stats.streak')}！
            </h3>
            <p className="text-white/80">
                {getMessage()}
            </p>
        </div>
    );
}

interface StatCardProps {
    icon: React.ReactNode;
    label: string;
    value: number;
    unit: string;
    color: 'indigo' | 'blue' | 'orange' | 'green' | 'purple' | 'rose';
    highlight?: boolean;
}

function StatCard({ icon, label, value, unit, color, highlight }: StatCardProps) {
    const colorClasses = {
        indigo: 'bg-indigo-50 text-indigo-600 border-indigo-100',
        blue: 'bg-blue-50 text-blue-600 border-blue-100',
        orange: 'bg-orange-50 text-orange-600 border-orange-100',
        green: 'bg-green-50 text-green-600 border-green-100',
        purple: 'bg-purple-50 text-purple-600 border-purple-100',
        rose: 'bg-rose-50 text-rose-600 border-rose-100'
    };

    const iconColorClasses = {
        indigo: 'bg-indigo-100 text-indigo-600',
        blue: 'bg-blue-100 text-blue-600',
        orange: 'bg-orange-100 text-orange-600',
        green: 'bg-green-100 text-green-600',
        purple: 'bg-purple-100 text-purple-600',
        rose: 'bg-rose-100 text-rose-600'
    };

    return (
        <div className={`
            p-4 rounded-2xl border-2 transition-all
            ${colorClasses[color]}
            ${highlight ? 'ring-2 ring-offset-2 ring-' + color + '-300' : ''}
        `}>
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-3 ${iconColorClasses[color]}`}>
                {icon}
            </div>
            <div className="text-sm font-medium text-gray-500 mb-1">{label}</div>
            <div className="flex items-baseline gap-1">
                <span className="text-2xl font-bold text-gray-900">{value}</span>
                <span className="text-sm text-gray-400">{unit}</span>
            </div>
        </div>
    );
}
