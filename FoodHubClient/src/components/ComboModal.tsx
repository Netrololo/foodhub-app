import React, { useState } from 'react';
import { X, Sparkles, Check } from 'lucide-react';
import { useCart } from '../context/CartContext';

interface Dish {
  id: number;
  restaurantId: number;
  name: string;
  basePrice: number;
  category: string;
  imageUrl: string;
}

interface Props {
  dishes: Dish[];
  onClose: () => void;
  onAdded: (msg: string) => void;
}

export const ComboModal: React.FC<Props> = ({ dishes, onClose, onAdded }) => {
  const mains = dishes.filter((d) => d.category === 'Бургеры' || d.category === 'Пицца');
  const snacks = dishes.filter((d) => d.category === 'Закуски');
  const drinks = dishes.filter((d) => d.category === 'Напитки');

  const [mainId, setMainId] = useState<number>(mains[0]?.id || 0);
  const [snackId, setSnackId] = useState<number>(snacks[0]?.id || 0);
  const [drinkId, setDrinkId] = useState<number>(drinks[0]?.id || 0);

  const { addToCart } = useCart();

  const handleAddCombo = () => {
    const main = mains.find((d) => d.id === mainId);
    const snack = snacks.find((d) => d.id === snackId);
    const drink = drinks.find((d) => d.id === drinkId);

    const parts = [main?.name, snack?.name, drink?.name].filter(Boolean) as string[];
    if (parts.length === 0) return;

    addToCart({
      dishId: main?.id || 1,
      restaurantId: 1,
      name: 'Комбо-обед FoodHub (3 блюда)',
      imageUrl: main?.imageUrl || '/images/burger.jpg',
      modifiers: parts,
      unitPrice: 590,
    });

    onAdded('Комбо-обед FoodHub за 590 ₽');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="relative w-full max-w-md bg-[#141416] text-white rounded-2xl border border-zinc-800 p-6 space-y-5 shadow-2xl">
        <button onClick={onClose} className="absolute top-4 right-4 p-2 rounded-full bg-zinc-900 text-zinc-400 hover:text-white cursor-pointer">
          <X className="w-5 h-5" />
        </button>

        <div className="space-y-1">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-400">
            <Sparkles className="w-4 h-4" /> Выгода до 35%
          </span>
          <h2 className="text-xl font-bold text-white">Конструктор Комбо за 590 ₽</h2>
          <p className="text-xs text-zinc-400">Выберите основное блюдо, закуску и напиток по фиксированной цене</p>
        </div>

        <div className="space-y-3">
          <div>
            <label className="block text-xs text-zinc-400 mb-1">1. Основное блюдо (Бургер или Пицца):</label>
            <select value={mainId} onChange={(e) => setMainId(Number(e.target.value))} className="w-full px-3 py-2 text-sm bg-zinc-900 border border-zinc-800 rounded-xl text-white">
              {mains.map((d) => <option key={d.id} value={d.id}>{d.name} (обычно {d.basePrice} ₽)</option>)}
            </select>
          </div>

          <div>
            <label className="block text-xs text-zinc-400 mb-1">2. Закуска:</label>
            <select value={snackId} onChange={(e) => setSnackId(Number(e.target.value))} className="w-full px-3 py-2 text-sm bg-zinc-900 border border-zinc-800 rounded-xl text-white">
              {snacks.map((d) => <option key={d.id} value={d.id}>{d.name} (обычно {d.basePrice} ₽)</option>)}
            </select>
          </div>

          <div>
            <label className="block text-xs text-zinc-400 mb-1">3. Напиток:</label>
            <select value={drinkId} onChange={(e) => setDrinkId(Number(e.target.value))} className="w-full px-3 py-2 text-sm bg-zinc-900 border border-zinc-800 rounded-xl text-white">
              {drinks.map((d) => <option key={d.id} value={d.id}>{d.name} (обычно {d.basePrice} ₽)</option>)}
            </select>
          </div>
        </div>

        <div className="flex justify-between items-center pt-4 border-t border-zinc-800">
          <div>
            <span className="text-xs text-zinc-400 line-through block">~900 ₽</span>
            <span className="text-2xl font-bold text-emerald-400">590 ₽</span>
          </div>
          <button onClick={handleAddCombo} className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white font-medium px-5 py-3 rounded-xl text-sm cursor-pointer">
            <Check className="w-4 h-4" /> Добавить Комбо
          </button>
        </div>
      </div>
    </div>
  );
};
