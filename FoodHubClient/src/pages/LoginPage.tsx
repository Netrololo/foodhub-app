import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, Mail, User, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const LoginPage: React.FC = () => {
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const apiUrl = import.meta.env.VITE_API_URL ?? '/api';
      const endpoint = isRegister ? `${apiUrl}/auth/register` : `${apiUrl}/auth/login`;
      const payload = isRegister ? { name, email, password } : { email, password };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.message || 'Ошибка авторизации');
      } else {
login(data.token, { name: data.name, email: data.email, role: data.role, bonusPoints: data.bonusPoints ?? 100 });
        navigate('/');
      }
    } catch {
      setError('Не удалось связаться с сервером');
    } finally {
      setLoading(false);
    }
  };

  const fillDemoAdmin = () => {
    setIsRegister(true);
    setName('Администратор FoodHub');
    setEmail('admin@foodhub.ru');
    setPassword('Admin123!');
  };

  return (
    <div className="max-w-md mx-auto px-4 py-14">
      <div className="bg-[#141416] border border-zinc-800 rounded-2xl p-7 shadow-2xl space-y-6">
        <div className="text-center space-y-1.5">
          <h1 className="text-2xl font-bold text-white">
            {isRegister ? 'Регистрация в FoodHub' : 'Вход в аккаунт'}
          </h1>
          <p className="text-zinc-400 text-sm">
            {isRegister
              ? 'Создайте профиль для оформления заказов и доступа к панели управления'
              : 'Войдите, чтобы управлять заказами и меню'}
          </p>
        </div>

        <div className="grid grid-cols-2 p-1 rounded-xl bg-zinc-900 border border-zinc-800">
          <button
            type="button"
            onClick={() => { setIsRegister(false); setError(''); }}
            className={`py-2 text-sm font-medium rounded-lg transition cursor-pointer ${
              !isRegister ? 'bg-emerald-600 text-white' : 'text-zinc-400 hover:text-white'
            }`}
          >
            Вход
          </button>
          <button
            type="button"
            onClick={() => { setIsRegister(true); setError(''); }}
            className={`py-2 text-sm font-medium rounded-lg transition cursor-pointer ${
              isRegister ? 'bg-emerald-600 text-white' : 'text-zinc-400 hover:text-white'
            }`}
          >
            Регистрация
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {isRegister && (
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Ваше имя</label>
              <div className="relative">
                <User className="w-4 h-4 text-zinc-500 absolute left-3.5 top-3" />
                <input
                  required
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Иван Иванов"
                  className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-zinc-900 border border-zinc-800 rounded-xl text-white focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs text-zinc-400 mb-1">Электронная почта</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-zinc-500 absolute left-3.5 top-3" />
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="user@foodhub.ru"
                className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-zinc-900 border border-zinc-800 rounded-xl text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-zinc-400 mb-1">Пароль</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-zinc-500 absolute left-3.5 top-3" />
              <input
                required
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-zinc-900 border border-zinc-800 rounded-xl text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-medium py-3 rounded-xl transition cursor-pointer disabled:opacity-50"
          >
            {loading ? 'Подождите...' : isRegister ? 'Создать аккаунт' : 'Войти'}
          </button>
        </form>

        <div className="pt-2 border-t border-zinc-800 text-center">
          <button
            type="button"
            onClick={fillDemoAdmin}
            className="inline-flex items-center gap-1.5 text-xs text-amber-400 hover:text-amber-300 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Заполнить данные демо-администратора (admin@foodhub.ru)
          </button>
        </div>
      </div>
    </div>
  );
};
