import React, { useState, useEffect } from 'react';
import { Search, SlidersHorizontal, Sparkles, CheckCircle2, Heart, ShieldCheck, Store, Star, ArrowUpDown, ArrowUp, History, Wand2 } from 'lucide-react';
import { DishConstructor } from '../components/DishConstructor';
import { ComboModal } from '../components/ComboModal';
import { FoodQuizModal } from '../components/FoodQuizModal';
import { useCart } from '../context/CartContext';

interface Restaurant {
  id: number;
  name: string;
  deliveryRadiusKm: number;
  isOpen: boolean;
  dishesCount: number;
}

interface Dish {
  id: number;
  restaurantId: number;
  name: string;
  description: string;
  basePrice: number;
  category: string;
  imageUrl: string;
  calories?: number;
  allergens?: string[];
}

interface ReviewItem {
  id: number;
  authorName: string;
  rating: number;
  comment?: string;
}

const CATEGORIES = ['Все', 'Избранное', 'Бургеры', 'Пицца', 'Закуски', 'Напитки'];

export const HomePage: React.FC = () => {
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [selectedRestaurantId, setSelectedRestaurantId] = useState<number>(0);
  const [dishes, setDishes] = useState<Dish[]>([]);
  const [selectedCategory, setSelectedCategory] = useState('Все');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'default' | 'price_asc' | 'price_desc' | 'calories_asc'>('default');
  const [allergenFreeOnly, setAllergenFreeOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [activeDishId, setActiveDishId] = useState<number | null>(null);
    const [isComboOpen, setIsComboOpen] = useState(false);

      const [isQuizOpen, setIsQuizOpen] = useState(false);

      const [recentIds, setRecentIds] = useState<number[]>(() => {
    const saved = localStorage.getItem('foodhub_recent');
    return saved ? JSON.parse(saved) : [];
  });

  const openDishConstructor = (id: number) => {
    setActiveDishId(id);
    setRecentIds((prev) => {
      const next = [id, ...prev.filter((x) => x !== id)].slice(0, 4);
      localStorage.setItem('foodhub_recent', JSON.stringify(next));
      return next;
    });
  };

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [reviewsData, setReviewsData] = useState<{ averageRating: number; reviews: ReviewItem[] }>({ averageRating: 5.0, reviews: [] });

  const { favoriteIds, toggleFavorite } = useCart();
  const apiUrl = import.meta.env.VITE_API_URL ?? '/api';

  useEffect(() => {
    fetch(`${apiUrl}/restaurants`).then((r) => r.json()).then((d) => setRestaurants(Array.isArray(d) ? d : []));
    fetch(`${apiUrl}/reviews`).then((r) => r.json()).then((d) => {
      if (d && Array.isArray(d.reviews)) setReviewsData({ averageRating: d.averageRating ?? 5.0, reviews: d.reviews });
    });
  }, []);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (selectedRestaurantId > 0) params.append('restaurantId', String(selectedRestaurantId));
    if (selectedCategory !== 'Все' && selectedCategory !== 'Избранное') params.append('category', selectedCategory);
    if (searchQuery.trim()) params.append('search', searchQuery.trim());

    fetch(`${apiUrl}/dish?${params.toString()}`)
      .then((res) => res.json())
      .then((data) => {
        setDishes(Array.isArray(data) ? data : []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [selectedRestaurantId, selectedCategory, searchQuery]);

  const displayedDishes = [...dishes]
    .filter((d) => {
      if (selectedCategory === 'Избранное' && !favoriteIds.includes(d.id)) return false;
      if (allergenFreeOnly && d.allergens && d.allergens.length > 0) return false;
      return true;
    })
    .sort((a, b) => {
      if (sortBy === 'price_asc') return a.basePrice - b.basePrice;
      if (sortBy === 'price_desc') return b.basePrice - a.basePrice;
      if (sortBy === 'calories_asc') return (a.calories ?? 9999) - (b.calories ?? 9999);
      return 0;
    });

  const showToast = (dishName: string) => {
    setToastMessage(`«${dishName}» добавлено в корзину`);
    setTimeout(() => setToastMessage(null), 3000);
  };
  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-8">
      <section className="rounded-3xl bg-gradient-to-br from-emerald-950/70 via-[#141416] to-zinc-900 border border-emerald-800/30 p-7 sm:p-10">
        <div className="max-w-2xl space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-emerald-500/15 text-emerald-300 border border-emerald-500/25">
              <Sparkles className="w-3.5 h-3.5" />
              Промокод FOOD10 — скидка 10% • Бесплатная доставка от 1000 ₽
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-amber-500/15 text-amber-300 border border-amber-500/25">
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
              {reviewsData.averageRating}
            </span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
            Соберите идеальный заказ в <span className="text-emerald-400">FoodHub</span>
          </h1>
          <p className="text-zinc-300 text-sm sm:text-base leading-relaxed">
            Выбирайте из нескольких ресторанов города, настраивайте ингредиенты каждого блюда и делите счёт в режиме совместного заказа.
          </p>
          <div className="flex flex-wrap gap-3 pt-1">
            <button
              onClick={() => setIsComboOpen(true)}
              className="inline-flex items-center gap-2 bg-amber-500 hover:bg-amber-400 text-zinc-950 font-bold px-5 py-2.5 rounded-xl text-sm transition cursor-pointer"
            >
              <Sparkles className="w-4 h-4" /> Собрать Комбо-обед за 590 ₽
            </button>
            <button
              onClick={() => setIsQuizOpen(true)}
              className="inline-flex items-center gap-2 bg-zinc-900 hover:bg-zinc-800 text-white border border-zinc-700 font-medium px-5 py-2.5 rounded-xl text-sm transition cursor-pointer"
            >
              <Wand2 className="w-4 h-4 text-emerald-400" /> Что бы съесть?
            </button>
          </div>
        </div>
      </section>

      {/* Выбор ресторана */}
      {restaurants.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-sm font-semibold text-zinc-400 flex items-center gap-2">
            <Store className="w-4 h-4 text-emerald-400" />
            Рестораны-партнёры:
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <button
              onClick={() => setSelectedRestaurantId(0)}
              className={`p-4 rounded-2xl border text-left transition cursor-pointer ${
                selectedRestaurantId === 0 ? 'bg-emerald-950/30 border-emerald-500' : 'bg-[#141416] border-zinc-800 hover:border-zinc-700'
              }`}
            >
              <div className="font-bold text-white text-sm">Все рестораны</div>
              <div className="text-xs text-zinc-400 mt-1">Единый каталог блюд</div>
            </button>

            {restaurants.map((rest) => (
              <button
                key={rest.id}
                onClick={() => setSelectedRestaurantId(rest.id)}
                className={`p-4 rounded-2xl border text-left transition cursor-pointer ${
                  selectedRestaurantId === rest.id ? 'bg-emerald-950/30 border-emerald-500' : 'bg-[#141416] border-zinc-800 hover:border-zinc-700'
                }`}
              >
                <div className="flex justify-between items-center gap-2">
                  <span className="font-bold text-white text-sm truncate">{rest.name}</span>
                  <span className={`text-[10px] px-2 py-0.5 rounded-full ${rest.isOpen ? 'bg-emerald-500/15 text-emerald-300' : 'bg-rose-500/15 text-rose-300'}`}>
                    {rest.isOpen ? 'Открыто' : 'Закрыто'}
                  </span>
                </div>
                <div className="text-xs text-zinc-400 mt-1">
                  Радиус: {rest.deliveryRadiusKm} км • Блюд: {rest.dishesCount}
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Фильтры, поиск и сортировка */}
      <section className="space-y-4">
        <div className="flex flex-col lg:flex-row justify-between items-stretch lg:items-center gap-4">
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition cursor-pointer ${
                  selectedCategory === cat ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-950/40' : 'bg-zinc-900 text-zinc-300 hover:bg-zinc-800 border border-zinc-800'
                }`}
              >
                {cat === 'Избранное' ? `Избранное (${favoriteIds.length})` : cat}
              </button>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative">
              <ArrowUpDown className="w-4 h-4 text-zinc-400 absolute left-3 top-2.5" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                className="pl-9 pr-4 py-2 text-sm bg-zinc-900 border border-zinc-800 rounded-xl text-white focus:outline-none focus:border-emerald-500"
              >
                <option value="default">По умолчанию</option>
                <option value="price_asc">Сначала дешевле</option>
                <option value="price_desc">Сначала дороже</option>
                <option value="calories_asc">Меньше калорий</option>
              </select>
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Поиск блюд..."
                className="w-full pl-10 pr-4 py-2 text-sm bg-zinc-900 border border-zinc-800 rounded-xl text-white placeholder-zinc-500 focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>
        </div>

        <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-zinc-900/80 border border-zinc-800 text-xs text-zinc-300 cursor-pointer select-none">
          <input type="checkbox" checked={allergenFreeOnly} onChange={(e) => setAllergenFreeOnly(e.target.checked)} className="w-3.5 h-3.5 accent-emerald-500" />
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <span>Только блюда без глютена, молока и других аллергенов</span>
        </label>
      </section>

            {recentIds.length > 0 && dishes.length > 0 && (
        <section className="space-y-2.5">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
            <History className="w-3.5 h-3.5 text-emerald-400" /> Вы недавно смотрели:
          </h2>
          <div className="flex gap-3 overflow-x-auto pb-1">
            {recentIds
              .map((id) => dishes.find((d) => d.id === id))
              .filter((d): d is Dish => Boolean(d))
              .map((d) => (
                <button
                  key={d.id}
                  onClick={() => openDishConstructor(d.id)}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-[#141416] hover:bg-zinc-900 border border-zinc-800 text-left shrink-0 transition cursor-pointer"
                >
                  <img src={d.imageUrl} alt={d.name} className="w-9 h-9 rounded-lg object-cover" />
                  <div>
                    <div className="text-xs font-semibold text-white">{d.name}</div>
                    <div className="text-[11px] text-emerald-400 font-bold">{d.basePrice} ₽</div>
                  </div>
                </button>
              ))}
          </div>
        </section>
      )}


      {/* Сетка блюд */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => <div key={n} className="h-80 rounded-2xl bg-zinc-900/70 border border-zinc-800 animate-pulse" />)}
        </div>
      ) : displayedDishes.length === 0 ? (
        <div className="text-center py-16 bg-zinc-900/50 rounded-2xl border border-zinc-800 text-zinc-400">
          По выбранным параметрам блюд не найдено.
        </div>
      ) : (
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {displayedDishes.map((dish, index) => { 
            const isFav = favoriteIds.includes(dish.id);
            return (
              <article key={dish.id} className="group bg-[#141416] rounded-2xl border border-zinc-800/90 overflow-hidden flex flex-col justify-between hover:border-emerald-500/40 transition shadow-lg">
                <div>
                  <div className="relative h-48 overflow-hidden bg-zinc-900">
                    <img src={dish.imageUrl} alt={dish.name} loading="lazy" className="w-full h-full object-cover group-hover:scale-105 transition duration-300" />
                    <span className="absolute top-3 left-3 px-2.5 py-1 rounded-lg text-xs font-medium bg-zinc-950/80 text-zinc-200 border border-zinc-800">
                      {dish.category}
                    </span>
                    {index === 0 && (
                      <span className="absolute bottom-3 left-3 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-amber-500 text-zinc-950 shadow">
                        Хит дня • -15%
                      </span>
                    )}
                    <button onClick={() => toggleFavorite(dish.id)} aria-label="В избранное" className="absolute top-3 right-3 p-2 rounded-full bg-zinc-950/80 hover:bg-zinc-900 border border-zinc-800 transition cursor-pointer">
                      <Heart className={`w-4 h-4 ${isFav ? 'fill-rose-500 text-rose-500' : 'text-zinc-300'}`} />
                    </button>
                  </div>
                  <div className="p-5">
                    <div className="flex justify-between items-start gap-2">
                      <h2 className="text-lg font-bold text-white group-hover:text-emerald-400 transition">{dish.name}</h2>
                      {dish.calories != null && <span className="text-xs text-zinc-400 shrink-0 mt-1">{dish.calories} ккал</span>}
                    </div>
                    <p className="text-zinc-400 text-sm mt-1.5 line-clamp-2">{dish.description || 'Фирменное блюдо от шефа'}</p>
                  </div>
                </div>
                <div className="px-5 pb-5 pt-2 flex items-center justify-between border-t border-zinc-800/60 mt-2">
                  <div>
                    <span className="text-xs text-zinc-400 block">от</span>
                    <span className="text-xl font-bold text-white">{dish.basePrice} ₽</span>
                  </div>
                  <button onClick={() => openDishConstructor(dish.id)} className="flex items-center gap-2 bg-zinc-800 hover:bg-emerald-600 text-white text-sm font-medium px-4 py-2.5 rounded-xl transition cursor-pointer">
                    <SlidersHorizontal className="w-4 h-4" />
                    Выбрать
                  </button>
                </div>
              </article>
            );
          })}
        </section>
      )}

      {/* Отзывы клиентов */}
      {reviewsData.reviews.length > 0 && (
        <section className="space-y-4 pt-4 border-t border-zinc-900">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Star className="w-5 h-5 text-amber-400 fill-amber-400" />
            Отзывы клиентов ({reviewsData.reviews.length})
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {reviewsData.reviews.slice(0, 3).map((r) => (
              <div key={r.id} className="p-4 rounded-2xl bg-[#141416] border border-zinc-800 space-y-2">
                <div className="flex justify-between items-center">
                  <span className="font-semibold text-sm text-white">{r.authorName}</span>
                  <span className="text-xs text-amber-400">{'★'.repeat(r.rating)}</span>
                </div>
                {r.comment && <p className="text-xs text-zinc-400 leading-relaxed">{r.comment}</p>}
              </div>
            ))}
          </div>
        </section>
      )}

      {activeDishId !== null && <DishConstructor dishId={activeDishId} onClose={() => setActiveDishId(null)} onAdded={showToast} />}
              {isComboOpen && <ComboModal dishes={dishes} onClose={() => setIsComboOpen(false)} onAdded={showToast} />}
                      {isQuizOpen && <FoodQuizModal dishes={dishes} onClose={() => setIsQuizOpen(false)} onSelectDish={openDishConstructor} />}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 bg-emerald-600 text-white px-4 py-3 rounded-xl shadow-2xl">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <span className="text-sm font-medium">{toastMessage}</span>
        </div>
      )}

            <button
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        aria-label="Наверх"
        className="fixed bottom-16 md:bottom-6 left-5 z-40 p-3 rounded-full bg-zinc-900/90 hover:bg-emerald-600 text-zinc-300 hover:text-white border border-zinc-800 shadow-xl transition cursor-pointer"
      >
        <ArrowUp className="w-4 h-4" />
      </button>

    </div>
  );
};
