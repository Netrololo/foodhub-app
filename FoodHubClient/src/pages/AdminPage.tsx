import React, { useState, useEffect } from 'react';
import { Plus, Trash2, ShieldAlert, Utensils, ClipboardList, TrendingUp, ShoppingBag, EyeOff, Eye, Download, QrCode, Tag, Store, Pencil, Search } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface Dish {
  id: number;
  restaurantId: number;
  name: string;
  basePrice: number;
  category: string;
  description: string;
  isInStopList: boolean;
}

interface OrderRow {
  id: string;
  shortNumber: string;
  status: string;
  totalAmount: number;
  comment?: string;
}

interface PromoItem {
  id: number;
  code: string;
  discountPercent: number;
}

interface RestaurantItem {
  id: number;
  name: string;
  deliveryRadiusKm: number;
  isOpen: boolean;
}

interface NewModifier {
  name: string;
  priceDelta: number;
}

export const AdminPage: React.FC = () => {
  const { isAdmin, token } = useAuth();
  const [tab, setTab] = useState<'dishes' | 'orders' | 'promo'>('dishes');
  const [dishes, setDishes] = useState<Dish[]>([]);
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [promos, setPromos] = useState<PromoItem[]>([]);
  const [restaurants, setRestaurants] = useState<RestaurantItem[]>([]);
  const [qrOrder, setQrOrder] = useState<OrderRow | null>(null);

    const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState('ALL');

  const handleClearCancelled = async () => {
    const res = await fetch(`${apiUrl}/orders/cancelled`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) fetchAll();
  };

  const filteredOrders = orders.filter((o) => {
    if (orderStatusFilter !== 'ALL' && o.status !== orderStatusFilter) return false;
    if (orderSearch.trim()) {
      const q = orderSearch.trim().toLowerCase();
      return o.shortNumber.toLowerCase().includes(q) || (o.comment || '').toLowerCase().includes(q);
    }
    return true;
  });


    const [editingDish, setEditingDish] = useState<Dish | null>(null);

  const handleUpdateDish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDish) return;
    const res = await fetch(`${apiUrl}/dish/${editingDish.id}`, {
      method: 'PUT',
      headers: authHeaders,
      body: JSON.stringify({
        name: editingDish.name,
        basePrice: Number(editingDish.basePrice),
        category: editingDish.category,
        description: editingDish.description,
        imageUrl: '',
        restaurantId: editingDish.restaurantId || 1,
      }),
    });
    if (res.ok) {
      setEditingDish(null);
      fetchAll();
    }
  };


  const [name, setName] = useState('');
  const [restaurantId, setRestaurantId] = useState('1');
  const [basePrice, setBasePrice] = useState('490');
  const [category, setCategory] = useState('Бургеры');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('/images/burger.jpg');
  const [modName, setModName] = useState('');
  const [modPrice, setModPrice] = useState('50');
  const [newModifiers, setNewModifiers] = useState<NewModifier[]>([]);

  const [newPromoCode, setNewPromoCode] = useState('');
  const [newPromoDiscount, setNewPromoDiscount] = useState('15');

  const apiUrl = import.meta.env.VITE_API_URL ?? '/api';
  const authHeaders = { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` };

  const fetchAll = () => {
    fetch(`${apiUrl}/dish?includeStopList=true`).then((r) => r.json()).then((d) => setDishes(Array.isArray(d) ? d : []));
    fetch(`${apiUrl}/orders`).then((r) => r.json()).then((o) => setOrders(Array.isArray(o) ? o : []));
    fetch(`${apiUrl}/restaurants`).then((r) => r.json()).then((r) => setRestaurants(Array.isArray(r) ? r : []));
    fetch(`${apiUrl}/promocodes`, { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.json())
      .then((p) => setPromos(Array.isArray(p) ? p : []));
  };

  useEffect(() => {
    if (isAdmin) fetchAll();
  }, [isAdmin]);

  if (!isAdmin) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center space-y-3">
        <ShieldAlert className="w-12 h-12 text-amber-400 mx-auto" />
        <h1 className="text-xl font-bold text-white">Доступ только для администраторов</h1>
        <p className="text-sm text-zinc-400">Войдите под учётной записью <strong>admin@foodhub.ru</strong>.</p>
      </div>
    );
  }

  const totalRevenue = orders.filter((o) => o.status !== 'Cancelled').reduce((sum, o) => sum + o.totalAmount, 0);
  const activeOrdersCount = orders.filter((o) => o.status === 'Created' || o.status === 'Cooking').length;
  const stopListCount = dishes.filter((d) => d.isInStopList).length;

  const handleAddModifier = () => {
    if (!modName.trim()) return;
    setNewModifiers((prev) => [...prev, { name: modName.trim(), priceDelta: Number(modPrice) || 0 }]);
    setModName('');
    setModPrice('50');
  };

  const handleCreateDish = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch(`${apiUrl}/dish`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        name, basePrice: Number(basePrice), category, description, imageUrl,
        restaurantId: Number(restaurantId) || 1,
        modifiers: newModifiers.map((m) => ({ name: m.name, priceDelta: m.priceDelta, isRemoval: false })),
      }),
    });
    if (res.ok) {
      setName('');
      setDescription('');
      setNewModifiers([]);
      fetchAll();
    }
  };

  const handleToggleStopList = async (id: number) => {
    await fetch(`${apiUrl}/dish/${id}/stoplist`, { method: 'PATCH', headers: { Authorization: `Bearer ${token}` } });
    fetchAll();
  };

  const handleDeleteDish = async (id: number) => {
    await fetch(`${apiUrl}/dish/${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
    fetchAll();
  };

  const handleStatusChange = async (orderId: string, newStatus: string) => {
    await fetch(`${apiUrl}/orders/${orderId}/status`, { method: 'PATCH', headers: authHeaders, body: JSON.stringify({ status: newStatus }) });
    fetchAll();
  };

  const handleCreatePromo = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch(`${apiUrl}/promocodes`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ code: newPromoCode, discountPercent: Number(newPromoDiscount) }),
    });
    if (res.ok) {
      setNewPromoCode('');
      fetchAll();
    }
  };

  const handleDeletePromo = async (id: number) => {
    await fetch(`${apiUrl}/promocodes/${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
    fetchAll();
  };

  const handleToggleRestaurant = async (id: number) => {
    await fetch(`${apiUrl}/restaurants/${id}/toggle`, { method: 'PATCH', headers: { Authorization: `Bearer ${token}` } });
    fetchAll();
  };

  const exportOrdersCsv = () => {
    const header = 'Номер заказа;Сумма (руб);Статус;Детали доставки\n';
    const rows = filteredOrders.map((o) => `${o.shortNumber};${o.totalAmount};${o.status};"${(o.comment || '').replace(/"/g, '""')}"`).join('\n');
    const blob = new Blob(['\uFEFF' + header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'foodhub-orders.csv';
    a.click();
    URL.revokeObjectURL(url);
  };
  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-6">
      <div className="flex flex-wrap justify-between items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Панель администратора FoodHub</h1>
          <p className="text-sm text-zinc-400 mt-1">Аналитика, меню, заказы, промокоды и рестораны</p>
        </div>

        <div className="flex flex-wrap gap-2 bg-zinc-900 p-1 rounded-xl border border-zinc-800">
          <button onClick={() => setTab('dishes')} className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition cursor-pointer ${tab === 'dishes' ? 'bg-emerald-600 text-white' : 'text-zinc-400 hover:text-white'}`}>
            <Utensils className="w-4 h-4" />
            Меню ({dishes.length})
          </button>
          <button onClick={() => setTab('orders')} className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition cursor-pointer ${tab === 'orders' ? 'bg-emerald-600 text-white' : 'text-zinc-400 hover:text-white'}`}>
            <ClipboardList className="w-4 h-4" />
            Заказы ({orders.length})
          </button>
          <button onClick={() => setTab('promo')} className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition cursor-pointer ${tab === 'promo' ? 'bg-emerald-600 text-white' : 'text-zinc-400 hover:text-white'}`}>
            <Tag className="w-4 h-4" />
            Акции и Рестораны
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-[#141416] border border-zinc-800 rounded-2xl p-5 flex items-center gap-4">
          <div className="p-3 rounded-xl bg-emerald-500/15 text-emerald-400"><TrendingUp className="w-6 h-6" /></div>
          <div><span className="text-xs text-zinc-400 block">Общая выручка</span><span className="text-2xl font-bold text-white">{totalRevenue} ₽</span></div>
        </div>
        <div className="bg-[#141416] border border-zinc-800 rounded-2xl p-5 flex items-center gap-4">
          <div className="p-3 rounded-xl bg-amber-500/15 text-amber-400"><ShoppingBag className="w-6 h-6" /></div>
          <div><span className="text-xs text-zinc-400 block">Заказов (в работе: {activeOrdersCount})</span><span className="text-2xl font-bold text-white">{orders.length}</span></div>
        </div>
        <div className="bg-[#141416] border border-zinc-800 rounded-2xl p-5 flex items-center gap-4">
          <div className="p-3 rounded-xl bg-sky-500/15 text-sky-400"><Utensils className="w-6 h-6" /></div>
          <div><span className="text-xs text-zinc-400 block">В меню (стоп-лист: {stopListCount})</span><span className="text-2xl font-bold text-white">{dishes.length} поз.</span></div>
        </div>
      </div>

            <div className="bg-[#141416] border border-zinc-800 rounded-2xl p-5 space-y-3">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">Распределение меню по категориям:</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {['Бургеры', 'Пицца', 'Закуски', 'Напитки'].map((cat) => {
            const count = dishes.filter((d) => d.category === cat).length;
            const percent = dishes.length > 0 ? Math.round((count / dishes.length) * 100) : 0;
            return (
              <div key={cat} className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-zinc-200 font-medium">{cat}</span>
                  <span className="text-zinc-400">{count} ({percent}%)</span>
                </div>
                <div className="h-2 rounded-full bg-zinc-800 overflow-hidden">
                  <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${percent}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>


      {tab === 'dishes' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form onSubmit={handleCreateDish} className="bg-[#141416] border border-zinc-800 rounded-2xl p-5 space-y-4 h-fit">
            <h2 className="font-bold text-lg text-white">Добавить новое блюдо</h2>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Ресторан</label>
              <select value={restaurantId} onChange={(e) => setRestaurantId(e.target.value)} className="w-full px-3 py-2 text-sm bg-zinc-900 border border-zinc-800 rounded-xl text-white">
                {restaurants.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Название блюда</label>
              <input required type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Трюфельный бургер" className="w-full px-3 py-2 text-sm bg-zinc-900 border border-zinc-800 rounded-xl text-white" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Цена (₽)</label>
                <input required type="number" value={basePrice} onChange={(e) => setBasePrice(e.target.value)} className="w-full px-3 py-2 text-sm bg-zinc-900 border border-zinc-800 rounded-xl text-white" />
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Категория</label>
                <select value={category} onChange={(e) => setCategory(e.target.value)} className="w-full px-3 py-2 text-sm bg-zinc-900 border border-zinc-800 rounded-xl text-white">
                  <option>Бургеры</option><option>Пицца</option><option>Закуски</option><option>Напитки</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Описание</label>
              <textarea required rows={2} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Краткий состав..." className="w-full px-3 py-2 text-sm bg-zinc-900 border border-zinc-800 rounded-xl text-white" />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Путь к изображению</label>
              <input type="text" value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} className="w-full px-3 py-2 text-sm bg-zinc-900 border border-zinc-800 rounded-xl text-white" />
            </div>
            <div className="p-3 rounded-xl bg-zinc-900/90 border border-zinc-800 space-y-2">
              <span className="block text-xs text-zinc-400">Опции кастомизации:</span>
              <div className="flex gap-2">
                <input type="text" value={modName} onChange={(e) => setModName(e.target.value)} placeholder="Двойной сыр" className="flex-1 px-2.5 py-1.5 text-xs bg-zinc-950 border border-zinc-800 rounded-lg text-white" />
                <input type="number" value={modPrice} onChange={(e) => setModPrice(e.target.value)} className="w-16 px-2 py-1.5 text-xs bg-zinc-950 border border-zinc-800 rounded-lg text-white" />
                <button type="button" onClick={handleAddModifier} className="px-2.5 py-1.5 bg-zinc-800 hover:bg-zinc-700 rounded-lg text-xs cursor-pointer">+</button>
              </div>
              {newModifiers.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {newModifiers.map((m, idx) => <span key={idx} className="text-[11px] px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300">{m.name} (+{m.priceDelta} ₽)</span>)}
                </div>
              )}
            </div>
            <button type="submit" className="w-full flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white font-medium py-2.5 rounded-xl transition cursor-pointer">
              <Plus className="w-4 h-4" /> Добавить в каталог
            </button>
          </form>

          <div className="lg:col-span-2 bg-[#141416] border border-zinc-800 rounded-2xl overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-zinc-900 text-zinc-400 border-b border-zinc-800">
                <tr><th className="p-4">Название</th><th className="p-4">Категория</th><th className="p-4">Цена</th><th className="p-4">Наличие</th><th className="p-4 text-right">Действия</th></tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/80">
                {dishes.map((d) => (
                  <tr key={d.id} className="hover:bg-zinc-900/40">
                    <td className="p-4 font-medium text-white">{d.name}</td>
                    <td className="p-4 text-zinc-300">{d.category}</td>
                    <td className="p-4 text-emerald-400 font-semibold">{d.basePrice} ₽</td>
                    <td className="p-4">
                      <button onClick={() => handleToggleStopList(d.id)} className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium cursor-pointer ${d.isInStopList ? 'bg-rose-500/15 text-rose-300 border border-rose-500/30' : 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'}`}>
                        {d.isInStopList ? <><EyeOff className="w-3.5 h-3.5" /> Стоп-лист</> : <><Eye className="w-3.5 h-3.5" /> В продаже</>}
                      </button>
                    </td>
                    <td className="p-4 text-right">
                      <div className="inline-flex items-center justify-end gap-1">
                        <button
                          onClick={() => setEditingDish(d)}
                          title="Редактировать"
                          className="p-2 text-zinc-400 hover:text-amber-400 rounded-lg hover:bg-zinc-800 transition cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteDish(d.id)}
                          title="Удалить"
                          className="p-2 text-zinc-400 hover:text-rose-400 rounded-lg hover:bg-zinc-800 transition cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : tab === 'orders' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap justify-between items-center gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                  placeholder="Поиск по номеру или клиенту..."
                  className="pl-9 pr-3 py-2 text-xs bg-zinc-900 border border-zinc-800 rounded-xl text-white w-56"
                />
              </div>
              <select
                value={orderStatusFilter}
                onChange={(e) => setOrderStatusFilter(e.target.value)}
                className="px-3 py-2 text-xs bg-zinc-900 border border-zinc-800 rounded-xl text-white"
              >
                <option value="ALL">Все статусы</option>
                <option value="Created">Принят</option>
                <option value="Cooking">Готовится</option>
                <option value="Delivering">В пути</option>
                <option value="Delivered">Доставлен</option>
                <option value="Cancelled">Отменён</option>
              </select>
            </div>

            <div className="flex gap-2">
              {orders.some((o) => o.status === 'Cancelled') && (
                <button onClick={handleClearCancelled} className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 text-xs font-medium transition cursor-pointer">
                  <Trash2 className="w-3.5 h-3.5" /> Очистить отменённые
                </button>
              )}
              <button onClick={exportOrdersCsv} className="flex items-center gap-2 px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs text-white cursor-pointer">
                <Download className="w-4 h-4 text-emerald-400" /> Экспорт в CSV
              </button>
            </div>
          </div>
          <div className="bg-[#141416] border border-zinc-800 rounded-2xl overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-zinc-900 text-zinc-400 border-b border-zinc-800">
                <tr><th className="p-4">Номер</th><th className="p-4">Детали доставки</th><th className="p-4">Сумма</th><th className="p-4">Статус</th><th className="p-4 text-right">Чек</th></tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/80">
                {filteredOrders.map((o) => (
                  <tr key={o.id} className="hover:bg-zinc-900/40">
                    <td className="p-4 font-bold text-white">№{o.shortNumber}</td>
                    <td className="p-4 text-zinc-300 max-w-md">{o.comment}</td>
                    <td className="p-4 text-emerald-400 font-bold">{o.totalAmount} ₽</td>
                    <td className="p-4">
                      <select value={o.status} onChange={(e) => handleStatusChange(o.id, e.target.value)} className="px-3 py-1.5 rounded-lg bg-zinc-900 border border-zinc-700 text-white text-xs font-medium">
                        <option value="Created">Принят</option><option value="Cooking">Готовится</option><option value="Delivering">В пути</option><option value="Delivered">Доставлен</option><option value="Cancelled">Отменён</option>
                      </select>
                    </td>
                    <td className="p-4 text-right">
                      <button onClick={() => setQrOrder(o)} className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs text-zinc-200 cursor-pointer">
                        <QrCode className="w-3.5 h-3.5 text-emerald-400" /> QR-код
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-[#141416] border border-zinc-800 rounded-2xl p-6 space-y-4">
            <h2 className="text-lg font-bold text-white flex items-center gap-2"><Tag className="w-5 h-5 text-emerald-400" /> Промокоды</h2>
            <form onSubmit={handleCreatePromo} className="flex gap-2">
              <input required type="text" value={newPromoCode} onChange={(e) => setNewPromoCode(e.target.value)} placeholder="Код (напр. SALE15)" className="flex-1 px-3 py-2 text-sm bg-zinc-900 border border-zinc-800 rounded-xl text-white uppercase" />
              <input required type="number" min={1} max={90} value={newPromoDiscount} onChange={(e) => setNewPromoDiscount(e.target.value)} className="w-20 px-3 py-2 text-sm bg-zinc-900 border border-zinc-800 rounded-xl text-white" />
              <button type="submit" className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-sm font-medium cursor-pointer">Создать</button>
            </form>
            <div className="space-y-2">
              {promos.map((p) => (
                <div key={p.id} className="flex justify-between items-center p-3 rounded-xl bg-zinc-900 border border-zinc-800 text-sm">
                  <span><strong className="text-emerald-400">{p.code}</strong> — скидка {p.discountPercent}%</span>
                  <button onClick={() => handleDeletePromo(p.id)} className="text-zinc-500 hover:text-rose-400 cursor-pointer"><Trash2 className="w-4 h-4" /></button>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-[#141416] border border-zinc-800 rounded-2xl p-6 space-y-4">
            <h2 className="text-lg font-bold text-white flex items-center gap-2"><Store className="w-5 h-5 text-emerald-400" /> Рестораны-партнёры</h2>
            <div className="space-y-2">
              {restaurants.map((r) => (
                <div key={r.id} className="flex justify-between items-center p-3 rounded-xl bg-zinc-900 border border-zinc-800 text-sm">
                  <div>
                    <div className="font-semibold text-white">{r.name}</div>
                    <div className="text-xs text-zinc-400">Радиус доставки: {r.deliveryRadiusKm} км</div>
                  </div>
                  <button onClick={() => handleToggleRestaurant(r.id)} className={`px-3 py-1 rounded-lg text-xs font-medium cursor-pointer ${r.isOpen ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30' : 'bg-rose-500/15 text-rose-300 border border-rose-500/30'}`}>
                    {r.isOpen ? 'Открыто' : 'Закрыто'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {qrOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="bg-[#141416] border border-zinc-800 rounded-2xl p-6 max-w-xs w-full text-center space-y-4">
            <h3 className="text-lg font-bold text-white">QR-чек заказа №{qrOrder.shortNumber}</h3>
            <div className="p-4 bg-white rounded-xl inline-block">
              <QrCode className="w-32 h-32 text-zinc-950" />
            </div>
            <p className="text-xs text-zinc-400">ID: {qrOrder.id}<br />Сумма: <strong className="text-white">{qrOrder.totalAmount} ₽</strong></p>
            <button onClick={() => setQrOrder(null)} className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-sm font-medium cursor-pointer">Закрыть</button>
          </div>
        </div>
      )}

                          {editingDish && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <form onSubmit={handleUpdateDish} className="bg-[#141416] border border-zinc-800 rounded-2xl p-6 max-w-md w-full space-y-4">
            <h3 className="text-lg font-bold text-white">Редактировать блюдо #{editingDish.id}</h3>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Название</label>
              <input required type="text" value={editingDish.name} onChange={(e) => setEditingDish({ ...editingDish, name: e.target.value })} className="w-full px-3 py-2 text-sm bg-zinc-900 border border-zinc-800 rounded-xl text-white" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Цена (₽)</label>
                <input required type="number" value={editingDish.basePrice} onChange={(e) => setEditingDish({ ...editingDish, basePrice: Number(e.target.value) })} className="w-full px-3 py-2 text-sm bg-zinc-900 border border-zinc-800 rounded-xl text-white" />
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Категория</label>
                <select value={editingDish.category} onChange={(e) => setEditingDish({ ...editingDish, category: e.target.value })} className="w-full px-3 py-2 text-sm bg-zinc-900 border border-zinc-800 rounded-xl text-white">
                  <option>Бургеры</option><option>Пицца</option><option>Закуски</option><option>Напитки</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Описание</label>
              <textarea required rows={2} value={editingDish.description} onChange={(e) => setEditingDish({ ...editingDish, description: e.target.value })} className="w-full px-3 py-2 text-sm bg-zinc-900 border border-zinc-800 rounded-xl text-white" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditingDish(null)} className="px-4 py-2 rounded-xl bg-zinc-800 text-sm cursor-pointer">Отмена</button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium cursor-pointer">Сохранить</button>
            </div>
          </form>
        </div>
      )}


    </div>
  );
};
