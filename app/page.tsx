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
  const [selectedCat, setSelectedCat] = useState(""); // 初期値は空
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
    const saved = localStorage.getItem("my_todo_cats_v13");
    if (saved) {
      setCatSettings(JSON.parse(saved));
    }
  }, []);

  useEffect(() => {
    if (catSettings.length > 0) {
      localStorage.setItem("my_todo_cats_v13", JSON.stringify(catSettings));
    }
  }, [catSettings]);

  const addTodo = async () => {
    const isNewCat = selectedCat === "NEW";
    const finalCat = isNewCat ? newCatInput.trim() : selectedCat;
    
    // バリデーション：タスク名とカテゴリ（必須項目）
    if (!input.trim() || !finalCat || finalCat === "") {
      alert("タスク名とカテゴリを入力してください");
      return;
    }

    if (isNewCat && !catSettings.find(c => c.name === finalCat)) {
      setCatSettings([...catSettings, { name: finalCat, color: colorInput }]);
    }

    const finalSub = selectedSubCat === "なし" ? "" : (selectedSubCat === "NEW_SUB" ? newSubCatInput.trim() : selectedSubCat);
    const { data: { user } } = await supabase.auth.getUser();

    await supabase.from('todos').insert([{ 
      text: input, category: finalCat, subCategory: finalSub, 
      deadline: dateInput || null, completed: false, user_id: user?.id 
    }]);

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
    const matchesSearch = todo.text.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          todo.category.toLowerCase().includes(searchQuery.toLowerCase());
    if (filter === 'active') return matchesSearch && !todo.completed;
    if (filter === 'completed') return matchesSearch && todo.completed;
    return matchesSearch;
  });

  const allCats = Array.from(new Set([...catSettings.map(s => s.name), ...todos.map(t => t.category)]));
  const existingSubCats = Array.from(new Set(todos.map(t => t.subCategory).filter(s => s !== "")));

  if (loading) return <div className="p-10 text-center font-black text-slate-300">読み込み中...</div>;

  return (
    <main className="min-h-screen bg-slate-50 p-4 sm:p-8">
      <div className="max-w-[1400px] mx-auto">
        <div className="flex justify-between items-center mb-10">
          <h1 className="text-4xl font-black tracking-tighter text-slate-800 uppercase">TODO LIST</h1>
          <button onClick={() => supabase.auth.signOut().then(() => window.location.assign('/login'))} className="bg-red-50 text-red-600 px-5 py-2 rounded-2xl text-xs font-black border border-red-100 hover:bg-red-100 transition">ログアウト</button>
        </div>

        {/* タスク入力エリア */}
        <div className="bg-white p-8 rounded-[40px] shadow-2xl mb-12 border border-slate-200 max-w-2xl mx-auto space-y-8">
          <div>
            <label className="text-[11px] font-black text-slate-400 ml-1 uppercase tracking-[0.2em] mb-2 block">タスク</label>
            <input 
              className="w-full border-b-4 p-2 text-2xl font-black outline-none border-slate-100 focus:border-slate-800 transition placeholder-slate-400 text-slate-800" 
              value={input} 
              onChange={(e) => setInput(e.target.value)} 
              placeholder="何をしますか？" 
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="flex flex-col">
              <label className="text-[11px] font-black text-slate-400 ml-1 uppercase tracking-[0.2em] mb-2 block">カテゴリ</label>
              <select 
                className="border-2 border-slate-100 p-3 rounded-2xl bg-white font-black text-slate-700 outline-none focus:border-slate-800" 
                value={selectedCat} 
                onChange={(e) => setSelectedCat(e.target.value)}
              >
                <option value="">選択してください</option>
                {catSettings.map(c => <option key={c.name} value={c.name}>{c.name}</option>)}
                <option value="NEW">+ 新規カテゴリを作成</option>
              </select>
              {selectedCat === "NEW" && (
                <div className="mt-4 flex items-center gap-3 animate-in fade-in zoom-in-95">
                  <input className="flex-1 border-2 border-slate-900 p-3 rounded-2xl font-black text-sm outline-none placeholder-slate-400" placeholder="カテゴリ名を入力" value={newCatInput} onChange={(e) => setNewCatInput(e.target.value)} />
                  <input type="color" className="w-14 h-14 border-2 border-slate-900 rounded-2xl cursor-pointer p-1 bg-white shadow-sm" value={colorInput} onChange={(e) => setColorInput(e.target.value)} />
                </div>
              )}
            </div>

            <div className="flex flex-col">
              <label className="text-[11px] font-black text-slate-400 ml-1 uppercase tracking-[0.2em] mb-2 block">サブカテゴリ (任意)</label>
              <select className="border-2 border-slate-100 p-3 rounded-2xl bg-white font-black text-slate-700 outline-none focus:border-slate-800" value={selectedSubCat} onChange={(e) => setSelectedSubCat(e.target.value)}>
                <option value="なし">なし</option>
                {existingSubCats.map(sub => <option key={sub} value={sub}>{sub}</option>)}
                <option value="NEW_SUB">+ 新規作成</option>
              </select>
              {selectedSubCat === "NEW_SUB" && <input className="mt-3 border-2 border-slate-800 p-3 rounded-2xl font-black text-sm outline-none animate-in fade-in placeholder-slate-400" placeholder="サブカテゴリ名" value={newSubCatInput} onChange={(e) => setNewSubCatInput(e.target.value)} />}
            </div>
          </div>

          <div>
            <label className="text-[11px] font-black text-slate-400 ml-1 uppercase tracking-[0.2em] mb-2 block">期限 (任意)</label>
            <input type="date" className="w-full border-2 border-slate-100 p-3 rounded-2xl font-black text-slate-700 outline-none focus:border-slate-800" value={dateInput} onChange={(e) => setDateInput(e.target.value)} />
          </div>

          <button onClick={addTodo} className="w-full bg-slate-900 text-white py-5 rounded-3xl font-black text-lg hover:bg-slate-700 transition active:scale-[0.98] shadow-xl uppercase tracking-widest">追加する</button>
        </div>

        {/* 検索・フィルタ・出力 */}
        <div className="bg-white p-5 rounded-3xl shadow-lg mb-12 flex flex-col lg:flex-row items-center justify-between gap-6 border border-slate-100 px-8">
          <input className="w-full lg:w-80 bg-slate-50 border-2 border-slate-100 p-3 rounded-2xl outline-none font-black placeholder-slate-400 focus:border-slate-800 transition" placeholder="タスクを検索..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
          <div className="flex bg-slate-100 p-1.5 rounded-2xl">
            {(['all', 'active', 'completed'] as const).map((f) => (
              <button key={f} onClick={() => setFilter(f)} className={`px-6 py-2 rounded-xl text-[10px] font-black transition ${filter === f ? 'bg-white shadow-md text-slate-900' : 'text-slate-400 hover:text-slate-600'}`}>
                {f === 'all' ? 'すべて' : f === 'active' ? '未完了' : '完了'}
              </button>
            ))}
          </div>
          <button onClick={downloadExcel} className="w-full lg:w-auto bg-green-500 text-white px-8 py-3 rounded-2xl text-[10px] font-black hover:bg-green-600 transition shadow-lg">エクセル形式で出力</button>
        </div>

        {/* かんばんボード形式（横スクロール） */}
        <div className="flex gap-8 overflow-x-auto pb-12 snap-x">
          {allCats.map(cat => {
            const setting = catSettings.find(s => s.name === cat) || { name: cat, color: "#cbd5e1" };
            const tasks = filteredTodos.filter(t => t.category === cat);
            if (tasks.length === 0 && searchQuery) return null;
            return (
              <div key={cat} className="w-80 flex-shrink-0 snap-start">
                <div className="flex items-center justify-between mb-6 border-b-[6px] pb-2" style={{ borderColor: setting.color }}>
                  <h2 className="text-2xl font-black text-slate-800 uppercase tracking-tighter truncate">{cat}</h2>
                  <span className="text-white text-[11px] font-black px-3 py-1 rounded-lg" style={{ backgroundColor: setting.color }}>{tasks.length}</span>
                </div>
                <div className="space-y-4">
                  {tasks.map(t => (
                    <div key={t.id} className="bg-white p-5 rounded-[24px] shadow-sm border border-slate-100 group hover:shadow-xl hover:-translate-y-1 transition-all duration-300">
                      <div className="flex items-start gap-4">
                        <input type="checkbox" checked={t.completed} onChange={async () => {
                          await supabase.from('todos').update({ completed: !t.completed }).eq('id', t.id);
                          fetchTodos();
                        }} className="mt-1.5 w-6 h-6 rounded-lg accent-slate-900 cursor-pointer" />
                        <div className="flex-1 min-w-0">
                          <p className={`text-base font-black leading-tight break-words ${t.completed ? 'line-through text-slate-200' : 'text-slate-800'}`}>{t.text}</p>
                          {t.subCategory && <div className="text-[10px] font-black text-slate-300 mt-2 uppercase tracking-[0.15em]">[{t.subCategory}]</div>}
                          {t.deadline && <div className="text-[10px] font-black text-slate-300 mt-1 uppercase tracking-tighter">期限: {t.deadline}</div>}
                        </div>
                        <button onClick={async () => { if(confirm("削除しますか？")) { await supabase.from('todos').delete().eq('id', t.id); fetchTodos(); } }} className="opacity-0 group-hover:opacity-100 text-slate-200 hover:text-red-500 transition-all font-black text-lg">×</button>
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