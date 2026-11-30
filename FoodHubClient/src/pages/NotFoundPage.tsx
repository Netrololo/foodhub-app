import React from 'react';
import { Link } from 'react-router-dom';
import { UtensilsCrossed, ArrowLeft } from 'lucide-react';

export const NotFoundPage: React.FC = () => {
  return (
    <div className="max-w-lg mx-auto px-4 py-24 text-center space-y-5">
      <div className="w-16 h-16 rounded-2xl bg-emerald-600/15 text-emerald-400 flex items-center justify-center mx-auto">
        <UtensilsCrossed className="w-8 h-8" />
      </div>
      <div className="text-6xl font-extrabold text-emerald-400">404</div>
      <h1 className="text-2xl font-bold text-white">Страница не найдена</h1>
      <p className="text-sm text-zinc-400">
        Похоже, это блюдо ещё не придумали, или ссылка устарела. Вернитесь в главное меню, чтобы собрать вкусный заказ.
      </p>
      <Link
        to="/"
        className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white font-medium px-6 py-3 rounded-xl text-sm transition"
      >
        <ArrowLeft className="w-4 h-4" /> Вернуться в меню
      </Link>
    </div>
  );
};
