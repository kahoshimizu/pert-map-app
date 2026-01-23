"use client";

import React, { useState, useEffect } from 'react';
import { Search, Plus, Trash2, CheckCircle, Circle, FileText, LogOut } from 'lucide-react';
import { createClient } from '@supabase/supabase-js';
import * as XLSX from 'xlsx';

// --- 直接Supabaseに接続 ---
const supabase = createClient(
  "https://あなたのプロジェクトID.supabase.co", 
  "あなたのanonキー"
);

export default function TodoApp() {
  const [user, setUser] = useState<any>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [tasks, setTasks] = useState<any[]>([]);
  const [taskName, setTaskName] = useState('');
  const [subCategory, setSubCategory] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [filterTab, setFilterTab] = useState<'all' | 'active' | 'completed'>('all');

  // --- ログイン状態の確認 ---
  useEffect(() => {
    const checkUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      setUser(user);
      if (user) fetchTasks();
    };
    checkUser();

    const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
      setUser(session?.user ?? null);
      if (session?.user) fetchTasks();
    });

    return () => authListener.subscription.unsubscribe();
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) alert("ログイン失敗: " + error.message);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setUser(null);
  };

  const fetchTasks = async () => {
    setLoading(true);
    const { data, error } = await supabase.from('todos').select('*').order('created_at', { ascending: false });
    if (!error) setTasks(data || []);
    setLoading(false);
  };

  // --- タスク操作（addTask, toggleComplete, deleteTask は前と同じなので省略せず記述） ---
  const addTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskName) return alert('タスク名を入力してください');
    const { error } = await supabase.from('todos').insert([{
      title: taskName, sub_category: subCategory, start_date: startDate, end_date: endDate, is_completed: false,
    }]);
    if (error) alert('追加に失敗しました。');
    else { setTaskName(''); setSubCategory(''); setStartDate(''); setEndDate(''); fetchTasks(); }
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

  // --- ログインしていない時の画面 ---
  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100 p-4">
        <div className="bg-white p-8 rounded-2xl shadow-xl w-full max-w-md border">
          <h2 className="text-2xl font-bold mb-6 text-center text-gray-800">タスク管理にログイン</h2>
          <form onSubmit={handleLogin} className="space-y-4">
            <input type="email" placeholder="メールアドレス" className="w-full p-3 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500 text-gray-800" value={email} onChange={(e) => setEmail(e.target.value)} required />
            <input type="password" placeholder="パスワード" className="w-full p-3 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500 text-gray-800" value={password} onChange={(e) => setPassword(e.target.value)} required />
            <button type="submit" className="w-full bg-blue-600 text-white py-3 rounded-lg font-bold hover:bg-blue-700 transition">ログイン</button>
          </form>
        </div>
      </div>
    );
  }

  // --- ログインしている時の画面 ---
  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-8 text-gray-800">
      <div className="max-w-5xl mx-auto bg-white rounded-2xl shadow-lg border border-gray-200 p-6">
        
        {/* ヘッダーにログアウトボタンを追加 */}
        <div className="flex justify-between items-center mb-8 border-b pb-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">タスク管理システム</h1>
            <p className="text-xs text-gray-500 mt-1">{user.email} でログイン中</p>
          </div>
          <div className="flex gap-3">
            <button onClick={exportToExcel} className="flex items-center gap-2 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition text-sm">
              <FileText size={16} /> Excel
            </button>
            <button onClick={handleLogout} className="flex items-center gap-2 bg-gray-200 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-300 transition text-sm font-medium">
              <LogOut size={16} /> ログアウト
            </button>
          </div>
        </div>

        {/* 以降はタスク追加・検索・一覧（移動後のレイアウト） */}
        <form onSubmit={addTask} className="grid grid-cols-1 md:grid-cols-5 gap-3 mb-10 bg-blue-50 p-6 rounded-xl border border-blue-100 shadow-inner">
          <div className="md:col-span-2">
            <label className="block text-xs font-bold text-gray-500 mb-1">タスク名</label>
            <input placeholder="何をする？" value={taskName} onChange={(e) => setTaskName(e.target.value)} className="w-full p-2 border border-blue-200 rounded-lg outline-none" />
          </div>
          <div><label className="block text-xs font-bold text-gray-500 mb-1 text-blue-800">カテゴリ</label><input placeholder="デザイン" value={subCategory} onChange={(e) => setSubCategory(e.target.value)} className="w-full p-2 border border-blue-200 rounded-lg outline-none" /></div>
          <div><label className="block text-xs font-bold text-gray-500 mb-1 text-blue-800">開始日</label><input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="w-full p-2 border border-blue-200 rounded-lg outline-none" /></div>
          <div><label className="block text-xs font-bold text-gray-500 mb-1 text-blue-800">終了日</label><input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="w-full p-2 border border-blue-200 rounded-lg outline-none" /></div>
          <button type="submit" className="md:col-span-5 bg-blue-600 text-white py-3 rounded-lg hover:bg-blue-700 transition font-bold flex items-center justify-center gap-2">
            <Plus size={20} /> タスクを追加
          </button>
        </form>

        <div className="flex mb-6"><div className="relative flex-1 flex"><input type="text" placeholder="検索..." className="w-full p-3 border border-gray-300 rounded-l-xl focus:ring-2 focus:ring-blue-500 outline-none" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} /><button className="bg-blue-600 text-white px-6 rounded-r-xl"><Search size={20} /></button></div></div>

        <div className="flex gap-2 mb-6 border-b pb-1">
          {['all', 'active', 'completed'].map((tab: any) => (
            <button key={tab} onClick={() => setFilterTab(tab)} className={`px-4 py-2 text-sm font-bold transition ${filterTab === tab ? 'border-b-2 border-blue-600 text-blue-600' : 'text-gray-400'}`}>
              {tab === 'all' ? 'すべて' : tab === 'active' ? '未完了' : '完了'}
            </button>
          ))}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-gray-800">
            <thead>
              <tr className="bg-gray-100 border-b-2 border-gray-200">
                <th className="p-4 text-left w-16">状態</th>
                <th className="p-4 text-left">内容 / カテゴリ</th>
                <th className="p-4 text-left">期間</th>
                <th className="p-4 text-center">操作</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={4} className="p-8 text-center text-gray-400 italic font-medium">読み込み中...</td></tr>
              ) : filteredTasks.map((task: any) => (
                <tr key={task.id} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                  <td className="p-4"><button onClick={() => toggleComplete(task.id, task.is_completed)}>{task.is_completed ? <CheckCircle className="text-green-500" /> : <Circle className="text-gray-300 hover:text-blue-500" />}</button></td>
                  <td className="p-4"><div className={`font-bold ${task.is_completed ? 'line-through text-gray-400' : 'text-gray-900 font-extrabold'}`}>{task.title}</div><div className="text-xs text-blue-600 font-bold mt-1 uppercase bg-blue-50 inline-block px-1.5 py-0.5 rounded border border-blue-100">{task.sub_category || '---'}</div></td>
                  <td className="p-4 text-sm text-gray-600"><div className="flex flex-col"><span className="font-medium text-gray-700">{task.start_date || '-'}</span><span className="text-gray-500">{task.end_date || '-'}</span></div></td>
                  <td className="p-4 text-center"><button onClick={() => deleteTask(task.id)} className="text-red-200 hover:text-red-600 transition-colors"><Trash2 size={20} /></button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}