"use client";

import React, { useState, useEffect } from 'react';
import { Search, Plus, Trash2, CheckCircle, Circle, FileText, LogOut } from 'lucide-react';
import { createClient } from '@supabase/supabase-js';
import * as XLSX from 'xlsx';

// --- 直接接続（ここにご自身の情報を入れてください） ---
const supabase = createClient(
  "https://yyzhlzkcgpnfzzicmqqy.supabase.co", 
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inl5emhsemtjZ3BuZnp6aWNtcXF5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njg0Nzg1MDIsImV4cCI6MjA4NDA1NDUwMn0.uqNRdQT2EtfUPtGs4vrUcTjmDBnJj6zna5G0kWpgfzM"
);

export default function TodoApp() {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // --- ログイン画面用のステート（あなたが提示した仕様） ---
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [error, setError] = useState("");
  const [isRegister, setIsRegister] = useState(false);

  // --- タスク用のステート ---
  const [tasks, setTasks] = useState<any[]>([]);
  const [taskName, setTaskName] = useState('');
  const [subCategory, setSubCategory] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterTab, setFilterTab] = useState<'all' | 'active' | 'completed'>('all');

  // 1. ログイン状態の監視
  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      setUser(user);
      setLoading(false);
    });
    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });
    return () => authListener.subscription.unsubscribe();
  }, []);

  // 2. タスク取得
  const fetchTasks = async () => {
    const { data, error } = await supabase.from('todos').select('*').order('created_at', { ascending: false });
    if (!error) setTasks(data || []);
  };

  useEffect(() => {
    if (user) fetchTasks();
  }, [user]);

  // --- あなたが提示してくれたログイン送信処理（そのまま） ---
  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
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
        if (data?.session) setUser(data.session.user);
      }
    } catch (err: any) {
      setError("メールアドレスまたはパスワードが正しくありません");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setUser(null);
  };

  // --- タスク操作系 ---
  const addTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskName) return alert('タスク名を入力してください');
    const { error } = await supabase.from('todos').insert([{
      title: taskName, sub_category: subCategory, start_date: startDate, end_date: endDate, is_completed: false,
    }]);
    if (!error) { setTaskName(''); setSubCategory(''); setStartDate(''); setEndDate(''); fetchTasks(); }
  };

  const toggleComplete = async (id: any, currentStatus: any) => {
    await supabase.from('todos').update({ is_completed: !currentStatus }).eq('id', id);
    fetchTasks();
  };

  const deleteTask = async (id: any) => {
    if (confirm('削除しますか？')) {
      await supabase.from('todos').delete().eq('id', id);
      fetchTasks();
    }
  };

  const exportToExcel = () => {
    const worksheet = XLSX.utils.json_to_sheet(tasks);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Tasks");
    XLSX.writeFile(workbook, "todo_list.xlsx");
  };

  const filteredTasks = tasks.filter(task => {
    const matchesSearch = task.title?.toLowerCase().includes(searchQuery.toLowerCase()) || task.sub_category?.toLowerCase().includes(searchQuery.toLowerCase());
    if (filterTab === 'active') return matchesSearch && !task.is_completed;
    if (filterTab === 'completed') return matchesSearch && task.is_completed;
    return matchesSearch;
  });

  if (loading) return <div className="min-h-screen flex items-center justify-center">読み込み中...</div>;

  // --- A. ログイン画面（あなたが提示したコードそのもの） ---
  if (!user) {
    return (
      <main className="min-h-screen flex items-center justify-center p-6 bg-gray-100">
        <div className="w-full max-w-sm bg-white p-8 rounded-xl shadow-md border border-gray-200">
          <h1 className="text-2xl font-bold mb-8 text-center text-gray-800">
            {isRegister ? "新規アカウント作成" : "ログイン"}
          </h1>
          <form onSubmit={handleAuthSubmit} className="space-y-5">
            <div>
              <label className="text-sm font-medium text-gray-700 block mb-1">メールアドレス</label>
              <input type="email" className="w-full border border-gray-300 px-3 py-2 rounded-lg outline-none text-gray-900" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="example@mail.com" />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700 block mb-1">パスワード</label>
              <input type="password" className="w-full border border-gray-300 px-3 py-2 rounded-lg outline-none text-gray-900" value={password} onChange={(e) => setPassword(e.target.value)} required placeholder="パスワードを入力" />
            </div>
            {error && <div className="text-red-600 text-xs bg-red-50 p-3 rounded-lg border border-red-100">{error}</div>}
            <button type="submit" disabled={authLoading} className="w-full bg-blue-600 text-white py-2.5 rounded-lg font-medium hover:bg-blue-700 transition">
              {authLoading ? "処理中..." : (isRegister ? "アカウント作成" : "ログイン")}
            </button>
          </form>
          <div className="mt-8 text-center">
            <button onClick={() => setIsRegister(!isRegister)} className="text-blue-600 text-sm hover:underline">
              {isRegister ? "すでにアカウントをお持ちの方" : "新規アカウント作成はこちら"}
            </button>
          </div>
        </div>
      </main>
    );
  }

  // --- B. メイン画面（右上にログアウトボタンを設置） ---
  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-8 text-gray-800">
      <div className="max-w-5xl mx-auto bg-white rounded-2xl shadow-lg border border-gray-200 p-6">
        
        <div className="flex justify-between items-center mb-8 pb-4 border-b border-gray-100">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">タスク管理システム</h1>
            <p className="text-xs text-gray-500 mt-1">{user.email}</p>
          </div>
          <div className="flex items-center gap-3">
            <button onClick={exportToExcel} className="hidden md:flex items-center gap-2 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition text-sm font-bold shadow-sm">
              <FileText size={16} /> Excel出力
            </button>
            <button 
              onClick={handleLogout} 
              className="flex items-center gap-2 bg-red-50 text-red-600 px-4 py-2 rounded-lg hover:bg-red-100 transition text-sm font-bold border border-red-100 shadow-sm"
            >
              <LogOut size={16} /> ログアウト
            </button>
          </div>
        </div>

        {/* --- タスク追加フォーム --- */}
        <form onSubmit={addTask} className="grid grid-cols-1 md:grid-cols-5 gap-3 mb-10 bg-blue-50 p-6 rounded-xl border border-blue-100 shadow-inner">
          <div className="md:col-span-2">
            <label className="block text-xs font-bold text-blue-600 mb-1 font-sans">タスク名</label>
            <input placeholder="何をする？" value={taskName} onChange={(e) => setTaskName(e.target.value)} className="w-full p-2 border border-blue-200 rounded-lg outline-none" />
          </div>
          <div><label className="block text-xs font-bold text-blue-600 mb-1 font-sans">カテゴリ</label><input placeholder="例: デザイン" value={subCategory} onChange={(e) => setSubCategory(e.target.value)} className="w-full p-2 border border-blue-200 rounded-lg outline-none" /></div>
          <div><label className="block text-xs font-bold text-blue-600 mb-1 font-sans">開始日</label><input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="w-full p-2 border border-blue-200 rounded-lg outline-none" /></div>
          <div><label className="block text-xs font-bold text-blue-600 mb-1 font-sans">終了日</label><input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="w-full p-2 border border-blue-200 rounded-lg outline-none" /></div>
          <button type="submit" className="md:col-span-5 bg-blue-600 text-white py-3 rounded-lg hover:bg-blue-700 transition font-bold flex items-center justify-center gap-2 shadow-md">
            <Plus size={20} /> タスクを追加する
          </button>
        </form>

        <div className="flex mb-6"><div className="relative flex-1 flex"><input type="text" placeholder="キーワードで検索..." className="w-full p-3 border border-gray-300 rounded-l-xl focus:ring-2 focus:ring-blue-500 outline-none" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} /><button className="bg-blue-600 text-white px-6 rounded-r-xl"><Search size={20} /></button></div></div>
        
        <div className="flex gap-2 mb-6 border-b pb-1 font-sans">
          {['all', 'active', 'completed'].map((tab: any) => (
            <button key={tab} onClick={() => setFilterTab(tab)} className={`px-4 py-2 text-sm font-extrabold transition ${filterTab === tab ? 'border-b-2 border-blue-600 text-blue-600' : 'text-gray-400'}`}>
              {tab === 'all' ? 'すべて' : tab === 'active' ? '未完了' : '完了'}
            </button>
          ))}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr className="bg-gray-100 border-b-2 border-gray-200 font-bold text-gray-500 text-xs">
                <th className="p-4 text-left w-16">状態</th>
                <th className="p-4 text-left">タスク名 / カテゴリ</th>
                <th className="p-4 text-left">期間</th>
                <th className="p-4 text-center">操作</th>
              </tr>
            </thead>
            <tbody>
              {filteredTasks.map((task: any) => (
                <tr key={task.id} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                  <td className="p-4"><button onClick={() => toggleComplete(task.id, task.is_completed)}>{task.is_completed ? <CheckCircle className="text-green-500" /> : <Circle className="text-gray-300 hover:text-blue-500" />}</button></td>
                  <td className="p-4">
                    <div className={`font-bold ${task.is_completed ? 'line-through text-gray-400' : 'text-gray-900'}`}>{task.title}</div>
                    <div className="text-[10px] text-blue-600 font-bold uppercase bg-blue-50 px-1 inline-block rounded">{task.sub_category || '---'}</div>
                  </td>
                  <td className="p-4 text-xs text-gray-600 flex flex-col">
                    <span>{task.start_date || '-'}</span>
                    <span>{task.end_date || '-'}</span>
                  </td>
                  <td className="p-4 text-center"><button onClick={() => deleteTask(task.id)} className="text-red-200 hover:text-red-600"><Trash2 size={20} /></button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}