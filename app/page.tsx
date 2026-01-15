"use client";

import { useState, useEffect } from 'react';
import * as XLSX from 'xlsx';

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
  const [catSettings, setCatSettings] = useState<CategorySetting[]>([
    { name: "PJ", color: "#f97316" }, // 「JMB」→「PJ」へ修正
    { name: "community", color: "#3b82f6" } // 「foobar」→「community」へ修正
  ]);

  const [input, setInput] = useState("");
  const [selectedCat, setSelectedCat] = useState("PJ"); // 初期値を「PJ」へ修正
  const [newCatInput, setNewCatInput] = useState("");
  const [selectedSubCat, setSelectedSubCat] = useState("なし");
  const [newSubCatInput, setNewSubCatInput] = useState("");
  const [dateInput, setDateInput] = useState("");
  const [colorInput, setColorInput] = useState("#3b82f6");
  
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [filter, setFilter] = useState<'all' | 'active' | 'completed'>('all');
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    // 以前のバージョン（v9）のデータがある場合は読み込まれます
    const savedTodos = localStorage.getItem("my_todos_v9");
    const savedCats = localStorage.getItem("my_cats_v9");
    if (savedTodos) setTodos(JSON.parse(savedTodos));
    if (savedCats) setCatSettings(JSON.parse(savedCats));
    setIsLoaded(true);
  }, []);

  useEffect(() => {
    if (isLoaded) {
      localStorage.setItem("my_todos_v9", JSON.stringify(todos));
      localStorage.setItem("my_cats_v9", JSON.stringify(catSettings));
    }
  }, [todos, catSettings, isLoaded]);

  useEffect(() => {
    const currentSetting = catSettings.find(c => c.name === selectedCat);
    if (currentSetting) setColorInput(currentSetting.color);
    setSelectedSubCat("なし");
    setNewSubCatInput("");
  }, [selectedCat, catSettings]);

  const subCategoriesForSelectedCat = Array.from(
    new Set(todos.filter(t => t.category === selectedCat).map(t => t.subCategory).filter(s => s !== ""))
  );

  const addTodo = () => {
    setError("");
    const isNewCat = selectedCat === "NEW";
    const finalCatName = isNewCat ? newCatInput.trim() : selectedCat;

    if (!input.trim() || !finalCatName || !colorInput) {
      setError("入力が必要です");
      return;
    }

    let finalCat = selectedCat;
    if (isNewCat) {
      finalCat = newCatInput.trim();
      if (!catSettings.find(c => c.name === finalCat)) {
        setCatSettings([...catSettings, { name: finalCat, color: colorInput }]);
      }
    } else {
      setCatSettings(catSettings.map(c => c.name === finalCat ? { ...c, color: colorInput } : c));
    }

    let finalSubCat = selectedSubCat === "なし" ? "" : selectedSubCat;
    if (selectedSubCat === "NEW_SUB") finalSubCat = newSubCatInput.trim();

    const newTodo: Todo = { id: Date.now(), text: input, category: finalCat, subCategory: finalSubCat, deadline: dateInput, completed: false };
    setTodos([...todos, newTodo]);
    setInput("");
    setNewCatInput("");
    setNewSubCatInput("");
    setSelectedSubCat("なし");
  };

  const filteredTodos = todos.filter(todo => {
    const matchesSearch = todo.text.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          todo.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          todo.subCategory.toLowerCase().includes(searchQuery.toLowerCase());
    if (filter === 'active') return matchesSearch && !todo.completed;
    if (filter === 'completed') return matchesSearch && todo.completed;
    return matchesSearch;
  });

  const downloadExcel = () => {
    const data = filteredTodos.map(t => ({
      "状態": t.completed ? "完了" : "未完了",
      "カテゴリ": t.category,
      "小カテゴリ": t.subCategory,
      "タスク名": t.text,
      "期限": t.deadline || "なし"
    }));
    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Tasks");
    XLSX.writeFile(workbook, `todo_list_${filter}.xlsx`);
  };

  const allCategoryNames = Array.from(new Set([...catSettings.map(s => s.name)]));

  if (!isLoaded) return null;

  return (
    <main className="min-h-screen bg-slate-50 p-4 sm:p-8 text-slate-900 font-sans">
      <div className="max-w-[1400px] mx-auto">
        <h1 className="text-3xl font-black mb-8 text-center text-slate-800 tracking-tighter">ToDoリスト</h1>

        <div className="bg-white p-6 rounded-3xl shadow-xl mb-8 border border-slate-200 max-w-2xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="text-xs font-bold text-slate-400 ml-1">タスク名 *</label>
              <input 
                className={`w-full border-b-2 p-2 text-xl font-bold outline-none transition ${error && !input ? 'border-red-400 bg-red-50' : 'border-slate-200 focus:border-blue-500'}`}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="タスクを入力"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs font-bold text-slate-400">カテゴリ *</label>
              <select className="border border-slate-200 p-2 rounded-xl bg-white outline-none" value={selectedCat} onChange={(e) => setSelectedCat(e.target.value)}>
                {catSettings.map(cat => <option key={cat.name} value={cat.name}>{cat.name}</option>)}
                <option value="NEW">+ 新規カテゴリ...</option>
              </select>
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs font-bold text-slate-400">カテゴリの色 *</label>
              <input type="color" className="w-full h-10 border border-slate-200 rounded-xl cursor-pointer bg-white p-1" value={colorInput} onChange={(e) => setColorInput(e.target.value)} />
            </div>
            {selectedCat === "NEW" && (
              <div className="md:col-span-2">
                <input className="w-full border p-2 rounded-xl outline-none border-blue-200 bg-blue-50" value={newCatInput} onChange={(e) => setNewCatInput(e.target.value)} placeholder="新規カテゴリ名を入力" />
              </div>
            )}
            <div className="flex flex-col gap-1">
              <label className="text-xs font-bold text-slate-400">小カテゴリ ({selectedCat})</label>
              <select className="border border-slate-200 p-2 rounded-xl bg-white outline-none" value={selectedSubCat} onChange={(e) => setSelectedSubCat(e.target.value)}>
                <option value="なし">なし</option>
                {subCategoriesForSelectedCat.map(sub => <option key={sub} value={sub}>{sub}</option>)}
                <option value="NEW_SUB">+ 新規小カテゴリ...</option>
              </select>
            </div>
            {selectedSubCat === "NEW_SUB" && (
              <input className="border border-blue-200 p-2 rounded-xl outline-none bg-blue-50 mt-5" value={newSubCatInput} onChange={(e) => setNewSubCatInput(e.target.value)} placeholder="小カテゴリ名" />
            )}
            <div className="flex flex-col gap-1">
              <label className="text-xs font-bold text-slate-400">期限日</label>
              <input type="date" className="border border-slate-200 p-2 rounded-xl outline-none" value={dateInput} onChange={(e) => setDateInput(e.target.value)} />
            </div>
            {error && <div className="md:col-span-2 text-red-500 text-sm font-bold text-center mt-2">⚠️ {error}</div>}
            <button onClick={addTodo} className="md:col-span-2 bg-slate-800 text-white py-4 rounded-2xl font-black hover:bg-slate-700 transition active:scale-95 shadow-lg">追加する</button>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl shadow-md mb-8 flex flex-col md:flex-row items-center justify-between gap-4 border border-slate-100 px-6 font-bold">
          <input className="w-full md:w-64 bg-slate-50 border border-slate-200 p-2 rounded-xl outline-none" placeholder="🔍 検索..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
          <div className="flex bg-slate-100 p-1 rounded-xl">
            {(['all', 'active', 'completed'] as const).map((f) => (
              <button key={f} onClick={() => setFilter(f)} className={`px-4 py-1.5 rounded-lg text-sm transition ${filter === f ? 'bg-white shadow-sm text-slate-800' : 'text-slate-500'}`}>
                {f === 'all' ? 'すべて' : f === 'active' ? '未完了' : '完了済み'}
              </button>
            ))}
          </div>
          <button onClick={downloadExcel} className="w-full md:w-auto bg-green-600 text-white px-6 py-2.5 rounded-xl text-sm hover:bg-green-700 transition flex items-center justify-center gap-2 shadow-sm">
            Excelで書き出し (.xlsx)
          </button>
        </div>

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
                        <input type="checkbox" checked={todo.completed} onChange={() => setTodos(todos.map(t => t.id === todo.id ? {...t, completed: !t.completed} : t))} className="mt-1.5 w-5 h-5 rounded-full accent-slate-800" />
                        <div className="flex-1 min-w-0">
                          {todo.subCategory && <div className="text-[10px] font-black text-slate-400 uppercase mb-1 tracking-widest">{todo.subCategory}</div>}
                          <p className={`font-bold leading-tight break-words ${todo.completed ? 'line-through text-slate-300' : 'text-slate-700'}`}>{todo.text}</p>
                          {todo.deadline && <div className="text-[10px] mt-2 text-slate-400 font-bold">📅 {todo.deadline}</div>}
                        </div>
                        <button onClick={() => setTodos(todos.filter(t => t.id !== todo.id))} className="opacity-0 group-hover:opacity-100 text-slate-300 hover:text-red-500 transition px-1">✕</button>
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