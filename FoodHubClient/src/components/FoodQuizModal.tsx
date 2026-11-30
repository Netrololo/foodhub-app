import React, { useState } from 'react';
import { X, Wand2, ArrowRight } from 'lucide-react';

interface Dish {
  id: number;
  name: string;
  description: string;
  basePrice: number;
  category: string;
  imageUrl: string;
}

interface Props {
  dishes: Dish[];
  onClose: () => void;
  onSelectDish: (dishId: number) => void;
}

export const FoodQuizModal: React.FC<Props> = ({ dishes, onClose, onSelectDish }) => {
  const [hunger, setHunger] = useState<'light' | 'hearty'>('hearty');
  const [taste, setTaste] = useState<'meat' | 'cheese' | 'fresh'>('meat');

  const getRecommendation = (): Dish | undefined => {
    if (taste === 'fresh') {
      return dishes.find((d) => d.category === 'Напитки') || dishes[0];
    }
    if (hunger === 'light') {
      return dishes.find((d) => d.category === 'Закуски') || dishes[0];
    }
    if (taste === 'cheese') {
      return dishes.find((d) => d.category === 'Пицца') || dishes[0];
    }
    return dishes.find((d) => d.category === 'Бургеры') || dishes[0];
  };

  const recommended = getRecommendation();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="relative w-full max-w-md bg-[#141416] text-white rounded-2xl border border-zinc-800 p-6 space-y-5 shadow-2xl">
        <button onClick={onClose} className="absolute top-4 right-4 p-2 rounded-full bg-zinc-900 text-zinc-400 hover:text-white cursor-pointer">
          <X className="w-5 h-5" />
        </button>

        <div className="space-y-1">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
            <Wand2 className="w-4 h-4" /> Умный подбор за 5 секунд
          </span>
          <h2 className="text-xl font-bold text-white">Что бы съесть?</h2>
        </div>

        <div className="space-y-4">
          <div className="space-y-2">
            <label className="block text-xs text-zinc-400">1. Насколько вы голодны?</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setHunger('light')}
                className={`p-3 rounded-xl border text-xs font-medium cursor-pointer transition ${hunger === 'light' ? 'bg-emerald-950/40 border-emerald-500 text-white' : 'bg-zinc-900 border-zinc-800 text-zinc-400'}`}
              >
                Лёгкий перекус
              </button>
              <button
                type="button"
                onClick={() => setHunger('hearty')}
                className={`p-3 rounded-xl border text-xs font-medium cursor-pointer transition ${hunger === 'hearty' ? 'bg-emerald-950/40 border-emerald-500 text-white' : 'bg-zinc-900 border-zinc-800 text-zinc-400'}`}
              >
                Плотный обед / ужин
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xs text-zinc-400">2. Чего хочется больше?</label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setTaste('meat')}
                className={`p-2.5 rounded-xl border text-xs font-medium cursor-pointer transition ${taste === 'meat' ? 'bg-emerald-950/40 border-emerald-500 text-white' : 'bg-zinc-900 border-zinc-800 text-zinc-400'}`}
              >
                Сочного мяса
              </button>
              <button
                type="button"
                onClick={() => setTaste('cheese')}
                className={`p-2.5 rounded-xl border text-xs font-medium cursor-pointer transition ${taste === 'cheese' ? 'bg-emerald-950/40 border-emerald-500 text-white' : 'bg-zinc-900 border-zinc-800 text-zinc-400'}`}
              >
                Тянущегося сыра
              </button>
              <button
                type="button"
                onClick={() => setTaste('fresh')}
                className={`p-2.5 rounded-xl border text-xs font-medium cursor-pointer transition ${taste === 'fresh' ? 'bg-emerald-950/40 border-emerald-500 text-white' : 'bg-zinc-900 border-zinc-800 text-zinc-400'}`}
              >
                Освежиться
              </button>
            </div>
          </div>
        </div>

        {recommended && (
          <div className="p-4 rounded-2xl bg-zinc-900 border border-emerald-500/30 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <img src={recommended.imageUrl} alt={recommended.name} className="w-14 h-14 rounded-xl object-cover shrink-0" />
              <div className="min-w-0">
                <span className="text-[10px] uppercase tracking-wider text-emerald-400 font-semibold">Идеально подойдёт:</span>
                <div className="font-bold text-sm text-white truncate">{recommended.name}</div>
                <div className="text-xs text-zinc-400 font-semibold">{recommended.basePrice} ₽</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                onSelectDish(recommended.id);
              }}
              className="flex items-center gap-1 bg-emerald-600 hover:bg-emerald-500 text-white px-3.5 py-2.5 rounded-xl text-xs font-medium shrink-0 cursor-pointer"
            >
              Выбрать <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
