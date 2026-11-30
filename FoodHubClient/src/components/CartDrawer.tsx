import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { X, Trash2, Plus, Minus, ShoppingBag, Users, Tag, CheckCircle2, CreditCard, Receipt, Link2 } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({ isOpen, onClose }) => {
  const {
    items, promoCode, discountPercent, isGroupCart, setIsGroupCart,
    applyPromoCode, addToCart, updateQuantity, removeFromCart, clearCart, subtotal,
    deliveryCost, amountLeftForFreeDelivery, finalTotal,
  } = useCart();
  const { user, updateBonusPoints } = useAuth();

    const navigate = useNavigate();

  const createGroupRoom = async () => {
    const apiUrl = import.meta.env.VITE_API_URL ?? '/api';
    const res = await fetch(`${apiUrl}/groupcart`, { method: 'POST' });
    if (res.ok) {
      const data = await res.json();
      onClose();
      navigate(`/group/${data.shareToken}`);
    }
  };


  const [step, setStep] = useState<'cart' | 'checkout' | 'success'>('cart');
    const [useBonus, setUseBonus] = useState(false);
  const availableBonus = user?.bonusPoints ?? 0;
  const appliedBonus = user && useBonus ? Math.min(availableBonus, Math.floor(finalTotal * 0.5)) : 0;
  const payableTotal = Math.max(0, finalTotal - appliedBonus);

  const [promoInput, setPromoInput] = useState('');
  const [promoMsg, setPromoMsg] = useState('');
  const [customerName, setCustomerName] = useState(user?.name || '');
  const [phone, setPhone] = useState('+7 (999) 123-45-67');
  const [address, setAddress] = useState('г. Новосибирск, ул. Красный проспект, д. 25, кв. 14');
  const [comment, setComment] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('Демо-карта онлайн');
    const [deliverySlot, setDeliverySlot] = useState('Как можно скорее (~35 мин)');
  const [submitting, setSubmitting] = useState(false);
  const [createdOrder, setCreatedOrder] = useState<{ shortNumber: string; totalAmount: number } | null>(null);
    const splitByParticipant = useMemo(() => {
    const map: Record<string, number> = {};
    items.forEach((item) => {
      const person = item.participantName?.trim() || 'Общий счёт';
      const rawSum = item.unitPrice * item.quantity;
      const discountedSum = Math.round(rawSum * (1 - discountPercent / 100));
      map[person] = (map[person] || 0) + discountedSum;
    });
    return Object.entries(map);
  }, [items, discountPercent]);


  if (!isOpen) return null;

  const handlePromo = async () => {
    const res = await applyPromoCode(promoInput);
    setPromoMsg(
      res.ok
        ? `Промокод применён: скидка ${res.discount}%`
        : 'Промокод не найден или неактивен'
    );
  };

  const handleOrderSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const apiUrl = import.meta.env.VITE_API_URL ?? '/api';
      const res = await fetch(`${apiUrl}/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: customerName || user?.name || 'Гость',
          customerEmail: user?.email || null,
          phone,
          deliveryAddress: address,
          comment: `Время доставки: ${deliverySlot}` + (comment.trim() ? ` | Комментарий: ${comment.trim()}` : ''),
          paymentMethod,
          isGroupCart,
          totalAmount: payableTotal,
          usedBonusPoints: appliedBonus,
          items: items.map((i) => ({
            dishId: i.dishId,
            participantName: i.participantName || null,
            modifiers: i.modifiers,
            quantity: i.quantity,
            itemPrice: i.unitPrice,
          })),
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setCreatedOrder(data);
        if (typeof data.updatedBonus === 'number') {
          updateBonusPoints(data.updatedBonus);
        }
        setUseBonus(false);
        clearCart();
        setStep('success');
      }
    } catch (err) {
      console.error('Ошибка оформления заказа:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const resetAndClose = () => {
    setStep('cart');
    setCreatedOrder(null);
    onClose();
  };
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-sm">
      <div className="w-full max-w-md bg-[#141416] text-white h-full border-l border-zinc-800 flex flex-col justify-between shadow-2xl">
        <div className="p-5 border-b border-zinc-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-emerald-400" />
            <h2 className="text-lg font-bold">
              {step === 'cart' && 'Ваша корзина'}
              {step === 'checkout' && 'Демо-оформление заказа'}
              {step === 'success' && 'Заказ оформлен'}
            </h2>
          </div>
          <button onClick={resetAndClose} className="p-2 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {step === 'success' && createdOrder ? (
            <div className="text-center py-10 space-y-4">
              <div className="w-16 h-16 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-10 h-10" />
              </div>
              <h3 className="text-2xl font-bold">Демо-заказ №{createdOrder.shortNumber} принят!</h3>
              <p className="text-zinc-400 text-sm max-w-xs mx-auto">
                Оплата на сумму <strong className="text-white">{createdOrder.totalAmount} ₽</strong> прошла успешно. Отслеживать статус можно во вкладке «Заказы».
              </p>
              <button onClick={resetAndClose} className="mt-4 bg-emerald-600 hover:bg-emerald-500 text-white font-medium px-6 py-3 rounded-xl transition cursor-pointer">
                Вернуться в меню
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="text-center py-16 text-zinc-400 space-y-3">
              <ShoppingBag className="w-12 h-12 mx-auto text-zinc-700" />
              <p>В корзине пока пусто</p>
              <p className="text-xs text-zinc-500">Выберите понравившееся блюдо из каталога и настройте ингредиенты</p>
              <button
                type="button"
                onClick={createGroupRoom}
                className="mt-3 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium cursor-pointer"
              >
                <Link2 className="w-4 h-4" /> Создать совместную корзину по ссылке
              </button>
            </div>
          ) : step === 'cart' ? (
            <div className="space-y-4">
                            <div className="p-3.5 rounded-xl bg-zinc-900 border border-zinc-800 space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="text-zinc-300">
                    {amountLeftForFreeDelivery > 0
                      ? <>До бесплатной доставки: <strong className="text-white">{amountLeftForFreeDelivery} ₽</strong></>
                      : <strong className="text-emerald-400">Бесплатная доставка активирована!</strong>}
                  </span>
                  <span className="text-zinc-400">{Math.min(100, Math.round((subtotal / 1000) * 100))}%</span>
                </div>
                <div className="h-2 rounded-full bg-zinc-800 overflow-hidden">
                  <div
                    className="h-full bg-emerald-500 transition-all duration-300"
                    style={{ width: `${Math.min(100, (subtotal / 1000) * 100)}%` }}
                  />
                </div>
              </div>

              <label className="flex items-center justify-between p-3 rounded-xl bg-zinc-900/90 border border-zinc-800 cursor-pointer">
                <span className="flex items-center gap-2 text-sm">
                  <Users className="w-4 h-4 text-emerald-400" />
                  <span>Режим совместного заказа</span>
                </span>
                <input type="checkbox" checked={isGroupCart} onChange={(e) => setIsGroupCart(e.target.checked)} className="w-4 h-4 accent-emerald-500" />
              </label>

              {items.map((item) => (
                <div key={item.uniqueKey} className="p-3.5 rounded-xl bg-zinc-900 border border-zinc-800/90 flex gap-3">
                  {item.imageUrl && <img src={item.imageUrl} alt={item.name} className="w-16 h-16 rounded-lg object-cover shrink-0" />}
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-start gap-2">
                      <h4 className="font-semibold text-sm truncate">{item.name}</h4>
                      <button onClick={() => removeFromCart(item.uniqueKey)} className="text-zinc-500 hover:text-rose-400 transition cursor-pointer">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    {item.participantName && (
                      <span className="inline-block mt-1 text-[11px] px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300">
                        Участник: {item.participantName}
                      </span>
                    )}
                    {item.modifiers.length > 0 && <p className="text-xs text-zinc-400 mt-1 line-clamp-2">{item.modifiers.join(', ')}</p>}
                    <div className="flex justify-between items-center mt-3">
                      <span className="font-bold text-emerald-400 text-sm">{item.unitPrice * item.quantity} ₽</span>
                      <div className="flex items-center gap-2 bg-zinc-950 rounded-lg px-2 py-1 border border-zinc-800">
                        <button onClick={() => updateQuantity(item.uniqueKey, -1)} className="text-zinc-400 hover:text-white cursor-pointer"><Minus className="w-3.5 h-3.5" /></button>
                        <span className="text-xs font-bold w-4 text-center">{item.quantity}</span>
                        <button onClick={() => updateQuantity(item.uniqueKey, 1)} className="text-zinc-400 hover:text-white cursor-pointer"><Plus className="w-3.5 h-3.5" /></button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
                            {isGroupCart && splitByParticipant.length > 0 && (
                <div className="p-3.5 rounded-xl bg-emerald-950/30 border border-emerald-800/40 space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
                    <Receipt className="w-3.5 h-3.5" />
                    <span>Разделение чека (Split Bill):</span>
                  </div>
                  <div className="space-y-1">
                    {splitByParticipant.map(([person, amount]) => (
                      <div key={person} className="flex justify-between text-xs text-zinc-300">
                        <span>{person}</span>
                        <span className="font-bold text-white">{amount} ₽</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

                            {amountLeftForFreeDelivery > 0 && (
                <div className="p-3.5 rounded-xl bg-zinc-900/90 border border-zinc-800 space-y-2.5">
                  <div className="text-xs font-semibold text-zinc-300">С этим блюдом часто берут:</div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => addToCart({ dishId: 5, restaurantId: 1, name: 'Картофель Фри с пармезаном', imageUrl: '/images/fries.jpg', modifiers: [], unitPrice: 210 })}
                      className="p-2.5 rounded-xl bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-left transition cursor-pointer"
                    >
                      <div className="text-xs font-semibold text-white truncate">Картофель Фри</div>
                      <div className="text-[11px] text-emerald-400 font-bold mt-0.5">+ 210 ₽</div>
                    </button>
                    <button
                      type="button"
                      onClick={() => addToCart({ dishId: 6, restaurantId: 1, name: 'Домашний лимонад Манго-Маракуйя', imageUrl: '/images/drink.jpg', modifiers: [], unitPrice: 240 })}
                      className="p-2.5 rounded-xl bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-left transition cursor-pointer"
                    >
                      <div className="text-xs font-semibold text-white truncate">Лимонад Манго</div>
                      <div className="text-[11px] text-emerald-400 font-bold mt-0.5">+ 240 ₽</div>
                    </button>
                  </div>
                </div>
              )}

              <div className="pt-2">
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Tag className="w-4 h-4 text-zinc-500 absolute left-3 top-2.5" />
                    <input type="text" value={promoInput} onChange={(e) => setPromoInput(e.target.value)} placeholder="Промокод (например, FOOD10)" className="w-full pl-9 pr-3 py-2 text-sm bg-zinc-900 border border-zinc-800 rounded-xl focus:outline-none focus:border-emerald-500" />
                  </div>
                  <button type="button" onClick={handlePromo} className="px-4 py-2 text-sm font-medium bg-zinc-800 hover:bg-zinc-700 rounded-xl transition cursor-pointer">ОК</button>
                </div>
                {promoMsg && <p className="text-xs text-emerald-400 mt-1.5">{promoMsg}</p>}
              </div>
            </div>
          ) : (
            <form id="checkout-form" onSubmit={handleOrderSubmit} className="space-y-4">
              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs">
                Демонстрационный режим: реальные деньги не списываются, заказ сохраняется в БД Supabase.
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Ваше имя</label>
                <input required type="text" value={customerName} onChange={(e) => setCustomerName(e.target.value)} className="w-full px-3.5 py-2 text-sm bg-zinc-900 border border-zinc-800 rounded-xl focus:outline-none focus:border-emerald-500" />
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Телефон</label>
                <input required type="text" value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full px-3.5 py-2 text-sm bg-zinc-900 border border-zinc-800 rounded-xl focus:outline-none focus:border-emerald-500" />
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Адрес доставки</label>
                <input required type="text" value={address} onChange={(e) => setAddress(e.target.value)} className="w-full px-3.5 py-2 text-sm bg-zinc-900 border border-zinc-800 rounded-xl focus:outline-none focus:border-emerald-500" />
              </div>
                            <div>
                <label className="block text-xs text-zinc-400 mb-1">Время доставки</label>
                <select
                  value={deliverySlot}
                  onChange={(e) => setDeliverySlot(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm bg-zinc-900 border border-zinc-800 rounded-xl text-white"
                >
                  <option value="Как можно скорее (~35 мин)">Как можно скорее (~35 мин)</option>
                  <option value="Сегодня, 18:00 – 19:00">Сегодня, 18:00 – 19:00</option>
                  <option value="Сегодня, 19:00 – 20:00">Сегодня, 19:00 – 20:00</option>
                  <option value="Сегодня, 20:00 – 21:00">Сегодня, 20:00 – 21:00</option>
                </select>
              </div>

              <div>
                <label className="block text-xs text-zinc-400 mb-1">Способ демо-оплаты</label>
                <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)} className="w-full px-3.5 py-2 text-sm bg-zinc-900 border border-zinc-800 rounded-xl focus:outline-none focus:border-emerald-500">
                  <option>Демо-карта онлайн (•••• 4242)</option>
                  <option>СБП (Демо-оплата)</option>
                  <option>При получении курьеру</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Комментарий курьеру</label>
                <textarea rows={2} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Код домофона, этаж..." className="w-full px-3.5 py-2 text-sm bg-zinc-900 border border-zinc-800 rounded-xl focus:outline-none focus:border-emerald-500" />
              </div>
            </form>
          )}
        </div>

        {items.length > 0 && step !== 'success' && (
          <div className="p-5 border-t border-zinc-800 bg-zinc-950/70 space-y-3">
            <div className="space-y-1 text-sm">
              {discountPercent > 0 && (
                <div className="flex justify-between text-zinc-400">
                  <span>Сумма без скидки ({promoCode}):</span>
                  <span className="line-through">{subtotal} ₽</span>
                </div>
              )}
              <div className="flex justify-between text-zinc-400">
                <span>Доставка:</span>
                <span className={deliveryCost === 0 ? 'text-emerald-400 font-medium' : 'text-white'}>
                  {deliveryCost === 0 ? 'Бесплатно (0 ₽)' : `${deliveryCost} ₽`}
                </span>
              </div>
              {user && availableBonus > 0 && (
                <label className="flex items-center justify-between py-1.5 text-xs text-amber-300 cursor-pointer">
                  <span>Списать бонусы (доступно: {availableBonus} ₽)</span>
                  <input type="checkbox" checked={useBonus} onChange={(e) => setUseBonus(e.target.checked)} className="w-4 h-4 accent-amber-500" />
                </label>
              )}
              {appliedBonus > 0 && (
                <div className="flex justify-between text-amber-400 text-xs">
                  <span>Оплата бонусными баллами:</span>
                  <span>−{appliedBonus} ₽</span>
                </div>
              )}
              <div className="flex justify-between text-lg font-bold">
                <span>Итого к оплате:</span>
                <span className="text-emerald-400">{payableTotal} ₽</span>
              </div>
            </div>

            {step === 'cart' ? (
              <button onClick={() => setStep('checkout')} className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-medium py-3 rounded-xl transition cursor-pointer">
                Перейти к оформлению
              </button>
            ) : (
              <div className="flex gap-2">
                <button type="button" onClick={() => setStep('cart')} className="px-4 py-3 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-sm font-medium transition cursor-pointer">
                  Назад
                </button>
                <button type="submit" form="checkout-form" disabled={submitting} className="flex-1 flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white font-medium py-3 rounded-xl transition cursor-pointer disabled:opacity-50">
                  <CreditCard className="w-4 h-4" />
                  {submitting ? 'Оформляем...' : 'Оплатить (Демо)'}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
