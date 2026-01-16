"use client";

import { useState, useEffect } from 'react';
import { supabase } from '@/utils/supabase';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [isRegister, setIsRegister] = useState(false);

  // すでにログインしているかチェック
  useEffect(() => {
    const checkUser = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        window.location.assign('/'); // ログイン済みならメインへ
      }
    };
    checkUser();
  }, []);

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
        <h1 className="text-3xl font-black mb-8 text-center text-slate-800 uppercase italic tracking-tighter">
          {isRegister ? "Sign Up" : "Login"}
        </h1>
        
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="text-[11px] font-black text-slate-400 uppercase tracking-widest block mb-2">Email</label>
            <input type="email" className="w-full border-b-4 p-2 text-xl font-black outline-none border-slate-100 focus:border-slate-800 transition" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>

          <div>
            <label className="text-[11px] font-black text-slate-400 uppercase tracking-widest block mb-2">Password</label>
            <input type="password" className="w-full border-b-4 p-2 text-xl font-black outline-none border-slate-100 focus:border-slate-800 transition" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </div>

          {error && <div className="text-red-500 text-xs font-black bg-red-50 p-4 rounded-2xl border border-red-100 uppercase italic">⚠️ {error}</div>}

          <button type="submit" disabled={loading} className="w-full bg-slate-900 text-white py-5 rounded-3xl font-black text-lg hover:bg-slate-700 transition active:scale-95 shadow-xl uppercase tracking-widest">
            {loading ? "Processing..." : (isRegister ? "Register" : "Sign In")}
          </button>
        </form>

        <div className="mt-8 text-center">
          <button onClick={() => setIsRegister(!isRegister)} className="text-slate-400 text-[10px] font-black hover:text-slate-800 transition uppercase tracking-widest underline decoration-2 underline-offset-4">
            {isRegister ? "Already have an account?" : "Create new account"}
          </button>
        </div>
      </div>
    </main>
  );
}