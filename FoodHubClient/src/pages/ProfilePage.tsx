import React, { useState, useEffect } from 'react';
import { User, MapPin, Plus, Trash2, ShoppingBag, Award, Trophy, Crown, Users, Star, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Link } from 'react-router-dom';

export const ProfilePage: React.FC = () => {
  const { user } = useAuth();
  const [addresses, setAddresses] = useState<string[]>(() => {
    const saved = localStorage.getItem('foodhub_addresses');
    return saved ? JSON.parse(saved) : ['г. Новосибирск, ул. Красный проспект, д. 25, кв. 14'];
  });
  const [newAddress, setNewAddress] = useState('');
  const [ordersStats, setOrdersStats] = useState({ count: 0, spent: 0, hasGroupOrder: false });

  useEffect(() => {
    localStorage.setItem('foodhub_addresses', JSON.stringify(addresses));
  }, [addresses]);

  useEffect(() => {
    const apiUrl = import.meta.env.VITE_API_URL ?? '/api';
    fetch(`${apiUrl}/orders`)
      .then((r) => r.json())
      .then((list) => {
        if (Array.isArray(list)) {
          const valid = list.filter((o: { status: string }) => o.status !== 'Cancelled');
          setOrdersStats({
            count: valid.length,
            spent: valid.reduce((s: number, o: { totalAmount: number }) => s + o.totalAmount, 0),
hasGroupOrder: valid.some((o: { isGroupCart?: boolean }) => Boolean(o.isGroupCart)),
          });
        }
      });
  }, []);

  if (!user) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center space-y-4">
        <p className="text-zinc-400">Войдите в аккаунт, чтобы открыть личный кабинет</p>
        <Link to="/login" className="inline-block bg-emerald-600 text-white px-5 py-2.5 rounded-xl text-sm font-medium">
          Перейти ко входу
        </Link>
      </div>
    );
  }

  const addAddress = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAddress.trim()) return;
    setAddresses((prev) => [...prev, newAddress.trim()]);
    setNewAddress('');
  };

  // Расчёт уровня лояльности
  const levelName = ordersStats.spent >= 3000 ? 'VIP-шеф' : ordersStats.spent >= 1500 ? 'Гурман' : 'Новичок';
  const cashbackPercent = ordersStats.spent >= 3000 ? 10 : ordersStats.spent >= 1500 ? 7 : 5;
  const nextTarget = ordersStats.spent >= 3000 ? 3000 : ordersStats.spent >= 1500 ? 3000 : 1500;
  const progressPercent = ordersStats.spent >= 3000 ? 100 : Math.min(100, Math.round((ordersStats.spent / nextTarget) * 100));

  const achievements = [
    { id: 'first', title: 'Первый шаг', desc: 'Оформлен первый заказ', unlocked: ordersStats.count >= 1, icon: CheckCircle2 },
    { id: 'group', title: 'Командный игрок', desc: 'Участие в совместном заказе', unlocked: ordersStats.hasGroupOrder, icon: Users },
    { id: 'regular', title: 'Постоянный гость', desc: '3 и более заказов в FoodHub', unlocked: ordersStats.count >= 3, icon: Star },
    { id: 'gourmet', title: 'Гурман FoodHub', desc: 'Сумма заказов от 1 500 ₽', unlocked: ordersStats.spent >= 1500, icon: Trophy },
  ];

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
      {/* Шапка профиля */}
      <div className="bg-[#141416] border border-zinc-800 rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-emerald-600/20 text-emerald-400 flex items-center justify-center">
            <User className="w-7 h-7" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">{user.name}</h1>
            <p className="text-sm text-zinc-400">{user.email} • Роль: {user.role}</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <div className="px-4 py-2.5 rounded-xl bg-zinc-900 border border-amber-500/30 text-center">
            <span className="text-xs text-amber-300 block">Бонусы</span>
            <span className="text-lg font-bold text-amber-400">{user.bonusPoints ?? 100} ₽</span>
          </div>
          <div className="px-4 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-center">
            <span className="text-xs text-zinc-400 flex items-center gap-1"><ShoppingBag className="w-3.5 h-3.5 text-emerald-400" /> Заказов</span>
            <span className="text-lg font-bold text-white">{ordersStats.count}</span>
          </div>
          <div className="px-4 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-center">
            <span className="text-xs text-zinc-400 flex items-center gap-1"><Award className="w-3.5 h-3.5 text-amber-400" /> Сумма</span>
            <span className="text-lg font-bold text-emerald-400">{ordersStats.spent} ₽</span>
          </div>
        </div>
      </div>

      {/* Программа лояльности */}
      <div className="bg-gradient-to-r from-emerald-950/40 via-[#141416] to-amber-950/20 border border-emerald-800/30 rounded-2xl p-6 space-y-3">
        <div className="flex flex-wrap justify-between items-center gap-2">
          <div className="flex items-center gap-2">
            <Crown className="w-5 h-5 text-amber-400" />
            <span className="font-bold text-white">Уровень: <span className="text-amber-400">{levelName}</span></span>
          </div>
          <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
            Ваш кэшбэк: {cashbackPercent}%
          </span>
        </div>

        <div className="h-2.5 rounded-full bg-zinc-900 overflow-hidden">
          <div className="h-full bg-gradient-to-r from-emerald-500 to-amber-400 transition-all duration-500" style={{ width: `${progressPercent}%` }} />
        </div>

        <p className="text-xs text-zinc-400">
          {ordersStats.spent >= 3000
            ? 'Максимальный уровень VIP-шеф достигнут! Вы получаете 10% баллами с каждого заказа.'
            : `До следующего уровня осталось заказать на ${nextTarget - ordersStats.spent} ₽`}
        </p>
      </div>

      {/* Достижения */}
      <div className="bg-[#141416] border border-zinc-800 rounded-2xl p-6 space-y-4">
        <h2 className="text-lg font-bold text-white flex items-center gap-2">
          <Trophy className="w-5 h-5 text-amber-400" /> Достижения
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {achievements.map((a) => {
            const Icon = a.icon;
            return (
              <div
                key={a.id}
                className={`p-3.5 rounded-xl border flex items-center gap-3 ${
                  a.unlocked ? 'bg-emerald-950/20 border-emerald-500/30' : 'bg-zinc-900/50 border-zinc-800/80 opacity-50'
                }`}
              >
                <div className={`p-2.5 rounded-xl ${a.unlocked ? 'bg-emerald-500/20 text-emerald-400' : 'bg-zinc-800 text-zinc-500'}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-sm font-bold text-white">{a.title}</div>
                  <div className="text-xs text-zinc-400">{a.desc}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Адреса доставки */}
      <div className="bg-[#141416] border border-zinc-800 rounded-2xl p-6 space-y-4">
        <h2 className="text-lg font-bold text-white flex items-center gap-2">
          <MapPin className="w-5 h-5 text-emerald-400" /> Мои адреса доставки
        </h2>

        <form onSubmit={addAddress} className="flex gap-2">
          <input
            type="text"
            value={newAddress}
            onChange={(e) => setNewAddress(e.target.value)}
            placeholder="Новый адрес (город, улица, дом, квартира)..."
            className="flex-1 px-3.5 py-2 text-sm bg-zinc-900 border border-zinc-800 rounded-xl text-white"
          />
          <button type="submit" className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2 rounded-xl text-sm font-medium cursor-pointer">
            <Plus className="w-4 h-4" /> Добавить
          </button>
        </form>

        <div className="space-y-2">
          {addresses.map((addr, idx) => (
            <div key={idx} className="flex items-center justify-between p-3 rounded-xl bg-zinc-900 border border-zinc-800 text-sm text-zinc-200">
              <span>{addr}</span>
              <button onClick={() => setAddresses((prev) => prev.filter((_, i) => i !== idx))} className="text-zinc-500 hover:text-rose-400 cursor-pointer">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
