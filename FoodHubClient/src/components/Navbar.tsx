import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ShoppingBag, User, ShieldCheck, LogOut, UtensilsCrossed, ClipboardList, Home, Bell } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

interface NavbarProps {
  onOpenCart: () => void;
}

interface OrderNotif {
  id: string;
  shortNumber: string;
  status: string;
}

const STATUS_LABELS: Record<string, string> = {
  Created: 'Принят в обработку',
  Cooking: 'Готовится на кухне',
  Delivering: 'Передан курьеру',
  Delivered: 'Доставлен',
  Cancelled: 'Отменён',
};

export const Navbar: React.FC<NavbarProps> = ({ onOpenCart }) => {
  const { user, isAdmin, logout } = useAuth();
  const { totalItemsCount, finalTotal } = useCart();
  const location = useLocation();

  const [notifs, setNotifs] = useState<OrderNotif[]>([]);
  const [isBellOpen, setIsBellOpen] = useState(false);

  useEffect(() => {
    const apiUrl = import.meta.env.VITE_API_URL ?? '/api';
    const fetchNotifs = () => {
      fetch(`${apiUrl}/orders`)
        .then((r) => r.json())
        .then((data) => {
          if (Array.isArray(data)) setNotifs(data.slice(0, 5));
        })
        .catch(() => {});
    };
    fetchNotifs();
    const timer = setInterval(fetchNotifs, 15000);
    return () => clearInterval(timer);
  }, []);

  const isActive = (path: string) =>
    location.pathname === path ? 'text-emerald-400 bg-zinc-900' : 'text-zinc-300 hover:text-white hover:bg-zinc-900/60';

  return (
    <>
      <header className="sticky top-0 z-40 bg-[#0f0f12]/90 backdrop-blur-md border-b border-zinc-800/80">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <Link to="/" className="flex items-center gap-2.5 text-white font-bold text-xl tracking-tight">
              <span className="p-2 rounded-xl bg-emerald-600 text-white">
                <UtensilsCrossed className="w-5 h-5" />
              </span>
              <span>
                Food<span className="text-emerald-400">Hub</span>
              </span>
            </Link>

            <nav className="hidden md:flex items-center gap-1.5">
              <Link to="/" className={`px-3.5 py-2 rounded-lg text-sm font-medium transition ${isActive('/')}`}>
                Меню
              </Link>
              <Link to="/orders" className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-medium transition ${isActive('/orders')}`}>
                <ClipboardList className="w-4 h-4" />
                Заказы
              </Link>
              {isAdmin && (
                <Link to="/admin" className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-medium transition ${isActive('/admin')}`}>
                  <ShieldCheck className="w-4 h-4 text-amber-400" />
                  Админ-панель
                </Link>
              )}
            </nav>
          </div>

          <div className="flex items-center gap-2.5">
            {/* Колокольчик уведомлений */}
            <div className="relative">
              <button
                onClick={() => setIsBellOpen((v) => !v)}
                aria-label="Уведомления"
                className="relative p-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border border-zinc-800 transition cursor-pointer"
              >
                <Bell className="w-4 h-4" />
                {notifs.length > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-emerald-500 text-[10px] font-bold text-zinc-950 flex items-center justify-center">
                    {notifs.length}
                  </span>
                )}
              </button>

              {isBellOpen && (
                <div className="absolute right-0 mt-2 w-72 bg-[#141416] border border-zinc-800 rounded-2xl shadow-2xl p-3 space-y-2 z-50">
                  <div className="text-xs font-semibold text-zinc-400 px-1">Статусы заказов:</div>
                  {notifs.length === 0 ? (
                    <div className="text-xs text-zinc-500 py-3 text-center">Уведомлений пока нет</div>
                  ) : (
                    notifs.map((n) => (
                      <Link
                        key={n.id}
                        to="/orders"
                        onClick={() => setIsBellOpen(false)}
                        className="block p-2.5 rounded-xl bg-zinc-900/90 hover:bg-zinc-800 border border-zinc-800/80 transition"
                      >
                        <div className="text-xs font-bold text-white">Заказ №{n.shortNumber}</div>
                        <div className="text-[11px] text-emerald-400 mt-0.5">{STATUS_LABELS[n.status] || n.status}</div>
                      </Link>
                    ))
                  )}
                </div>
              )}
            </div>

            <button
              onClick={onOpenCart}
              className="flex items-center gap-2.5 bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2 rounded-xl text-sm font-medium transition cursor-pointer shadow-lg shadow-emerald-950/40"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>Корзина</span>
              {totalItemsCount > 0 && (
                <span className="bg-zinc-950/40 px-2 py-0.5 rounded-md text-xs font-bold">
                  {totalItemsCount} • {finalTotal} ₽
                </span>
              )}
            </button>

            {user ? (
              <div className="flex items-center gap-2 pl-2 border-l border-zinc-800">
                <Link to="/profile" className="hidden sm:flex items-center gap-1.5 text-sm text-zinc-300 hover:text-white px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800">
                  <User className="w-4 h-4 text-emerald-400" />
                  <span>{user.name}</span>
                  {isAdmin && <span className="text-[10px] uppercase bg-amber-500/20 text-amber-300 px-1.5 py-0.5 rounded">Admin</span>}
                </Link>
                <button onClick={logout} title="Выйти" className="p-2 text-zinc-400 hover:text-rose-400 hover:bg-zinc-900 rounded-lg transition cursor-pointer">
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <Link to="/login" className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-medium bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border border-zinc-800 transition">
                <User className="w-4 h-4" />
                Войти
              </Link>
            )}
          </div>
        </div>
      </header>

      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-[#0f0f12]/95 backdrop-blur-md border-t border-zinc-800 flex justify-around py-2">
        <Link to="/" className={`flex flex-col items-center gap-1 text-xs px-3 py-1 rounded-lg ${location.pathname === '/' ? 'text-emerald-400' : 'text-zinc-400'}`}>
          <Home className="w-4 h-4" /><span>Меню</span>
        </Link>
        <Link to="/orders" className={`flex flex-col items-center gap-1 text-xs px-3 py-1 rounded-lg ${location.pathname === '/orders' ? 'text-emerald-400' : 'text-zinc-400'}`}>
          <ClipboardList className="w-4 h-4" /><span>Заказы</span>
        </Link>
        <Link to={user ? '/profile' : '/login'} className={`flex flex-col items-center gap-1 text-xs px-3 py-1 rounded-lg ${location.pathname === '/profile' ? 'text-emerald-400' : 'text-zinc-400'}`}>
          <User className="w-4 h-4" /><span>{user ? 'Профиль' : 'Войти'}</span>
        </Link>
        {isAdmin && (
          <Link to="/admin" className={`flex flex-col items-center gap-1 text-xs px-3 py-1 rounded-lg ${location.pathname === '/admin' ? 'text-amber-400' : 'text-zinc-400'}`}>
            <ShieldCheck className="w-4 h-4" /><span>Админка</span>
          </Link>
        )}
      </nav>
    </>
  );
};
