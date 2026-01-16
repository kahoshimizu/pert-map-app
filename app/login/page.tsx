"use client";

import { useState } from 'react';
import { supabase } from '@/utils/supabase';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [isRegister, setIsRegister] = useState(false); // ログインか登録かを切り替える

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      if (isRegister) {
        // --- 新規登録の処理 ---
        const { data, error: signupError } = await supabase.auth.signUp({ 
          email, 
          password 
        });
        if (signupError) throw signupError;
        alert("アカウントを作成しました！ログインしてください。");
        setIsRegister(false); // 登録が終わったらログイン画面に戻す
      } else {
        // --- ログインの処理 ---
        const { data, error: loginError } = await supabase.auth.signInWithPassword({ 
          email, 
          password 
        });
        if (loginError) throw loginError;
        if (data?.session) window.location.assign('/'); 
      }
    } catch (err: any) {
      setError(err.message === "Invalid login credentials" ? "メールアドレスまたはパスワードが違います" : err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-slate-50 flex items-center justify-center p-4 font-sans text-slate-900">
      <div className="w-full max-w-md">
        <h1 className="text-3xl font-black mb-8 text-center text-slate-800 tracking-tighter uppercase">ToDoリスト</h1>

        <div className="bg-white p-8 rounded-3xl shadow-xl border border-slate-200">
          <h2 className="text-xl font-bold mb-6 text-slate-700 text-center">
            {isRegister ? "新規アカウント作成" : "ログイン"}
          </h2>
          
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="text-xs font-bold text-slate-400 ml-1 uppercase tracking-widest">メールアドレス</label>
              <input type="email" className="w-full border-b-2 border-slate-200 p-2 text-lg font-medium outline-none transition focus:border-blue-500 bg-transparent" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-400 ml-1 uppercase tracking-widest">パスワード</label>
              <input type="password" className="w-full border-b-2 border-slate-200 p-2 text-lg font-medium outline-none transition focus:border-blue-500 bg-transparent" value={password} onChange={(e) => setPassword(e.target.value)} required />
            </div>

            {error && <div className="text-red-500 text-xs font-bold bg-red-50 p-3 rounded-xl border border-red-100">⚠️ {error}</div>}

            <button type="submit" disabled={loading} className="w-full bg-slate-800 text-white py-4 rounded-2xl font-black hover:bg-slate-700 transition active:scale-95 shadow-lg mt-4 disabled:bg-slate-400">
              {loading ? "処理中..." : (isRegister ? "登録する" : "ログインする")}
            </button>
          </form>

          {/* 切り替えボタン */}
          <div className="mt-6 text-center">
            <button 
              onClick={() => setIsRegister(!isRegister)} 
              className="text-blue-500 text-sm font-bold hover:underline"
            >
              {isRegister ? "すでにアカウントをお持ちの方はこちら" : "新しくアカウントを作る"}
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}