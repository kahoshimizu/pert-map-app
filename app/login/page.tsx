"use client";

import { useState } from 'react';
import { supabase } from '@/utils/supabase';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [isRegister, setIsRegister] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      if (isRegister) {
        const { error: signupError } = await supabase.auth.signUp({ email, password });
        if (signupError) throw signupError;
        alert("アカウントを作成しました！ログインしてください。");
        setIsRegister(false);
      } else {
        const { data, error: loginError } = await supabase.auth.signInWithPassword({ email, password });
        if (loginError) throw loginError;
        if (data?.session) window.location.assign('/'); 
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white p-10 rounded-[40px] shadow-2xl border border-slate-200">
        {/* italicを完全に排除し、直立した極太のLOGIN */}
        <h1 className="text-4xl font-black mb-10 text-center text-slate-800 uppercase tracking-tighter">
          LOGIN
        </h1>
        
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="text-[11px] font-black text-slate-400 uppercase tracking-widest block mb-2">メールアドレス</label>
            {/* text-slate-900 で入力文字を自然な黒に指定 */}
            <input 
              type="email" 
              className="w-full border-b-4 p-2 text-xl font-black outline-none border-slate-100 focus:border-slate-800 transition placeholder-slate-400 text-slate-900 bg-transparent" 
              value={email} 
              onChange={(e) => setEmail(e.target.value)} 
              required 
              placeholder="mail@example.com" 
            />
          </div>
          <div>
            <label className="text-[11px] font-black text-slate-400 uppercase tracking-widest block mb-2">パスワード</label>
            {/* text-slate-900 で入力文字を自然な黒に指定 */}
            <input 
              type="password" 
              className="w-full border-b-4 p-2 text-xl font-black outline-none border-slate-100 focus:border-slate-800 transition placeholder-slate-400 text-slate-900 bg-transparent" 
              value={password} 
              onChange={(e) => setPassword(e.target.value)} 
              required 
              placeholder="••••••••" 
            />
          </div>
          {error && <div className="text-red-500 text-xs font-black bg-red-50 p-4 rounded-2xl border border-red-100 uppercase">⚠️ {error}</div>}
          
          <button type="submit" disabled={loading} className="w-full bg-slate-900 text-white py-5 rounded-3xl font-black text-lg hover:bg-slate-700 transition active:scale-95 shadow-xl tracking-widest uppercase">
            {loading ? "処理中..." : (isRegister ? "サインアップ" : "ログイン")}
          </button>
        </form>
        
        <div className="mt-8 text-center">
          <button 
            onClick={() => setIsRegister(!isRegister)} 
            className="text-slate-400 text-[13px] font-black hover:text-slate-800 transition uppercase tracking-widest underline decoration-2 underline-offset-4"
          >
            {isRegister ? "すでにアカウントをお持ちですか？" : "新しくアカウントを作成する"}
          </button>
        </div>
      </div>
    </main>
  );
}