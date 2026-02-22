/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { CardData, Suit, Rank, GameState, GameStatus } from './types';
import { Card } from './components/Card';
import { Trophy, RotateCcw, Info, User, Cpu, ChevronRight } from 'lucide-react';

const SUITS: Suit[] = ['hearts', 'diamonds', 'clubs', 'spades'];
const RANKS: Rank[] = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

const createDeck = (): CardData[] => {
  const deck: CardData[] = [];
  SUITS.forEach((suit) => {
    RANKS.forEach((rank) => {
      deck.push({ id: `${rank}-${suit}`, suit, rank });
    });
  });
  return deck.sort(() => Math.random() - 0.5);
};

export default function App() {
  const [gameState, setGameState] = useState<GameState>({
    deck: [],
    discardPile: [],
    playerHand: [],
    aiHand: [],
    currentTurn: 'player',
    status: 'dealing',
    winner: null,
    activeSuit: null,
  });

  const [showRules, setShowRules] = useState(false);

  // Initialize game
  const initGame = useCallback(() => {
    const fullDeck = createDeck();
    const playerHand = fullDeck.splice(0, 8);
    const aiHand = fullDeck.splice(0, 8);
    
    // Find a starting card that is not an 8
    let startIndex = 0;
    while (fullDeck[startIndex].rank === '8') {
      startIndex++;
    }
    const discardPile = [fullDeck.splice(startIndex, 1)[0]];
    
    setGameState({
      deck: fullDeck,
      discardPile,
      playerHand,
      aiHand,
      currentTurn: 'player',
      status: 'playing',
      winner: null,
      activeSuit: discardPile[0].suit,
    });
  }, []);

  useEffect(() => {
    initGame();
  }, [initGame]);

  const topDiscard = gameState.discardPile.length > 0 
    ? gameState.discardPile[gameState.discardPile.length - 1] 
    : null;

  const isCardPlayable = useCallback((card: CardData) => {
    if (gameState.status !== 'playing' || gameState.currentTurn !== 'player' || !topDiscard) return false;
    if (card.rank === '8') return true;
    return card.suit === gameState.activeSuit || card.rank === topDiscard.rank;
  }, [gameState.status, gameState.currentTurn, gameState.activeSuit, topDiscard]);

  const handlePlayCard = (card: CardData, isPlayer: boolean) => {
    const handKey = isPlayer ? 'playerHand' : 'aiHand';
    const nextTurn = isPlayer ? 'ai' : 'player';

    setGameState((prev) => {
      const newHand = prev[handKey].filter((c) => c.id !== card.id);
      const newDiscard = [...prev.discardPile, card];
      const hasWon = newHand.length === 0;

      if (hasWon) {
        return {
          ...prev,
          [handKey]: newHand,
          discardPile: newDiscard,
          status: 'game_over',
          winner: isPlayer ? 'player' : 'ai',
        };
      }

      if (card.rank === '8') {
        return {
          ...prev,
          [handKey]: newHand,
          discardPile: newDiscard,
          status: isPlayer ? 'selecting_suit' : 'playing',
          activeSuit: isPlayer ? prev.activeSuit : SUITS[Math.floor(Math.random() * 4)], // AI picks random suit
          currentTurn: isPlayer ? 'player' : 'player', // Wait for player to select suit, or AI finishes turn
        };
      }

      return {
        ...prev,
        [handKey]: newHand,
        discardPile: newDiscard,
        activeSuit: card.suit,
        currentTurn: nextTurn,
      };
    });
  };

  const handleDrawCard = (isPlayer: boolean) => {
    if (gameState.deck.length === 0) {
      // Skip turn if deck empty
      setGameState(prev => ({ ...prev, currentTurn: isPlayer ? 'ai' : 'player' }));
      return;
    }

    setGameState((prev) => {
      const newDeck = [...prev.deck];
      const drawnCard = newDeck.pop()!;
      const handKey = isPlayer ? 'playerHand' : 'aiHand';
      const newHand = [...prev[handKey], drawnCard];
      
      return {
        ...prev,
        deck: newDeck,
        [handKey]: newHand,
        // In Crazy 8s, drawing often ends your turn if you can't play the drawn card, 
        // but some rules allow playing it immediately. Let's simplify: draw and switch turn.
        currentTurn: isPlayer ? 'ai' : 'player',
      };
    });
  };

  const handleSuitSelect = (suit: Suit) => {
    setGameState((prev) => ({
      ...prev,
      activeSuit: suit,
      status: 'playing',
      currentTurn: 'ai',
    }));
  };

  // AI Logic
  useEffect(() => {
    if (gameState.currentTurn === 'ai' && gameState.status === 'playing' && !gameState.winner && topDiscard) {
      const timer = setTimeout(() => {
        const playableCard = gameState.aiHand.find(
          (c) => c.rank === '8' || c.suit === gameState.activeSuit || c.rank === topDiscard.rank
        );

        if (playableCard) {
          handlePlayCard(playableCard, false);
        } else {
          handleDrawCard(false);
        }
      }, 1500);
      return () => clearTimeout(timer);
    }
  }, [gameState.currentTurn, gameState.status, gameState.aiHand, gameState.activeSuit, topDiscard, gameState.winner]);

  if (gameState.status === 'dealing' && gameState.discardPile.length === 0) {
    return (
      <div className="min-h-screen bg-[#1a472a] flex items-center justify-center">
        <motion.div 
          animate={{ rotate: 360 }}
          transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
          className="w-12 h-12 border-4 border-white/20 border-t-white rounded-full"
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#1a472a] text-white font-sans overflow-hidden flex flex-col">
      {/* Header */}
      <header className="p-4 flex justify-between items-center bg-black/20 backdrop-blur-sm border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-yellow-500 rounded-lg flex items-center justify-center shadow-lg">
            <span className="text-2xl font-black text-black">8</span>
          </div>
          <h1 className="text-xl font-bold tracking-tight">袁典的超级8点</h1>
        </div>
        <div className="flex gap-2">
          <button 
            onClick={() => setShowRules(true)}
            className="p-2 hover:bg-white/10 rounded-full transition-colors"
          >
            <Info size={24} />
          </button>
          <button 
            onClick={initGame}
            className="p-2 hover:bg-white/10 rounded-full transition-colors"
          >
            <RotateCcw size={24} />
          </button>
        </div>
      </header>

      {/* Main Game Area */}
      <main className="flex-1 relative flex flex-col items-center justify-between p-4 max-w-6xl mx-auto w-full">
        
        {/* AI Hand */}
        <div className="w-full flex flex-col items-center gap-2">
          <div className="flex items-center gap-2 text-white/60 text-sm font-medium uppercase tracking-widest">
            <Cpu size={16} />
            <span>电脑对手 ({gameState.aiHand.length})</span>
          </div>
          <div className="flex justify-center -space-x-12 sm:-space-x-16 h-32 items-center">
            {gameState.aiHand.map((card, i) => (
              <Card key={card.id} card={card} isFaceUp={false} className="scale-75 sm:scale-90 origin-bottom" />
            ))}
          </div>
        </div>

        {/* Center Table */}
        <div className="flex flex-col sm:flex-row items-center gap-8 sm:gap-16 my-8">
          {/* Draw Pile */}
          <div className="flex flex-col items-center gap-2">
            <div 
              onClick={() => gameState.currentTurn === 'player' && handleDrawCard(true)}
              className={`relative cursor-pointer group ${gameState.currentTurn !== 'player' ? 'opacity-50 pointer-events-none' : ''}`}
            >
              {gameState.deck.length > 0 ? (
                <>
                  <div className="absolute inset-0 bg-black/20 rounded-lg translate-x-2 translate-y-2" />
                  <Card card={gameState.deck[0]} isFaceUp={false} className="group-hover:-translate-y-1 transition-transform" />
                  <div className="absolute -top-3 -right-3 bg-yellow-500 text-black text-xs font-bold px-2 py-1 rounded-full shadow-lg">
                    {gameState.deck.length}
                  </div>
                </>
              ) : (
                <div className="w-24 h-36 border-2 border-dashed border-white/20 rounded-lg flex items-center justify-center text-white/20">
                  Empty
                </div>
              )}
            </div>
            <span className="text-xs font-bold uppercase tracking-tighter text-white/40">摸牌堆</span>
          </div>

          {/* Discard Pile */}
          <div className="flex flex-col items-center gap-2">
            <div className="relative">
               <AnimatePresence mode="popLayout">
                {topDiscard && (
                  <Card 
                    key={topDiscard.id} 
                    card={topDiscard} 
                    className="shadow-2xl"
                  />
                )}
               </AnimatePresence>
               {gameState.activeSuit && topDiscard?.rank === '8' && (
                 <div className="absolute -right-14 sm:-right-16 top-1/2 -translate-y-1/2 bg-white text-black p-2 rounded-2xl shadow-2xl border border-black/5 flex flex-col items-center justify-center min-w-[56px] animate-in fade-in zoom-in duration-300">
                   <span className="text-[9px] font-black uppercase tracking-tighter opacity-40 leading-none mb-1">新花色</span>
                   <span className={`text-3xl leading-none ${gameState.activeSuit === 'hearts' || gameState.activeSuit === 'diamonds' ? 'text-red-600' : 'text-zinc-900'}`}>
                     {gameState.activeSuit === 'hearts' ? '♥' : gameState.activeSuit === 'diamonds' ? '♦' : gameState.activeSuit === 'clubs' ? '♣' : '♠'}
                   </span>
                 </div>
               )}
            </div>
            <span className="text-xs font-bold uppercase tracking-tighter text-white/40">弃牌堆</span>
          </div>

          {/* Current Status Indicator */}
          <div className="hidden lg:flex flex-col gap-4 bg-black/20 p-6 rounded-2xl border border-white/10 w-48">
             <div className="space-y-1">
                <p className="text-[10px] uppercase font-bold text-white/40">当前花色</p>
                <p className="text-xl font-bold capitalize flex items-center gap-2">
                  {gameState.activeSuit === 'hearts' ? '红心' : gameState.activeSuit === 'diamonds' ? '方块' : gameState.activeSuit === 'clubs' ? '梅花' : '黑桃'}
                  <span className={gameState.activeSuit === 'hearts' || gameState.activeSuit === 'diamonds' ? 'text-red-500' : 'text-white'}>
                    {gameState.activeSuit === 'hearts' ? '♥' : gameState.activeSuit === 'diamonds' ? '♦' : gameState.activeSuit === 'clubs' ? '♣' : '♠'}
                  </span>
                </p>
             </div>
             <div className="space-y-1">
                <p className="text-[10px] uppercase font-bold text-white/40">回合</p>
                <p className="text-lg font-bold flex items-center gap-2">
                  {gameState.currentTurn === 'player' ? <User size={18} /> : <Cpu size={18} />}
                  {gameState.currentTurn === 'player' ? '你的回合' : '电脑思考中...'}
                </p>
             </div>
          </div>
        </div>

        {/* Player Hand */}
        <div className="w-full flex flex-col items-center gap-4">
          <div className="flex items-center gap-2 text-white/60 text-sm font-medium uppercase tracking-widest">
            <User size={16} />
            <span>你的手牌 ({gameState.playerHand.length})</span>
          </div>
          <div className="flex justify-center -space-x-8 sm:-space-x-12 h-40 items-end pb-4 overflow-x-auto w-full px-4 no-scrollbar">
            {gameState.playerHand.map((card) => (
              <Card 
                key={card.id} 
                card={card} 
                isPlayable={isCardPlayable(card)}
                onClick={() => handlePlayCard(card, true)}
                className="hover:z-10 transition-all"
              />
            ))}
          </div>
        </div>
      </main>

      {/* Suit Selection Modal */}
      <AnimatePresence>
        {gameState.status === 'selecting_suit' && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/40 backdrop-blur-[2px] z-50 flex items-center justify-center p-4 pb-48"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              className="bg-zinc-900 border border-white/20 p-6 rounded-3xl max-w-sm w-full text-center shadow-2xl"
            >
              <h2 className="text-2xl font-black mb-1 italic text-yellow-400">超级 8 点!</h2>
              <p className="text-white/80 mb-6 text-sm">请选择新的花色：</p>
              <div className="grid grid-cols-2 gap-3">
                {SUITS.map((suit) => (
                  <button
                    key={suit}
                    onClick={() => handleSuitSelect(suit)}
                    className="flex flex-col items-center gap-1 p-3 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 transition-all group"
                  >
                    <span className={`text-3xl ${suit === 'hearts' || suit === 'diamonds' ? 'text-red-500' : 'text-white'}`}>
                      {suit === 'hearts' ? '♥' : suit === 'diamonds' ? '♦' : suit === 'clubs' ? '♣' : '♠'}
                    </span>
                    <span className="text-[10px] font-bold uppercase tracking-widest opacity-40 group-hover:opacity-100">
                      {suit === 'hearts' ? '红心' : suit === 'diamonds' ? '方块' : suit === 'clubs' ? '梅花' : '黑桃'}
                    </span>
                  </button>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Game Over Modal */}
      <AnimatePresence>
        {gameState.status === 'game_over' && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/90 backdrop-blur-xl z-50 flex items-center justify-center p-4"
          >
            <motion.div 
              initial={{ scale: 0.8, rotate: -5 }}
              animate={{ scale: 1, rotate: 0 }}
              className="bg-white text-black p-10 rounded-[2rem] max-w-md w-full text-center shadow-[0_0_50px_rgba(255,255,255,0.2)]"
            >
              <div className="w-20 h-20 bg-yellow-400 rounded-full flex items-center justify-center mx-auto mb-6 shadow-xl">
                <Trophy size={40} className="text-black" />
              </div>
              <h2 className="text-4xl font-black mb-2 uppercase tracking-tighter">
                {gameState.winner === 'player' ? '获胜!' : '失败!'}
              </h2>
              <p className="text-zinc-500 mb-8 font-medium">
                {gameState.winner === 'player' 
                  ? "你已经清空了所有手牌。打得漂亮！" 
                  : "电脑这次赢了。要再来一局吗？"}
              </p>
              <button
                onClick={initGame}
                className="w-full py-4 bg-black text-white rounded-2xl font-bold flex items-center justify-center gap-2 hover:scale-105 transition-transform"
              >
                <RotateCcw size={20} />
                重新开始
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Rules Modal */}
      <AnimatePresence>
        {showRules && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setShowRules(false)}
          >
            <motion.div 
              initial={{ x: 100, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              className="bg-zinc-900 border border-white/10 p-8 rounded-3xl max-w-md w-full shadow-2xl"
              onClick={e => e.stopPropagation()}
            >
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold">游戏规则</h2>
                <button onClick={() => setShowRules(false)} className="text-white/40 hover:text-white">✕</button>
              </div>
              <div className="space-y-4 text-white/70 text-sm leading-relaxed">
                <div className="flex gap-3">
                  <div className="w-6 h-6 rounded-full bg-white/10 flex items-center justify-center text-[10px] font-bold shrink-0">01</div>
                  <p>打出的牌必须与弃牌堆顶部的牌<span className="text-white font-bold">花色</span>或<span className="text-white font-bold">点数</span>一致。</p>
                </div>
                <div className="flex gap-3">
                  <div className="w-6 h-6 rounded-full bg-white/10 flex items-center justify-center text-[10px] font-bold shrink-0">02</div>
                  <p><span className="text-yellow-500 font-bold">数字 8 是万能牌！</span> 你可以在任何时候打出它并改变当前花色。</p>
                </div>
                <div className="flex gap-3">
                  <div className="w-6 h-6 rounded-full bg-white/10 flex items-center justify-center text-[10px] font-bold shrink-0">03</div>
                  <p>如果你无牌可出，必须从<span className="text-white font-bold">摸牌堆</span>摸一张牌。</p>
                </div>
                <div className="flex gap-3">
                  <div className="w-6 h-6 rounded-full bg-white/10 flex items-center justify-center text-[10px] font-bold shrink-0">04</div>
                  <p>第一个清空手牌的玩家<span className="text-green-400 font-bold">获胜</span>！</p>
                </div>
              </div>
              <button
                onClick={() => setShowRules(false)}
                className="w-full mt-8 py-3 bg-white text-black rounded-xl font-bold hover:bg-zinc-200 transition-colors"
              >
                我知道了
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mobile Turn Indicator */}
      <div className="lg:hidden fixed bottom-4 right-4 z-40">
        <div className={`
          flex items-center gap-2 px-4 py-2 rounded-full shadow-lg border backdrop-blur-md
          ${gameState.currentTurn === 'player' ? 'bg-yellow-500 text-black border-yellow-400' : 'bg-black/40 text-white border-white/10'}
        `}>
          {gameState.currentTurn === 'player' ? <User size={16} /> : <Cpu size={16} />}
          <span className="text-xs font-black uppercase tracking-widest">
            {gameState.currentTurn === 'player' ? '你的回合' : '电脑回合'}
          </span>
        </div>
      </div>
    </div>
  );
}
