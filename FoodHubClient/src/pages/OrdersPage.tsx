import React, { useState, useEffect } from 'react';
import { Clock, Package, Truck, CheckCircle2, RefreshCw, Users, RotateCcw, XCircle, Star, Navigation, Store } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';

interface OrderItemSummary {
  dishId: number;
  dishName: string;
  imageUrl?: string;
  participantName?: string;
  modifiers: string[];
  quantity: number;
  itemPrice: number;
}

interface OrderSummary {
  id: string;
  shortNumber: string;
  status: string;
  totalAmount: number;
  paymentMethod?: string;
  comment?: string;
  isGroupCart: boolean;
  createdAt: string;
  itemsCount: number;
  items: OrderItemSummary[];
}

const STEPS = [
  { key: 'Created', label: 'Принят', icon: Clock },
  { key: 'Cooking', label: 'Готовится', icon: Package },
  { key: 'Delivering', label: 'В пути', icon: Truck },
  { key: 'Delivered', label: 'Доставлен', icon: CheckCircle2 },
];

export const OrdersPage: React.FC = () => {
  const [orders, setOrders] = useState<OrderSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const { addToCart, setIsGroupCart } = useCart();

    const { user } = useAuth();
  const [reviewOrderId, setReviewOrderId] = useState<string | null>(null);
  const [rating, setRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewOrderId) return;
    const res = await fetch(`${apiUrl}/reviews`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        orderId: reviewOrderId,
        authorName: user?.name || 'Клиент FoodHub',
        rating,
        comment: reviewComment,
      }),
    });
    if (res.ok) {
      setReviewOrderId(null);
      setReviewComment('');
      setRating(5);
      showToast('Спасибо! Ваш отзыв опубликован на главной странице');
    }
  };


  const apiUrl = import.meta.env.VITE_API_URL ?? '/api';

  const loadOrders = () => {
    setLoading(true);
    fetch(`${apiUrl}/orders`)
      .then((res) => res.json())
      .then((data) => {
        setOrders(Array.isArray(data) ? data : []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const handleRepeatOrder = (order: OrderSummary) => {
    if (!order.items || order.items.length === 0) return;
    if (order.isGroupCart) setIsGroupCart(true);

    order.items.forEach((item) => {
      for (let q = 0; q < item.quantity; q++) {
        addToCart({
          dishId: item.dishId,
          restaurantId: 1,
          name: item.dishName,
          imageUrl: item.imageUrl,
          modifiers: item.modifiers || [],
          unitPrice: item.itemPrice,
          participantName: item.participantName || undefined,
        });
      }
    });
    showToast(`Позиции из заказа №${order.shortNumber} добавлены в корзину`);
  };

  const handleCancelOrder = async (orderId: string) => {
    const res = await fetch(`${apiUrl}/orders/${orderId}/cancel`, { method: 'PATCH' });
    if (res.ok) {
      showToast('Заказ отменён');
      loadOrders();
    }
  };

    const handleAdvanceDemo = async (orderId: string) => {
    const res = await fetch(`${apiUrl}/orders/${orderId}/advance`, { method: 'PATCH' });
    if (res.ok) {
      showToast('Статус заказа продвинут вперёд');
      loadOrders();
    }
  };


  const getStepIndex = (status: string) => {
    const idx = STEPS.findIndex((s) => s.key === status);
    return idx === -1 ? 0 : idx;
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">История и трекинг заказов</h1>
          <p className="text-sm text-zinc-400 mt-1">Актуальные статусы заказов, повтор и отмена</p>
        </div>
        <button
          onClick={loadOrders}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border border-zinc-800 text-sm transition cursor-pointer"
        >
          <RefreshCw className="w-4 h-4" />
          Обновить
        </button>
      </div>

      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((n) => (
            <div key={n} className="h-40 rounded-2xl bg-zinc-900 animate-pulse" />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <div className="text-center py-16 bg-[#141416] rounded-2xl border border-zinc-800 text-zinc-400">
          Заказов пока нет. Выберите блюда в меню и оформите первый демонстрационный заказ!
        </div>
      ) : (
        <div className="space-y-5">
          {orders.map((order) => {
            const isCancelled = order.status === 'Cancelled';
            const currentStep = getStepIndex(order.status);
            return (
              <div key={order.id} className="bg-[#141416] border border-zinc-800 rounded-2xl p-6 space-y-5 shadow-lg">
                <div className="flex flex-wrap justify-between items-start gap-4">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <span className="text-lg font-bold text-white">Заказ №{order.shortNumber}</span>
                      {order.isGroupCart && (
                        <span className="inline-flex items-center gap-1 text-xs px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/25">
                          <Users className="w-3 h-3" />
                          Совместный заказ
                        </span>
                      )}
                      {isCancelled && (
                        <span className="text-xs px-2.5 py-0.5 rounded-full bg-rose-500/15 text-rose-300 border border-rose-500/25">
                          Отменён
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-zinc-400 mt-1">
                      {new Date(order.createdAt).toLocaleString('ru-RU')} • Позиций: {order.itemsCount} • {order.paymentMethod}
                    </p>
                  </div>

                  <div className="text-right">
                    <span className="text-xl font-bold text-emerald-400">{order.totalAmount} ₽</span>
                  </div>
                </div>

                {order.items && order.items.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {order.items.map((it, idx) => (
                      <span key={idx} className="text-xs px-2.5 py-1 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-300">
                        {it.dishName} ×{it.quantity}
                        {it.participantName ? ` (${it.participantName})` : ''}
                      </span>
                    ))}
                  </div>
                )}

                {order.comment && (
                  <p className="text-xs text-zinc-300 bg-zinc-900/90 px-3.5 py-2.5 rounded-xl border border-zinc-800">
                    {order.comment}
                  </p>
                )}

                {!isCancelled && (
                  <>
                    {(order.status === 'Cooking' || order.status === 'Delivering') && (
                      <div className="p-3.5 rounded-xl bg-zinc-900/90 border border-zinc-800 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2 text-xs text-zinc-300">
                          <Store className="w-4 h-4 text-emerald-400 shrink-0" />
                          <span>Ресторан</span>
                          <span className="text-zinc-600">━━</span>
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 font-medium">
                            <Navigation className="w-3 h-3" />
                            {order.status === 'Delivering' ? 'Курьер в пути' : 'Сборка заказа'}
                          </span>
                          <span className="text-zinc-600">━━</span>
                          <span>Ваш адрес</span>
                        </div>
                        <span className="text-xs font-bold text-amber-400 shrink-0">
                          ~{order.status === 'Delivering' ? '15 мин' : '30 мин'}
                        </span>
                      </div>
                    )}

                    <div className="grid grid-cols-4 gap-2 pt-1">
                      {STEPS.map((step, idx) => {
                        const Icon = step.icon;
                        const active = idx <= currentStep;
                        return (
                          <div key={step.key} className="space-y-1.5">
                            <div className={`h-1.5 rounded-full transition ${active ? 'bg-emerald-500' : 'bg-zinc-800'}`} />
                            <div className={`flex items-center gap-1.5 text-xs ${active ? 'text-emerald-400 font-medium' : 'text-zinc-500'}`}>
                              <Icon className="w-3.5 h-3.5 shrink-0" />
                              <span className="truncate">{step.label}</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </>
                )}

                <div className="flex flex-wrap justify-end gap-2.5 pt-2 border-t border-zinc-800/80">
                  {order.status === 'Created' && (
                    <button
                      onClick={() => handleCancelOrder(order.id)}
                      className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/25 transition cursor-pointer"
                    >
                      <XCircle className="w-4 h-4" />
                      Отменить заказ
                    </button>
                  )}
                  <button
                    onClick={() => handleRepeatOrder(order)}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium bg-zinc-800 hover:bg-emerald-600 text-white transition cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    Повторить заказ
                  </button>

                                    {order.status !== 'Delivered' && order.status !== 'Cancelled' && (
                    <button
                      onClick={() => handleAdvanceDemo(order.id)}
                      className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 transition cursor-pointer"
                    >
                      Симулировать этап (Демо)
                    </button>
                  )}


                                    {order.status === 'Delivered' && (
                    <button
                      onClick={() => setReviewOrderId(order.id)}
                      className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 transition cursor-pointer"
                    >
                      <Star className="w-4 h-4" />
                      Оставить отзыв
                    </button>
                  )}

                </div>
              </div>
            );
          })}
        </div>
      )}

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 bg-emerald-600 text-white px-4 py-3 rounded-xl shadow-2xl">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <span className="text-sm font-medium">{toast}</span>
        </div>
      )}

            {reviewOrderId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <form onSubmit={handleReviewSubmit} className="w-full max-w-sm bg-[#141416] border border-zinc-800 rounded-2xl p-6 space-y-4">
            <h3 className="text-lg font-bold text-white">Оцените заказ</h3>
            <div className="flex gap-2">
{[1, 2, 3, 4, 5].map((star) => (                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  className={`p-2 rounded-xl border cursor-pointer ${rating >= star ? 'bg-amber-500/20 border-amber-500 text-amber-400' : 'bg-zinc-900 border-zinc-800 text-zinc-500'}`}
                >
                  ★ {star}
                </button>
              ))}
            </div>
            <textarea
              rows={3}
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              placeholder="Поделитесь впечатлениями о блюдах и доставке..."
              className="w-full px-3.5 py-2 text-sm bg-zinc-900 border border-zinc-800 rounded-xl text-white"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setReviewOrderId(null)} className="px-4 py-2 rounded-xl bg-zinc-800 text-sm cursor-pointer">
                Отмена
              </button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium cursor-pointer">
                Отправить
              </button>
            </div>
          </form>
        </div>
      )}

    </div>
  );
};
