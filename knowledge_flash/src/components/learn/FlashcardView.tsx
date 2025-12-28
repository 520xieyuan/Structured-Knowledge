import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';

interface FlashcardViewProps {
    front: string;
    back: string;
    isFlipped: boolean;
    onFlip: () => void;
}

export function FlashcardView({ front, back, isFlipped, onFlip }: FlashcardViewProps) {
    const { t } = useTranslation();

    return (
        <div className="w-full h-[400px] perspective-1000 cursor-pointer" onClick={onFlip}>
            <motion.div
                className="relative w-full h-full text-center transition-all duration-500 transform-style-3d"
                initial={false}
                animate={{ rotateY: isFlipped ? 180 : 0 }}
                transition={{ duration: 0.6, type: "spring", stiffness: 260, damping: 20 }}
                style={{ transformStyle: 'preserve-3d' }}
            >
                {/* Front Face */}
                <div className="absolute w-full h-full backface-hidden bg-white border border-gray-200 rounded-2xl shadow-lg p-8 flex flex-col items-center justify-center">
                    <span className="text-sm font-semibold text-indigo-500 uppercase tracking-wider mb-4">{t('flashcard.question')}</span>
                    <h2 className="text-2xl font-bold text-gray-900 leading-relaxed">{front}</h2>
                    <p className="absolute bottom-6 text-xs text-gray-400">{t('flashcard.tapToFlip')}</p>
                </div>

                {/* Back Face */}
                <div
                    className="absolute w-full h-full backface-hidden bg-indigo-50 border border-indigo-100 rounded-2xl shadow-lg p-8 flex flex-col items-center justify-center"
                    style={{ transform: 'rotateY(180deg)' }}
                >
                    <span className="text-sm font-semibold text-indigo-500 uppercase tracking-wider mb-4">{t('flashcard.answer')}</span>
                    <p className="text-xl text-gray-800 leading-relaxed text-left w-full">{back}</p>
                </div>
            </motion.div>
        </div>
    );
}
