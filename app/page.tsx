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
  created_at?: string;
  user_id?: string;
}

interface CategorySetting {
  name: string;
  color: string;
}

export default function Home() {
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
  
  const [searchQuery, setSearchQuery] = useState("");
  const [filter, setFilter] = useState<'all' | 'active' | 'completed'>('all');
  const [loading, setLoading] = useState(true);

  // データの取得とセッションチェック
  const fetchTodos = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      window.location.assign('/login');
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

  useEffect(() => {
    localStorage.setItem("my_cats_v10", JSON.stringify(catSettings));
  }, [catSettings]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    window.location.assign('/login');
  };

  const addTodo = async () => {
    const isNewCat = selectedCat === "NEW";
    const finalCatName = isNewCat ? newCatInput.trim() : selectedCat;

    if (!input.trim() || !finalCatName) return;

    if (isNewCat && !catSettings.find(c => c.name === finalCatName)) {
      setCatSettings([...catSettings, { name: finalCatName, color: colorInput }]);
    }

    const finalSubCat = selectedSubCat === "なし" ? "" : (selectedSubCat === "NEW_SUB" ? newSubCatInput.trim() : selectedSubCat);

    const { data: { user } } = await supabase.auth.getUser();
    const { error: insertError } = await supabase.from('todos').insert([{ 
      text: input, 
      category: finalCatName, 
      subCategory: finalSubCat, 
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
    if(!confirm("削除しますか？")) return;
    await supabase.from('todos').delete().eq('id', id);
    fetchTodos();
  };

  const downloadExcel = () => {
    const data = filteredTodos.map(t => ({ 
      "状態": t.completed ? "完了" : "未完了", 
      "カテゴリ": t.category, 
      "小カテゴリ": t.subCategory, 
      "タスク名": t.text, 
      "期限": t.deadline 
    }));
    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Tasks");
    XLSX.writeFile(workbook, `todo_list.xlsx`);
  };

  const filteredTodos = todos.filter(todo => {
    const matchesSearch = todo.text.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          todo.category.toLowerCase().includes(searchQuery.toLowerCase());
    if (filter === 'active') return matchesSearch && !todo.completed;
    if (filter === 'completed') return matchesSearch && todo.completed;
    return matchesSearch;
  });

  const allCategoryNames = Array.from(new Set([...catSettings.map(s => s.name), ...todos.map(t => t.category)]));
  const existingSubCats = Array.from(new Set(todos.filter(t => t.subCategory).map(t => t.subCategory)));

  if (loading) return <div className="min-h-screen flex items-center justify-center font-black text-slate-300">LOADING...</div>;

  return (
    <main className="min-h-screen bg-slate-50 p-4 sm:p-8 relative">
      <div className="max-w-[1400px] mx-auto">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-black text-slate-800 uppercase italic tracking-tighter">ToDo List</h1>
          <button onClick={handleLogout} className="bg-red-50 text-red-600 px-4 py-2 rounded-xl text-xs font-black hover:bg-red-100 border border-red-100 transition uppercase">Logout</button>
        </div>

        {/* 入力エリア */}
        <div className="bg-white p-6 rounded-[32px] shadow-xl mb-8 border border-slate-200 max-w-2xl mx-auto space-y-6">
          <div>
            <label className="text-[10px] font-black text-slate-400 ml-1 uppercase tracking-widest block mb-1">Task Name</label>
            <input className="w-full border-b-2 p-2 text-xl font-bold outline-none border-slate-200 focus:border-slate-800 transition placeholder-slate-200" value={input} onChange={(e) => setInput(e.target.value)} placeholder="WHAT NEEDS TO BE DONE?" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-black text-slate-400 ml-1 uppercase tracking-widest">Category</label>
              <select className="border border-slate-200 p-2 rounded-xl bg-white font-bold outline-none" value={selectedCat} onChange={(e) => setSelectedCat(e.target.value)}>
                {catSettings.map(cat => <option key={cat.name} value={cat.name}>{cat.name}</option>)}
                <option value="NEW">+ 新規カテゴリ...</option>
              </select>
              {selectedCat === "NEW" && (
                <div className="mt-2 flex gap-2 animate-in fade-in slide-in-from-top-1">
                  <input className="flex-1 border border-slate-200 p-2 rounded-xl outline-none text-sm font-bold" placeholder="カテゴリ名" value={newCatInput} onChange={(e) => setNewCatInput(e.target.value)} />
                  <input type="color" className="w-10 h-10 border-none rounded-lg cursor-pointer bg-transparent" value={colorInput} onChange={(e) => setColorInput(e.target.value)} />
                </div>
              )}
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-black text-slate-400 ml-1 uppercase tracking-widest">Sub Category</label>
              <select className="border border-slate-200 p-2 rounded-xl bg-white font-bold outline-none" value={selectedSubCat} onChange={(e) => setSelectedSubCat(e.target.value)}>
                <option value="なし">なし</option>
                {existingSubCats.map(sub => <option key={sub} value={sub}>{sub}</option>)}
                <option value="NEW_SUB">+ 新規小カテゴリ...</option>
              </select>
              {selectedSubCat === "NEW_SUB" && (
                <input className="mt-2 border border-slate-200 p-2 rounded-xl outline-none text-sm font-bold" placeholder="小カテゴリ名" value={newSubCatInput} onChange={(e) => setNewSubCatInput(e.target.value)} />
              )}
            </div>
          </div>

          <div>
            <label className="text-[10px] font-black text-slate-400 ml-1 uppercase tracking-widest block mb-1">Deadline</label>
            <input type="date" className="w-full border border-slate-200 p-2 rounded-xl outline-none font-bold text-slate-600" value={dateInput} onChange={(e) => setDateInput(e.target.value)} />
          </div>

          <button onClick={addTodo} className="w-full bg-slate-800 text-white py-4 rounded-2xl font-black hover:bg-slate-700 transition active:scale-95 shadow-lg uppercase tracking-widest">Add Task</button>
        </div>

        {/* 検索・フィルタ・Excel */}
        <div className="bg-white p-4 rounded-2xl shadow-md mb-8 flex flex-col md:flex-row items-center justify-between gap-4 border border-slate-100 px-6">
          <input className="w-full md:w-64 bg-slate-50 border border-slate-200 p-2 rounded-xl outline-none font-bold" placeholder="🔍 SEARCH..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
          <div className="flex bg-slate-100 p-1 rounded-xl">
            {(['all', 'active', 'completed'] as const).map((f) => (
              <button key={f} onClick={() => setFilter(f)} className={`px-4 py-1.5 rounded-lg text-xs font-black transition uppercase ${filter === f ? 'bg-white shadow-sm text-slate-800' : 'text-slate-400 hover:text-slate-600'}`}>
                {f === 'all' ? 'All' : f === 'active' ? 'Active' : 'Done'}
              </button>
            ))}
          </div>
          <button onClick={downloadExcel} className="bg-green-600 text-white px-6 py-2 rounded-xl text-xs font-black hover:bg-green-700 transition uppercase shadow-lg shadow-green-100">Excel Export</button>
        </div>

        {/* タスク一覧（横スクロール） */}
        <div className="flex gap-6 overflow-x-auto pb-8 snap-x px-2">
          {allCategoryNames.map(catName => {
            const setting = catSettings.find(s => s.name === catName) || { name: catName, color: "#cbd5e1" };
            const tasksInCat = filteredTodos.filter(t => t.category === catName);
            return (
              <section key={catName} className="flex-shrink-0 w-80 snap-start">
                <div className="flex items-center justify-between mb-4 border-b-4 pb-2" style={{ borderColor: setting.color }}>
                  <h2 className="text-xl font-black text-slate-700 uppercase tracking-tighter truncate">{catName}</h2>
                  <span className="text-[10px] font-black text-white px-2.5 py-1 rounded-full" style={{ backgroundColor: setting.color }}>{tasksInCat.length}</span>
                </div>
                <div className="flex flex-col gap-3">
                  {tasksInCat.map(todo => (
                    <div key={todo.id} className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 group hover:shadow-md transition">
                      <div className="flex items-start gap-3">
                        <input type="checkbox" checked={todo.completed} onChange={() => toggleTodo(todo.id, todo.completed)} className="mt-1.5 w-5 h-5 rounded-full accent-slate-800" />
                        <div className="flex-1 min-w-0">
                          <p className={`font-bold leading-tight break-words ${todo.completed ? 'line-through text-slate-200' : 'text-slate-700'}`}>{todo.text}</p>
                          {todo.subCategory && <div className="text-[9px] mt-1 text-slate-300 font-black uppercase tracking-widest">[{todo.subCategory}]</div>}
                          {todo.deadline && <div className="text-[10px] mt-0.5 text-slate-300 font-bold italic">📅 {todo.deadline}</div>}
                        </div>
                        <button onClick={() => deleteTodo(todo.id)} className="opacity-0 group-hover:opacity-100 text-slate-300 hover:text-red-500 transition px-1 font-black">✕</button>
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