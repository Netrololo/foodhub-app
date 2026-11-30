import React, { useState, useEffect } from 'react';
import { X, Users, Check, AlertTriangle } from 'lucide-react';
import { useCart } from '../context/CartContext';

interface Modifier {
  id: string;
  name: string;
  price: number;
  isDefault: boolean;
}

interface DishData {
  dishId: number;
  restaurantId?: number;
  name: string;
  description?: string;
  imageUrl?: string;
  basePrice: number;
  calories?: number;
  proteins?: number;
  fats?: number;
  carbs?: number;
  allergens?: string[];
  modifiers: Modifier[];
}

interface Props {
  dishId: number;
  onClose: () => void;
  onAdded: (dishName: string) => void;
}

export const DishConstructor: React.FC<Props> = ({ dishId, onClose, onAdded }) => {
  const [dish, setDish] = useState<DishData | null>(null);
  const [selectedModifiers, setSelectedModifiers] = useState<string[]>([]);
  const [participantName, setParticipantName] = useState('');
  const [loading, setLoading] = useState<boolean>(true);
  const { addToCart, isGroupCart } = useCart();

  useEffect(() => {
    const apiUrl = import.meta.env.VITE_API_URL ?? '/api';
    fetch(`${apiUrl}/dish/${dishId}/modifiers`)
      .then((res) => res.json())
      .then((data) => {
        setDish(data);
        const defaultIds = (data.modifiers || [])
          .filter((m: Modifier) => m.isDefault)
          .map((m: Modifier) => m.id);
        setSelectedModifiers(defaultIds);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [dishId]);

  const toggleModifier = (id: string) => {
    setSelectedModifiers((prev) =>
      prev.includes(id) ? prev.filter((mId) => mId !== id) : [...prev, id]
    );
  };

  const calculateTotalPrice = (): number => {
    if (!dish) return 0;
    let total = dish.basePrice;
    dish.modifiers.forEach((mod) => {
      if (selectedModifiers.includes(mod.id) && !mod.isDefault) {
        total += mod.price;
      }
    });
    return total;
  };

  const handleAdd = () => {
    if (!dish) return;
    const chosenNames = dish.modifiers
      .filter((m) => selectedModifiers.includes(m.id))
      .map((m) => m.name);

    addToCart({
      dishId: dish.dishId,
      restaurantId: dish.restaurantId || 1,
      name: dish.name,
      imageUrl: dish.imageUrl,
      modifiers: chosenNames,
      unitPrice: calculateTotalPrice(),
      participantName: isGroupCart && participantName.trim() ? participantName.trim() : undefined,
    });

    onAdded(dish.name);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="relative w-full max-w-md bg-[#141416] text-white rounded-2xl border border-zinc-800 shadow-2xl overflow-hidden">
        <button
          onClick={onClose}
          aria-label="Закрыть окно"
          className="absolute top-3.5 right-3.5 z-10 p-2 rounded-full bg-zinc-900/90 text-zinc-400 hover:text-white hover:bg-zinc-800 transition cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {loading || !dish ? (
          <div className="p-8 min-h-[360px] flex items-center justify-center text-zinc-400">
            Загрузка параметров блюда...
          </div>
        ) : (
          <div>
            {dish.imageUrl && (
              <div className="h-44 w-full overflow-hidden bg-zinc-900">
                <img src={dish.imageUrl} alt={dish.name} className="w-full h-full object-cover" />
              </div>
            )}

            <div className="p-6">
              <h2 className="text-emerald-400 text-2xl font-bold">{dish.name}</h2>
              {dish.description && (
                <p className="text-zinc-400 text-sm mt-1.5 leading-relaxed">{dish.description}</p>
              )}

              {dish.calories != null && (
                <div className="grid grid-cols-4 gap-2 my-4 p-2.5 rounded-xl bg-zinc-900/90 border border-zinc-800 text-center">
                  <div>
                    <span className="text-xs text-zinc-400 block">Ккал</span>
                    <span className="text-sm font-bold text-white">{dish.calories}</span>
                  </div>
                  <div>
                    <span className="text-xs text-zinc-400 block">Белки</span>
                    <span className="text-sm font-bold text-white">{dish.proteins ?? 0} г</span>
                  </div>
                  <div>
                    <span className="text-xs text-zinc-400 block">Жиры</span>
                    <span className="text-sm font-bold text-white">{dish.fats ?? 0} г</span>
                  </div>
                  <div>
                    <span className="text-xs text-zinc-400 block">Углеводы</span>
                    <span className="text-sm font-bold text-white">{dish.carbs ?? 0} г</span>
                  </div>
                </div>
              )}

              {dish.allergens && dish.allergens.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 mb-4">
                  <span className="inline-flex items-center gap-1 text-xs text-amber-400">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    Аллергены:
                  </span>
                  {dish.allergens.map((a) => (
                    <span key={a} className="text-[11px] px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-300 border border-amber-500/25">
                      {a}
                    </span>
                  ))}
                </div>
              )}

              {dish.modifiers.length > 0 && (
                <div className="my-4">
                  <h3 className="border-b border-zinc-800 pb-2 mb-3 text-zinc-300 text-sm font-medium">
                    Настройка ингредиентов:
                  </h3>

                  <div className="space-y-3 max-h-36 overflow-y-auto pr-1">
                    {dish.modifiers.map((mod) => (
                      <div key={mod.id} className="flex justify-between items-center">
                        <label className="cursor-pointer flex items-center gap-2.5 text-sm select-none">
                          <input
                            type="checkbox"
                            checked={selectedModifiers.includes(mod.id)}
                            onChange={() => toggleModifier(mod.id)}
                            className="w-4 h-4 accent-emerald-500 cursor-pointer"
                          />
                          <span>
                            {mod.name}{' '}
                            {mod.isDefault && <span className="text-xs text-zinc-400">(базовый)</span>}
                          </span>
                        </label>
                        <span className="text-emerald-400 font-semibold text-sm">
                          {mod.price > 0 ? `+${mod.price} ₽` : '0 ₽'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {isGroupCart && (
                <div className="mt-3 p-3 rounded-xl bg-zinc-900 border border-zinc-800">
                  <label className="flex items-center gap-1.5 text-xs text-zinc-400 mb-1.5">
                    <Users className="w-3.5 h-3.5 text-emerald-400" />
                    Имя участника совместного заказа:
                  </label>
                  <input
                    type="text"
                    value={participantName}
                    onChange={(e) => setParticipantName(e.target.value)}
                    placeholder="Например: Данил или Алексей"
                    className="w-full px-3 py-1.5 text-sm bg-zinc-950 border border-zinc-800 rounded-lg text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
              )}

              <div className="flex justify-between items-center mt-5 pt-4 border-t border-zinc-800">
                <div>
                  <span className="text-xs text-zinc-400 block">Итоговая стоимость:</span>
                  <p className="text-2xl font-bold">{calculateTotalPrice()} ₽</p>
                </div>

                <button
                  onClick={handleAdd}
                  className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 active:scale-[0.98] text-white font-medium px-6 py-3 rounded-xl transition cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  В корзину
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
