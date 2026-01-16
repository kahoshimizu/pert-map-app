"use client";

import { useState, useEffect } from 'react';
import * as XLSX from 'xlsx';
import { supabase } from '@/utils/supabase';

interface Todo {
  id: number;
  text: string;
  category: string;
  subCategory: string;
  deadline: string;
  completed: boolean;
  user_id?: string;
}

interface CategorySetting {
  name: string;
  color: string;
}

export default function Home() {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [catSettings, setCatSettings] = useState<CategorySetting[]>([]);
  const [input, setInput] = useState("");
  const [selectedCat, setSelectedCat] = useState("");
  const [newCatInput, setNewCatInput] = useState("");
  const [selectedSubCat, setSelectedSubCat] = useState("なし");
  const [newSubCatInput, setNewSubCatInput] = useState("");
  const [dateInput, setDateInput] = useState("");
  const [colorInput, setColorInput] = useState("#3b82f6");
  const [searchQuery, setSearchQuery] = useState("");
  const [filter, setFilter] = useState<'all' | 'active' | 'completed'>('all');
  const [loading, setLoading] = useState(true);

  const fetchTodos = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) { window.location.assign('/login'); return; }
    const { data } = await supabase.from('todos').select('*').order('created_at', { ascending: true });
    if (data) setTodos(data);
    setLoading(false);
  };

  useEffect(() => {
    fetchTodos();
    const saved = localStorage.getItem("todo_cats_neutral");
    if (saved) {
      const parsed = JSON.parse(saved);
      setCatSettings(parsed);
    }
  }, []);

  useEffect(() => {
    if (catSettings.length > 0) {
      localStorage.setItem("todo_cats_neutral", JSON.stringify(catSettings));
    }
  }, [catSettings]);

  const addTodo = async () => {
    const isNewCat = selectedCat === "NEW";
    const finalCat = isNewCat ? newCatInput.trim() : selectedCat;
    if (!input.trim() || !finalCat || finalCat === "") {
      alert("タスク名とカテゴリを入力してください");
      return;
    }
    if (isNewCat && !catSettings.find(c => c.name === finalCat)) {
      setCatSettings([...catSettings, { name: finalCat, color: colorInput }]);
    }
    const finalSub = selectedSubCat === "なし" ? "" : (selectedSubCat === "NEW_SUB" ? newSubCatInput.trim() : selectedSubCat);
    const { data: { user } } = await supabase.auth.getUser();
    await supabase.from('todos').insert([{ text: input, category: finalCat, subCategory: finalSub, deadline: dateInput || null, completed: false, user_id: user?.id }]);
    setInput(""); setNewCatInput(""); setNewSubCatInput(""); setSelectedSubCat("なし");
    fetchTodos();
  };

  const downloadExcel = () => {
    const data = filteredTodos.map(t => ({ "状態": t.completed ? "完了" : "未完了", "カテゴリ": t.category, "小カテゴリ": t.subCategory, "タスク名": t.text, "期限": t.deadline }));
    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Tasks");
    XLSX.writeFile(workbook, `todo_list.xlsx`);
  };

  const filteredTodos = todos.filter(todo => {
    const matchesSearch = todo.text.toLowerCase().includes(searchQuery.toLowerCase()) || todo.category.toLowerCase().includes(searchQuery.toLowerCase());
    if (filter === 'active') return matchesSearch && !todo.completed;
    if (filter === 'completed') return matchesSearch && todo.completed;
    return matchesSearch;
  });

  const allCats = Array.from(new Set([...catSettings.map(s => s.name), ...todos.map(t => t.category)]));
  const existingSubCats = Array.from(new Set(todos.map(t => t.subCategory).filter(s => s !== "")));

  if (loading) return <div className="p-10 text-center text-gray-400">読み込み中...</div>;

  return (
    <main className="min-h-screen p-4 sm:p-8">
      <div className="max-w-[1200px] mx-auto">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-xl font-bold text-gray-800">ToDoリスト</h1>
          <button onClick={() => supabase.auth.signOut().then(() => window.location.assign('/login'))} className="text-sm text-gray-500 hover:text-red-600 transition">ログアウト</button>
        </div>

        {/* タスク入力 */}
        <div className="bg-white p-6 rounded-lg shadow-sm mb-8 border border-gray-200">
          <div className="grid grid-cols-1 gap-6">
            <div>
              <label className="text-xs font-semibold text-gray-500 mb-1 block">タスク内容</label>
              <input className="w-full border-b border-gray-300 py-2 text-lg outline-none focus:border-blue-500 transition" value={input} onChange={(e) => setInput(e.target.value)} placeholder="何をする予定ですか？" />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-semibold text-gray-500 mb-1 block">カテゴリ</label>
                <select className="w-full border border-gray-300 p-2 rounded bg-white text-sm outline-none focus:ring-1 focus:ring-blue-500" value={selectedCat} onChange={(e) => setSelectedCat(e.target.value)}>
                  <option value="">選択してください</option>
                  {catSettings.map(c => <option key={c.name} value={c.name}>{c.name}</option>)}
                  <option value="NEW">+ 新規カテゴリ作成</option>
                </select>
                {selectedCat === "NEW" && (
                  <div className="mt-2 flex gap-2">
                    <input className="flex-1 border border-gray-300 p-2 rounded text-sm" placeholder="カテゴリ名" value={newCatInput} onChange={(e) => setNewCatInput(e.target.value)} />
                    <input type="color" className="w-10 h-10 border border-gray-300 rounded cursor-pointer p-0.5" value={colorInput} onChange={(e) => setColorInput(e.target.value)} />
                  </div>
                )}
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-500 mb-1 block">サブカテゴリ（任意）</label>
                <select className="w-full border border-gray-300 p-2 rounded bg-white text-sm outline-none focus:ring-1 focus:ring-blue-500" value={selectedSubCat} onChange={(e) => setSelectedSubCat(e.target.value)}>
                  <option value="なし">なし</option>
                  {existingSubCats.map(sub => <option key={sub} value={sub}>{sub}</option>)}
                  <option value="NEW_SUB">+ 新規作成</option>
                </select>
                {selectedSubCat === "NEW_SUB" && <input className="mt-2 w-full border border-gray-300 p-2 rounded text-sm" placeholder="サブカテゴリ名" value={newSubCatInput} onChange={(e) => setNewSubCatInput(e.target.value)} />}
              </div>
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-500 mb-1 block">期限（任意）</label>
              <input type="date" className="w-full border border-gray-300 p-2 rounded text-sm outline-none" value={dateInput} onChange={(e) => setDateInput(e.target.value)} />
            </div>
            <button onClick={addTodo} className="bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 transition font-medium shadow-sm">タスクを追加する</button>
          </div>
        </div>

        {/* 操作パネル */}
        <div className="flex flex-col md:flex-row items-center gap-4 mb-8">
          <input className="w-full md:w-64 border border-gray-300 p-2 rounded-lg text-sm bg-white outline-none focus:ring-1 focus:ring-blue-500" placeholder="タスクを検索..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
          <div className="flex border border-gray-300 rounded-lg overflow-hidden bg-white">
            {(['all', 'active', 'completed'] as const).map((f) => (
              <button key={f} onClick={() => setFilter(f)} className={`px-4 py-2 text-xs font-medium transition ${filter === f ? 'bg-gray-100 text-blue-600' : 'text-gray-500 hover:bg-gray-50'}`}>
                {f === 'all' ? 'すべて' : f === 'active' ? '未完了' : '完了'}
              </button>
            ))}
          </div>
          <button onClick={downloadExcel} className="w-full md:w-auto ml-auto bg-green-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-green-700 transition">Excel形式で出力</button>
        </div>

        {/* ボード表示 */}
        <div className="flex gap-6 overflow-x-auto pb-6">
          {allCats.map(cat => {
            const setting = catSettings.find(s => s.name === cat) || { name: cat, color: "#9ca3af" };
            const tasks = filteredTodos.filter(t => t.category === cat);
            if (tasks.length === 0 && searchQuery) return null;
            return (
              <div key={cat} className="w-72 flex-shrink-0">
                <div className="flex items-center gap-2 mb-4 border-b-2 pb-2" style={{ borderColor: setting.color }}>
                  <h2 className="font-bold text-gray-700 truncate">{cat}</h2>
                  <span className="text-[10px] bg-gray-200 text-gray-600 px-2 py-0.5 rounded-full">{tasks.length}</span>
                </div>
                <div className="space-y-3">
                  {tasks.map(t => (
                    <div key={t.id} className="bg-white p-3 rounded-lg shadow-sm border border-gray-100 group">
                      <div className="flex items-start gap-3">
                        <input type="checkbox" checked={t.completed} onChange={async () => { await supabase.from('todos').update({ completed: !t.completed }).eq('id', t.id); fetchTodos(); }} className="mt-1 w-4 h-4 rounded border-gray-300 accent-blue-600" />
                        <div className="flex-1 min-w-0">
                          <p className={`text-sm leading-snug break-words ${t.completed ? 'line-through text-gray-300' : 'text-gray-700'}`}>{t.text}</p>
                          {(t.subCategory || t.deadline) && (
                            <div className="flex flex-wrap gap-2 mt-2">
                              {t.subCategory && <span className="text-[10px] bg-gray-100 text-gray-500 px-1.5 py-0.5 rounded">{t.subCategory}</span>}
                              {t.deadline && <span className="text-[10px] text-gray-400 italic">📅 {t.deadline}</span>}
                            </div>
                          )}
                        </div>
                        <button onClick={async () => { if(confirm("削除しますか？")) { await supabase.from('todos').delete().eq('id', t.id); fetchTodos(); } }} className="opacity-0 group-hover:opacity-100 text-gray-300 hover:text-red-500 transition text-sm">✕</button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </main>
  );
}