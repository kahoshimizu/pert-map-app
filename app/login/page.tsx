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
        alert("アカウントを作成しました。ログインしてください。");
        setIsRegister(false);
      } else {
        const { data, error: loginError } = await supabase.auth.signInWithPassword({ email, password });
        if (loginError) throw loginError;
        if (data?.session) window.location.assign('/'); 
      }
    } catch (err: any) {
      setError("メールアドレスまたはパスワードが正しくありません");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <div className="w-full max-w-sm bg-white p-8 rounded-xl shadow-md border border-gray-200">
        <h1 className="text-2xl font-bold mb-8 text-center text-gray-800">
          ログイン
        </h1>
        
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="text-sm font-medium text-gray-700 block mb-1">メールアドレス</label>
            <input 
              type="email" 
              className="w-full border border-gray-300 px-3 py-2 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition text-gray-900" 
              value={email} 
              onChange={(e) => setEmail(e.target.value)} 
              required 
              placeholder="example@mail.com"
            />
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700 block mb-1">パスワード</label>
            <input 
              type="password" 
              className="w-full border border-gray-300 px-3 py-2 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition text-gray-900" 
              value={password} 
              onChange={(e) => setPassword(e.target.value)} 
              required 
              placeholder="パスワードを入力"
            />
          </div>
          {error && <div className="text-red-600 text-xs bg-red-50 p-3 rounded-lg border border-red-100">{error}</div>}
          
          <button type="submit" disabled={loading} className="w-full bg-blue-600 text-white py-2.5 rounded-lg font-medium hover:bg-blue-700 transition shadow-sm">
            {loading ? "処理中..." : (isRegister ? "アカウント作成" : "ログイン")}
          </button>
        </form>
        
        <div className="mt-8 text-center">
          <button 
            onClick={() => setIsRegister(!isRegister)} 
            className="text-blue-600 text-sm hover:underline"
          >
            {isRegister ? "すでにアカウントをお持ちの方" : "新規アカウント作成はこちら"}
          </button>
        </div>
      </div>
    </main>
  );
}