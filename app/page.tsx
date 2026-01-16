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
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  const fetchTodos = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      window.location.assign('/login');
      return;
    }
    const { data } = await supabase.from('todos').select('*').order('created_at', { ascending: true });
    if (data) setTodos(data);
    setLoading(false);
  };

  useEffect(() => {
    fetchTodos();
    const saved = localStorage.getItem("my_cats_v10");
    if (saved) setCatSettings(JSON.parse(saved));
  }, []);

  useEffect(() => {
    localStorage.setItem("my_cats_v10", JSON.stringify(catSettings));
  }, [catSettings]);

  const addTodo = async () => {
    const isNewCat = selectedCat === "NEW";
    const finalCat = isNewCat ? newCatInput.trim() : selectedCat;
    if (!input.trim() || !finalCat) return;

    if (isNewCat && !catSettings.find(c => c.name === finalCat)) {
      setCatSettings([...catSettings, { name: finalCat, color: colorInput }]);
    }

    const isNewSub = selectedSubCat === "NEW_SUB";
    const finalSub = isNewSub ? newSubCatInput.trim() : (selectedSubCat === "なし" ? "" : selectedSubCat);
    
    const { data: { user } } = await supabase.auth.getUser();

    await supabase.from('todos').insert([{ 
      text: input, category: finalCat, subCategory: finalSub, 
      deadline: dateInput || null, completed: false, user_id: user?.id 
    }]);

    setInput(""); setNewCatInput(""); setNewSubCatInput(""); setSelectedSubCat("なし");
    fetchTodos();
  };

  if (loading) return <div className="p-10 text-center font-bold">読み込み中...</div>;

  const allCats = Array.from(new Set([...catSettings.map(s => s.name), ...todos.map(t => t.category)]));
  // 既存の小カテゴリリストを取得
  const existingSubCats = Array.from(new Set(todos.map(t => t.subCategory).filter(s => s !== "")));

  return (
    <main className="min-h-screen bg-slate-50 p-4 sm:p-8">
      <div className="max-w-6xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-black tracking-tighter text-slate-800">ToDoリスト</h1>
          <button onClick={() => supabase.auth.signOut().then(() => window.location.assign('/login'))} className="bg-red-50 text-red-600 px-4 py-2 rounded-xl text-sm font-bold border border-red-100 transition hover:bg-red-100">ログアウト</button>
        </div>

        {/* 入力フォーム */}
        <div className="bg-white p-6 rounded-[32px] shadow-xl mb-10 border border-slate-100 max-w-2xl mx-auto space-y-5">
          <div>
            <label className="text-[10px] font-black text-slate-400 ml-1 uppercase tracking-widest">Task Name</label>
            <input className="w-full border-b-2 p-2 text-xl font-bold outline-none border-slate-200 focus:border-slate-800 transition" value={input} onChange={(e) => setInput(e.target.value)} placeholder="何をする？" />
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-black text-slate-400 ml-1 uppercase tracking-widest">Category</label>
              <select className="border border-slate-200 p-2 rounded-xl bg-white font-bold outline-none" value={selectedCat} onChange={(e) => setSelectedCat(e.target.value)}>
                {catSettings.map(c => <option key={c.name} value={c.name}>{c.name}</option>)}
                <option value="NEW">+ 新規カテゴリを作成</option>
              </select>
              {selectedCat === "NEW" && (
                <div className="mt-2 flex gap-2 animate-in fade-in slide-in-from-top-1">
                  <input className="flex-1 border border-slate-200 p-2 rounded-xl text-sm outline-none focus:border-slate-400" placeholder="カテゴリ名を入力" value={newCatInput} onChange={(e) => setNewCatInput(e.target.value)} />
                  <input type="color" className="w-10 h-10 border-none rounded-lg cursor-pointer bg-transparent" value={colorInput} onChange={(e) => setColorInput(e.target.value)} />
                </div>
              )}
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-black text-slate-400 ml-1 uppercase tracking-widest">Sub Category</label>
              <select className="border border-slate-200 p-2 rounded-xl bg-white font-bold outline-none" value={selectedSubCat} onChange={(e) => setSelectedSubCat(e.target.value)}>
                <option value="なし">なし</option>
                {existingSubCats.map(sub => <option key={sub} value={sub}>{sub}</option>)}
                <option value="NEW_SUB">+ 新規小カテゴリを作成</option>
              </select>
              {selectedSubCat === "NEW_SUB" && (
                <input className="mt-2 border border-slate-200 p-2 rounded-xl text-sm outline-none animate-in fade-in slide-in-from-top-1" placeholder="小カテゴリ名を入力" value={newSubCatInput} onChange={(e) => setNewSubCatInput(e.target.value)} />
              )}
            </div>
          </div>

          <div className="flex flex-col gap-1">
             <label className="text-[10px] font-black text-slate-400 ml-1 uppercase tracking-widest">Deadline</label>
             <input type="date" className="border border-slate-200 p-2 rounded-xl outline-none font-bold text-slate-600 w-full" value={dateInput} onChange={(e) => setDateInput(e.target.value)} />
          </div>

          <button onClick={addTodo} className="w-full bg-slate-800 text-white py-4 rounded-2xl font-black hover:bg-slate-700 transition active:scale-95 shadow-lg">追加する</button>
        </div>

        {/* タスク一覧 */}
        <div className="flex gap-6 overflow-x-auto pb-10 px-2 snap-x">
          {allCats.map(cat => {
            const setting = catSettings.find(s => s.name === cat) || { name: cat, color: "#cbd5e1" };
            const tasks = todos.filter(t => t.category === cat);
            return (
              <div key={cat} className="w-80 flex-shrink-0 snap-start">
                <div className="flex items-center justify-between mb-4 border-b-4 pb-2" style={{ borderColor: setting.color }}>
                  <h2 className="text-xl font-black text-slate-700 uppercase tracking-tighter">{cat}</h2>
                  <span className="text-white text-[10px] font-black px-2.5 py-1 rounded-full" style={{ backgroundColor: setting.color }}>{tasks.length}</span>
                </div>
                <div className="space-y-3">
                  {tasks.map(t => (
                    <div key={t.id} className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 hover:shadow-md transition group">
                      <div className="flex items-start gap-3">
                        <input type="checkbox" checked={t.completed} onChange={async () => {
                          await supabase.from('todos').update({ completed: !t.completed }).eq('id', t.id);
                          fetchTodos();
                        }} className="mt-1 w-5 h-5 accent-slate-800" />
                        <div className="flex-1 min-w-0">
                          <p className={`font-bold leading-tight ${t.completed ? 'line-through text-slate-300' : 'text-slate-700'}`}>{t.text}</p>
                          {t.subCategory && <div className="text-[9px] font-black text-slate-400 mt-1 uppercase tracking-widest">[{t.subCategory}]</div>}
                          {t.deadline && <div className="text-[10px] font-bold text-slate-400 mt-0.5 italic">📅 {t.deadline}</div>}
                        </div>
                        <button onClick={async () => {
                          await supabase.from('todos').delete().eq('id', t.id);
                          fetchTodos();
                        }} className="opacity-0 group-hover:opacity-100 text-slate-300 hover:text-red-500 transition px-1">✕</button>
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