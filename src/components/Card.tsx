import React from 'react';
import { motion } from 'motion/react';
import { CardData, Suit } from '../types';

interface CardProps {
  card: CardData;
  isFaceUp?: boolean;
  onClick?: () => void;
  isPlayable?: boolean;
  className?: string;
}

const suitSymbols: Record<Suit, string> = {
  hearts: '♥',
  diamonds: '♦',
  clubs: '♣',
  spades: '♠',
};

const suitColors: Record<Suit, string> = {
  hearts: 'text-red-600',
  diamonds: 'text-red-600',
  clubs: 'text-zinc-900',
  spades: 'text-zinc-900',
};

export const Card: React.FC<CardProps> = ({ card, isFaceUp = true, onClick, isPlayable = false, className = '' }) => {
  return (
    <motion.div
      layout
      initial={{ scale: 0.8, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      whileHover={isPlayable ? { y: -20, scale: 1.05 } : {}}
      onClick={isPlayable ? onClick : undefined}
      className={`
        relative w-20 h-28 sm:w-24 sm:h-36 rounded-lg shadow-lg border-2 
        ${isFaceUp ? 'bg-white' : 'bg-indigo-800'} 
        ${isPlayable ? 'cursor-pointer border-yellow-400 ring-4 ring-yellow-400/20' : 'border-zinc-200'}
        flex flex-col justify-between p-2 select-none
        ${className}
      `}
    >
      {isFaceUp ? (
        <>
          <div className={`text-lg sm:text-xl font-bold ${suitColors[card.suit]}`}>
            <div>{card.rank}</div>
            <div className="text-sm sm:text-base leading-none">{suitSymbols[card.suit]}</div>
          </div>
          <div className={`text-3xl sm:text-4xl self-center ${suitColors[card.suit]}`}>
            {suitSymbols[card.suit]}
          </div>
          <div className={`text-lg sm:text-xl font-bold rotate-180 self-end ${suitColors[card.suit]}`}>
            <div>{card.rank}</div>
            <div className="text-sm sm:text-base leading-none">{suitSymbols[card.suit]}</div>
          </div>
        </>
      ) : (
        <div className="w-full h-full border-2 border-white/20 rounded flex items-center justify-center">
          <div className="w-12 h-12 border-4 border-white/10 rounded-full flex items-center justify-center">
             <div className="w-6 h-6 bg-white/10 rounded-full" />
          </div>
        </div>
      )}
    </motion.div>
  );
};
