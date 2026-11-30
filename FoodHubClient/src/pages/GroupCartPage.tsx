import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Users, Copy, Check, Plus, Trash2, ShoppingBag, CreditCard } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface GroupItem {
  id: number;
  dishId: number;
  dishName: string;
  imageUrl?: string;
  participantName: string;
  modifiers: string[];
  quantity: number;
  itemPrice: number;
}

interface DishOption {
  id: number;
  name: string;
  basePrice: number;
  category: string;
  imageUrl: string;
}

export const GroupCartPage: React.FC = () => {
  const { token } = useParams<{ token: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [participantName, setParticipantName] = useState(() => sessionStorage.getItem('foodhub_guest_name') || user?.name || '');
  const [items, setItems] = useState<GroupItem[]>([]);
  const [totalAmount, setTotalAmount] = useState(0);
  const [status, setStatus] = useState('Draft');
  const [dishes, setDishes] = useState<DishOption[]>([]);
  const [copied, setCopied] = useState(false);

  const [phone, setPhone] = useState('+7 (999) 123-45-67');
  const [address, setAddress] = useState('г. Новосибирск, ул. Красный проспект, д. 25, кв. 14');
  const [paymentMethod, setPaymentMethod] = useState('Демо-карта онлайн');
  const [submitting, setSubmitting] = useState(false);

  const apiUrl = import.meta.env.VITE_API_URL ?? '/api';

  useEffect(() => {
    if (participantName) sessionStorage.setItem('foodhub_guest_name', participantName);
  }, [participantName]);

  const loadGroupCart = () => {
    if (!token) return;
    fetch(`${apiUrl}/groupcart/${token}`)
      .then((r) => r.json())
      .then((data) => {
        if (data && Array.isArray(data.items)) {
          setItems(data.items);
          setTotalAmount(data.totalAmount || 0);
          setStatus(data.status || 'Draft');
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    loadGroupCart();
    fetch(`${apiUrl}/dish`).then((r) => r.json()).then((d) => setDishes(Array.isArray(d) ? d : []));
    const timer = setInterval(loadGroupCart, 4000);
    return () => clearInterval(timer);
  }, [token]);

  const splitBill = useMemo(() => {
    const map: Record<string, number> = {};
    items.forEach((it) => {
      const name = it.participantName || 'Участник';
      map[name] = (map[name] || 0) + it.itemPrice * it.quantity;
    });
    return Object.entries(map);
  }, [items]);

  const copyInviteLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleAddDish = async (dish: DishOption) => {
    if (!token) return;
    await fetch(`${apiUrl}/groupcart/${token}/items`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        dishId: dish.id,
        participantName: participantName.trim() || 'Участник',
        modifiers: [],
        unitPrice: dish.basePrice,
      }),
    });
    loadGroupCart();
  };

  const handleRemoveItem = async (itemId: number) => {
    if (!token) return;
    await fetch(`${apiUrl}/groupcart/${token}/items/${itemId}`, { method: 'DELETE' });
    loadGroupCart();
  };

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || items.length === 0) return;
    setSubmitting(true);
    const res = await fetch(`${apiUrl}/groupcart/${token}/checkout`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customerName: participantName.trim() || 'Организатор',
        phone,
        deliveryAddress: address,
        paymentMethod,
      }),
    });
    setSubmitting(false);
    if (res.ok) navigate('/orders');
  };
  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-6">
      <div className="bg-[#141416] border border-zinc-800 rounded-2xl p-6 flex flex-wrap justify-between items-center gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-emerald-400 text-xs font-semibold uppercase">
            <Users className="w-4 h-4" /> Совместный заказ • Код комнаты: {token}
          </div>
          <h1 className="text-2xl font-bold text-white">Общая корзина с друзьями</h1>
          <p className="text-xs text-zinc-400">Корзина синхронизируется автоматически каждые 4 секунды</p>
        </div>

        <button onClick={copyInviteLink} className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium cursor-pointer">
          {copied ? <><Check className="w-4 h-4" /> Ссылка скопирована!</> : <><Copy className="w-4 h-4" /> Скопировать ссылку-приглашение</>}
        </button>
      </div>

      {status !== 'Draft' ? (
        <div className="p-8 rounded-2xl bg-[#141416] border border-zinc-800 text-center space-y-3">
          <h2 className="text-xl font-bold text-white">Этот совместный заказ уже оформлен!</h2>
          <button onClick={() => navigate('/orders')} className="px-5 py-2.5 bg-emerald-600 text-white rounded-xl text-sm font-medium cursor-pointer">
            Перейти к отслеживанию заказов
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            <div className="bg-[#141416] border border-zinc-800 rounded-2xl p-4 flex flex-wrap items-center gap-3">
              <label className="text-sm text-zinc-300 font-medium">Ваше имя в заказе:</label>
              <input
                type="text"
                value={participantName}
                onChange={(e) => setParticipantName(e.target.value)}
                placeholder="Введите ваше имя..."
                className="flex-1 min-w-[200px] px-3.5 py-2 text-sm bg-zinc-900 border border-zinc-800 rounded-xl text-white"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {dishes.map((d) => (
                <div key={d.id} className="bg-[#141416] border border-zinc-800 rounded-2xl p-4 flex gap-3 items-center justify-between">
                  <div className="flex gap-3 items-center min-w-0">
                    <img src={d.imageUrl} alt={d.name} className="w-14 h-14 rounded-xl object-cover shrink-0" />
                    <div className="min-w-0">
                      <h3 className="font-bold text-sm text-white truncate">{d.name}</h3>
                      <span className="text-xs text-emerald-400 font-semibold">{d.basePrice} ₽</span>
                    </div>
                  </div>
                  <button onClick={() => handleAddDish(d)} className="p-2.5 rounded-xl bg-zinc-800 hover:bg-emerald-600 text-white transition cursor-pointer shrink-0">
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-[#141416] border border-zinc-800 rounded-2xl p-5 space-y-5 h-fit">
            <h2 className="font-bold text-lg text-white flex items-center gap-2">
              <ShoppingBag className="w-5 h-5 text-emerald-400" /> Состав общего чека
            </h2>

            {items.length === 0 ? (
              <p className="text-xs text-zinc-400 py-6 text-center">Добавьте блюда слева — они сразу появятся у всех участников</p>
            ) : (
              <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
                {items.map((it) => (
                  <div key={it.id} className="p-3 rounded-xl bg-zinc-900 border border-zinc-800 flex justify-between items-center gap-2">
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-white truncate">{it.dishName} ×{it.quantity}</div>
                      <div className="text-[11px] text-emerald-400">Участник: {it.participantName}</div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-sm font-bold text-white">{it.itemPrice * it.quantity} ₽</span>
                      <button onClick={() => handleRemoveItem(it.id)} className="text-zinc-500 hover:text-rose-400 cursor-pointer">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {splitBill.length > 0 && (
              <div className="p-3 rounded-xl bg-emerald-950/30 border border-emerald-800/40 space-y-1">
                <div className="text-xs font-semibold text-emerald-300">Split Bill (по участникам):</div>
                {splitBill.map(([person, sum]) => (
                  <div key={person} className="flex justify-between text-xs text-zinc-300">
                    <span>{person}</span><span className="font-bold text-white">{sum} ₽</span>
                  </div>
                ))}
              </div>
            )}

            {items.length > 0 && (
              <form onSubmit={handleCheckout} className="space-y-3 pt-3 border-t border-zinc-800">
                <input required type="text" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Телефон" className="w-full px-3 py-2 text-xs bg-zinc-900 border border-zinc-800 rounded-xl text-white" />
                <input required type="text" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Адрес доставки" className="w-full px-3 py-2 text-xs bg-zinc-900 border border-zinc-800 rounded-xl text-white" />
                <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)} className="w-full px-3 py-2 text-xs bg-zinc-900 border border-zinc-800 rounded-xl text-white">
                  <option>Демо-карта онлайн (•••• 4242)</option><option>СБП (Демо-оплата)</option>
                </select>
                <div className="flex justify-between text-base font-bold pt-1">
                  <span>Итого:</span><span className="text-emerald-400">{totalAmount} ₽</span>
                </div>
                <button type="submit" disabled={submitting} className="w-full flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white font-medium py-3 rounded-xl text-sm cursor-pointer">
                  <CreditCard className="w-4 h-4" /> {submitting ? 'Оформляем...' : 'Оформить общий заказ'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
