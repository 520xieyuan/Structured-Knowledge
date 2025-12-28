import { useTranslation } from 'react-i18next';
import { SRS_RATINGS, type Rating } from '../../lib/srs';

interface SRSControlsProps {
    onRate: (rating: Rating) => void;
    disabled?: boolean;
}

export function SRSControls({ onRate, disabled }: SRSControlsProps) {
    const { t } = useTranslation();

    const buttons = [
        { labelKey: 'srs.again', rating: SRS_RATINGS.AGAIN, color: 'bg-red-100 text-red-700 hover:bg-red-200 border-red-200', desc: '< 1m' },
        { labelKey: 'srs.hard', rating: SRS_RATINGS.HARD, color: 'bg-orange-100 text-orange-700 hover:bg-orange-200 border-orange-200', desc: '2d' },
        { labelKey: 'srs.good', rating: SRS_RATINGS.GOOD, color: 'bg-green-100 text-green-700 hover:bg-green-200 border-green-200', desc: '5d' },
        { labelKey: 'srs.easy', rating: SRS_RATINGS.EASY, color: 'bg-blue-100 text-blue-700 hover:bg-blue-200 border-blue-200', desc: '8d' },
    ];

    return (
        <div className="grid grid-cols-4 gap-3 w-full mt-6">
            {buttons.map((btn) => (
                <button
                    key={btn.labelKey}
                    onClick={(e) => {
                        e.stopPropagation();
                        onRate(btn.rating);
                    }}
                    disabled={disabled}
                    className={`
            flex flex-col items-center justify-center p-3 rounded-xl border transition-all active:scale-95
            ${btn.color}
            ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
          `}
                >
                    <span className="font-bold text-sm lg:text-base">{t(btn.labelKey)}</span>
                    <span className="text-[10px] opacity-75 mt-1 hidden sm:block">{btn.desc}</span>
                </button>
            ))}
        </div>
    );
}
