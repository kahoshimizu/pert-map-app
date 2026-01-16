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
    const saved = localStorage.getItem("todo_cats_v2026");
    if (saved) setCatSettings(JSON.parse(saved));
  }, []);

  useEffect(() => {
    if (catSettings.length > 0) {
      localStorage.setItem("todo_cats_v2026", JSON.stringify(catSettings));
    }
  }, [catSettings]);

  const addTodo = async () => {
    const isNewCat = selectedCat === "NEW";
    const finalCat = isNewCat ? newCatInput.trim() : selectedCat;
    if (!input.trim() || !finalCat) {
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
    const data = todos.map(t => ({ "状態": t.completed ? "完了" : "未完了", "カテゴリ": t.category, "小カテゴリ": t.subCategory, "タスク名": t.text, "期限": t.deadline }));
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
    <main className="min-h-screen p-4 sm:p-8 bg-gray-50">
      <div className="max-w-[1200px] mx-auto">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-xl font-bold text-gray-800">ToDoリスト</h1>
          <button onClick={() => supabase.auth.signOut().then(() => window.location.assign('/login'))} className="text-sm text-gray-500 hover:text-red-600">ログアウト</button>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm mb-8 border border-gray-200 space-y-4">
          <input className="w-full border-b border-gray-300 py-2 text-lg outline-none focus:border-blue-500" value={input} onChange={(e) => setInput(e.target.value)} placeholder="新しいタスクを入力..." />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <select className="border border-gray-300 p-2 rounded text-sm bg-white" value={selectedCat} onChange={(e) => setSelectedCat(e.target.value)}>
              <option value="">カテゴリを選択</option>
              {catSettings.map(c => <option key={c.name} value={c.name}>{c.name}</option>)}
              <option value="NEW">+ 新規カテゴリ作成</option>
            </select>
            <select className="border border-gray-300 p-2 rounded text-sm bg-white" value={selectedSubCat} onChange={(e) => setSelectedSubCat(e.target.value)}>
              <option value="なし">サブカテゴリなし</option>
              {existingSubCats.map(sub => <option key={sub} value={sub}>{sub}</option>)}
              <option value="NEW_SUB">+ 新規作成</option>
            </select>
          </div>
          {selectedCat === "NEW" && <div className="flex gap-2"><input className="flex-1 border border-gray-300 p-2 rounded text-sm" placeholder="新カテゴリ名" value={newCatInput} onChange={(e) => setNewCatInput(e.target.value)} /><input type="color" className="w-10 h-10 cursor-pointer" value={colorInput} onChange={(e) => setColorInput(e.target.value)} /></div>}
          {selectedSubCat === "NEW_SUB" && <input className="w-full border border-gray-300 p-2 rounded text-sm" placeholder="新サブカテゴリ名" value={newSubCatInput} onChange={(e) => setNewSubCatInput(e.target.value)} />}
          <input type="date" className="w-full border border-gray-300 p-2 rounded text-sm" value={dateInput} onChange={(e) => setDateInput(e.target.value)} />
          <button onClick={addTodo} className="w-full bg-blue-600 text-white py-2 rounded font-medium hover:bg-blue-700">追加する</button>
        </div>

        <div className="flex flex-col md:flex-row gap-4 mb-8">
          <input className="border border-gray-300 p-2 rounded text-sm flex-1" placeholder="検索..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
          <button onClick={downloadExcel} className="bg-green-600 text-white px-4 py-2 rounded text-sm">Excel出力</button>
        </div>

        <div className="flex gap-6 overflow-x-auto pb-4">
          {allCats.map(cat => {
            const setting = catSettings.find(s => s.name === cat) || { name: cat, color: "#9ca3af" };
            const tasks = filteredTodos.filter(t => t.category === cat);
            return (
              <div key={cat} className="w-72 flex-shrink-0">
                <div className="flex items-center gap-2 mb-4 border-b-2 pb-1" style={{ borderColor: setting.color }}>
                  <h2 className="font-bold text-gray-700">{cat}</h2>
                </div>
                <div className="space-y-2">
                  {tasks.map(t => (
                    <div key={t.id} className="bg-white p-3 rounded shadow-sm border border-gray-100 flex items-start gap-2">
                      <input type="checkbox" checked={t.completed} onChange={async () => { await supabase.from('todos').update({ completed: !t.completed }).eq('id', t.id); fetchTodos(); }} className="mt-1" />
                      <div className="flex-1 text-sm text-gray-700 break-words">{t.text}</div>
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