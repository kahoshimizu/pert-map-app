"use client";

import { useState, useEffect } from 'react';
import * as XLSX from 'xlsx';
import { supabase } from '@/utils/supabase'; // パスを確認してください
import { useRouter } from 'next/navigation';

interface Todo {
  id: number;
  text: string;
  category: string;
  subCategory: string;
  deadline: string;
  completed: boolean;
  created_at?: string;
  user_id?: string;
}

interface CategorySetting {
  name: string;
  color: string;
}

export default function Home() {
  const router = useRouter();
  const [todos, setTodos] = useState<Todo[]>([]);
  const [catSettings, setCatSettings] = useState<CategorySetting[]>([
    { name: "PJ", color: "#f97316" },
    { name: "community", color: "#3b82f6" }
  ]);

  const [input, setInput] = useState("");
  const [selectedCat, setSelectedCat] = useState("PJ");
  const [newCatInput, setNewCatInput] = useState("");
  const [selectedSubCat, setSelectedSubCat] = useState("なし");
  const [newSubCatInput, setNewSubCatInput] = useState("");
  const [dateInput, setDateInput] = useState("");
  const [colorInput, setColorInput] = useState("#3b82f6");
  
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [filter, setFilter] = useState<'all' | 'active' | 'completed'>('all');
  const [loading, setLoading] = useState(true);

  // --- データの取得 ---
  const fetchTodos = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      router.push('/login');
      return;
    }

    const { data, error } = await supabase
      .from('todos')
      .select('*')
      .order('created_at', { ascending: true });
    
    if (!error) setTodos(data || []);
    setLoading(false);
  };

  useEffect(() => {
    fetchTodos();
    const savedCats = localStorage.getItem("my_cats_v10");
    if (savedCats) setCatSettings(JSON.parse(savedCats));
  }, []);

  // --- ログアウト ---
  const handleLogout = async () => {
    await supabase.auth.signOut();
    window.location.href = '/login';
  };

  // --- ToDo操作 (add, toggle, delete) ---
  const addTodo = async () => {
    setError("");
    const isNewCat = selectedCat === "NEW";
    const finalCatName = isNewCat ? newCatInput.trim() : selectedCat;

    if (!input.trim() || !finalCatName || !colorInput) {
      setError("入力が必要です");
      return;
    }

    if (isNewCat && !catSettings.find(c => c.name === finalCatName)) {
      setCatSettings([...catSettings, { name: finalCatName, color: colorInput }]);
    }

    const { data: { user } } = await supabase.auth.getUser();
    const { error: insertError } = await supabase.from('todos').insert([{ 
      text: input, 
      category: finalCatName, 
      subCategory: selectedSubCat === "なし" ? "" : (selectedSubCat === "NEW_SUB" ? newSubCatInput.trim() : selectedSubCat), 
      deadline: dateInput || null, 
      completed: false,
      user_id: user?.id
    }]);

    if (!insertError) {
      setInput(""); setNewCatInput(""); setNewSubCatInput(""); setSelectedSubCat("なし");
      fetchTodos();
    }
  };

  const toggleTodo = async (id: number, completed: boolean) => {
    await supabase.from('todos').update({ completed: !completed }).eq('id', id);
    fetchTodos();
  };

  const deleteTodo = async (id: number) => {
    await supabase.from('todos').delete().eq('id', id);
    fetchTodos();
  };

  // フィルタリング・Excel書き出しロジック
  const filteredTodos = todos.filter(todo => {
    const matchesSearch = todo.text.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          todo.category.toLowerCase().includes(searchQuery.toLowerCase());
    if (filter === 'active') return matchesSearch && !todo.completed;
    if (filter === 'completed') return matchesSearch && todo.completed;
    return matchesSearch;
  });

  const downloadExcel = () => {
    const data = filteredTodos.map(t => ({ "状態": t.completed ? "完了" : "未完了", "カテゴリ": t.category, "タスク名": t.text }));
    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Tasks");
    XLSX.writeFile(workbook, `todo_list.xlsx`);
  };

  const allCategoryNames = Array.from(new Set([...catSettings.map(s => s.name), ...todos.map(t => t.category)]));

  if (loading) return <div className="min-h-screen flex items-center justify-center font-bold text-slate-400">Loading...</div>;

  return (
    <main className="min-h-screen bg-slate-50 p-4 sm:p-8 text-slate-900 font-sans relative">
      <div className="max-w-[1400px] mx-auto">
        <div className="absolute top-4 right-4">
          <button onClick={handleLogout} className="bg-red-50 text-red-600 px-4 py-2 rounded-xl text-sm font-bold hover:bg-red-100 shadow-sm border border-red-100 transition">
            ログアウト
          </button>
        </div>

        <h1 className="text-3xl font-black mb-8 text-center text-slate-800 tracking-tighter uppercase">ToDoリスト</h1>

        {/* 入力エリア */}
        <div className="bg-white p-6 rounded-3xl shadow-xl mb-8 border border-slate-200 max-w-2xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="text-xs font-bold text-slate-400 ml-1">タスク名 *</label>
              <input className="w-full border-b-2 p-2 text-xl font-bold outline-none border-slate-200 focus:border-slate-800 transition" value={input} onChange={(e) => setInput(e.target.value)} placeholder="タスクを入力" />
            </div>
            {/* ...他、既存の入力セレクトボックスなどを配置... */}
            <div className="flex flex-col gap-1">
              <label className="text-xs font-bold text-slate-400">カテゴリ *</label>
              <select className="border border-slate-200 p-2 rounded-xl bg-white outline-none" value={selectedCat} onChange={(e) => setSelectedCat(e.target.value)}>
                {catSettings.map(cat => <option key={cat.name} value={cat.name}>{cat.name}</option>)}
                <option value="NEW">+ 新規カテゴリ...</option>
              </select>
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs font-bold text-slate-400">期限日</label>
              <input type="date" className="border border-slate-200 p-2 rounded-xl outline-none" value={dateInput} onChange={(e) => setDateInput(e.target.value)} />
            </div>
            <button onClick={addTodo} className="md:col-span-2 bg-slate-800 text-white py-4 rounded-2xl font-black hover:bg-slate-700 transition active:scale-95 shadow-lg">追加する</button>
          </div>
        </div>

        {/* 検索・フィルタ */}
        <div className="bg-white p-4 rounded-2xl shadow-md mb-8 flex flex-col md:flex-row items-center justify-between gap-4 border border-slate-100 px-6 font-bold">
          <input className="w-full md:w-64 bg-slate-50 border border-slate-200 p-2 rounded-xl outline-none" placeholder="🔍 検索..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
          <div className="flex bg-slate-100 p-1 rounded-xl">
            {(['all', 'active', 'completed'] as const).map((f) => (
              <button key={f} onClick={() => setFilter(f)} className={`px-4 py-1.5 rounded-lg text-sm transition ${filter === f ? 'bg-white shadow-sm text-slate-800' : 'text-slate-500'}`}>
                {f === 'all' ? 'すべて' : f === 'active' ? '未完了' : '完了済み'}
              </button>
            ))}
          </div>
          <button onClick={downloadExcel} className="bg-green-600 text-white px-6 py-2.5 rounded-xl text-sm hover:bg-green-700 transition">Excel出力</button>
        </div>

        {/* タスク一覧 */}
        <div className="flex flex-row gap-6 overflow-x-auto pb-8 snap-x px-2">
          {allCategoryNames.map(catName => {
            const setting = catSettings.find(s => s.name === catName) || { name: catName, color: "#cbd5e1" };
            const tasksInCat = filteredTodos.filter(t => t.category === catName);
            return (
              <section key={catName} className="flex-shrink-0 w-84 snap-start">
                <div className="flex items-center justify-between mb-4 border-b-4 pb-2" style={{ borderColor: setting.color }}>
                  <h2 className="text-xl font-black truncate text-slate-700 uppercase">{catName}</h2>
                  <span className="text-xs font-bold text-white px-2.5 py-1 rounded-full" style={{ backgroundColor: setting.color }}>{tasksInCat.length}</span>
                </div>
                <div className="flex flex-col gap-3">
                  {tasksInCat.map(todo => (
                    <div key={todo.id} className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 group">
                      <div className="flex items-start gap-3">
                        <input type="checkbox" checked={todo.completed} onChange={() => toggleTodo(todo.id, todo.completed)} className="mt-1.5 w-5 h-5 rounded-full accent-slate-800" />
                        <div className="flex-1 min-w-0">
                          <p className={`font-bold leading-tight break-words ${todo.completed ? 'line-through text-slate-300' : 'text-slate-700'}`}>{todo.text}</p>
                          {todo.deadline && <div className="text-[10px] mt-1 text-slate-400 font-bold">期限: {todo.deadline}</div>}
                        </div>
                        <button onClick={() => deleteTodo(todo.id)} className="opacity-0 group-hover:opacity-100 text-slate-300 hover:text-red-500 transition px-1">✕</button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      </div>
    </main>
  );
}