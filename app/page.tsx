
"use client";

import React, { useState, useEffect } from 'react';
import { Search, Plus, Trash2, CheckCircle, Circle, FileText } from 'lucide-react';
import { createClient } from '@supabase/supabase-js';
import * as XLSX from 'xlsx';

// 【重要】process.env... を使わず、"" の中に直接値を入れます
const supabase = createClient(
  "https://yyzhlzkcgpnfzzicmqqy.supabase.co", // ← 実際のURLに書き換え
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inl5emhsemtjZ3BuZnp6aWNtcXF5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njg0Nzg1MDIsImV4cCI6MjA4NDA1NDUwMn0.uqNRdQT2EtfUPtGs4vrUcTjmDBnJj6zna5G0kWpgfzM" // ← 実際の長いanonキーに書き換え
);

export default function TodoApp() {
  const [tasks, setTasks] = useState<any[]>([]);
  const [taskName, setTaskName] = useState('');
  const [subCategory, setSubCategory] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [filterTab, setFilterTab] = useState<'all' | 'active' | 'completed'>('all');

  const fetchTasks = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('todos')
      .select('*')
      .order('created_at', { ascending: false });
    if (!error) setTasks(data || []);
    setLoading(false);
  };

  useEffect(() => { fetchTasks(); }, []);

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
    const matchesSearch = 
      task.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      task.sub_category?.toLowerCase().includes(searchQuery.toLowerCase());
    if (filterTab === 'active') return matchesSearch && !task.is_completed;
    if (filterTab === 'completed') return matchesSearch && task.is_completed;
    return matchesSearch;
  });

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-8 text-gray-800">
      <div className="max-w-5xl mx-auto bg-white rounded-2xl shadow-lg border border-gray-200 p-6">
        
        {/* ヘッダー */}
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-2xl font-bold text-gray-900">タスク管理システム</h1>
          <button 
            onClick={exportToExcel}
            className="flex items-center gap-2 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition shadow-sm"
          >
            <FileText size={18} /> Excel出力
          </button>
        </div>

        {/* 1. タスク入力エリア（水色の枠）を最上部へ */}
        <form onSubmit={addTask} className="grid grid-cols-1 md:grid-cols-5 gap-3 mb-10 bg-blue-50 p-6 rounded-xl border border-blue-100 shadow-inner">
          <div className="md:col-span-2">
            <label className="block text-xs font-bold text-gray-500 mb-1 text-blue-800">タスク名</label>
            <input placeholder="何をする？" value={taskName} onChange={(e) => setTaskName(e.target.value)} className="w-full p-2 border border-blue-200 rounded-lg focus:ring-2 focus:ring-blue-400 outline-none" />
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-500 mb-1 text-blue-800">サブカテゴリ</label>
            <input placeholder="例: デザイン" value={subCategory} onChange={(e) => setSubCategory(e.target.value)} className="w-full p-2 border border-blue-200 rounded-lg focus:ring-2 focus:ring-blue-400 outline-none" />
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-500 mb-1 text-blue-800">開始日</label>
            <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="w-full p-2 border border-blue-200 rounded-lg focus:ring-2 focus:ring-blue-400 outline-none" />
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-500 mb-1 text-blue-800">終了日</label>
            <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="w-full p-2 border border-blue-200 rounded-lg focus:ring-2 focus:ring-blue-400 outline-none" />
          </div>
          <button 
            type="submit"
            className="md:col-span-5 bg-blue-600 text-white py-3 rounded-lg hover:bg-blue-700 transition font-bold flex items-center justify-center gap-2 shadow-md"
          >
            <Plus size={20} /> タスクを追加する
          </button>
        </form>

        {/* 2. 検索エリア（水色枠の下へ移動） */}
        <div className="flex mb-6">
          <div className="relative flex-1 flex">
            <input
              type="text"
              placeholder="タスク名やサブカテゴリで検索..."
              className="w-full p-3 border border-gray-300 rounded-l-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <button className="bg-blue-600 text-white px-6 rounded-r-xl hover:bg-blue-700 transition">
              <Search size={20} />
            </button>
          </div>
        </div>

        {/* 3. タブ切り替えエリア（検索エリアの下へ移動） */}
        <div className="flex gap-2 mb-6 border-b pb-1">
          <button 
            onClick={() => setFilterTab('all')}
            className={`px-4 py-2 text-sm font-bold transition ${filterTab === 'all' ? 'border-b-2 border-blue-600 text-blue-600' : 'text-gray-400 hover:text-gray-600'}`}
          >
            すべて ({tasks.length})
          </button>
          <button 
            onClick={() => setFilterTab('active')}
            className={`px-4 py-2 text-sm font-bold transition ${filterTab === 'active' ? 'border-b-2 border-blue-600 text-blue-600' : 'text-gray-400 hover:text-gray-600'}`}
          >
            未完了 ({tasks.filter(t => !t.is_completed).length})
          </button>
          <button 
            onClick={() => setFilterTab('completed')}
            className={`px-4 py-2 text-sm font-bold transition ${filterTab === 'completed' ? 'border-b-2 border-blue-600 text-blue-600' : 'text-gray-400 hover:text-gray-600'}`}
          >
            完了 ({tasks.filter(t => t.is_completed).length})
          </button>
        </div>

        {/* タスク一覧（テーブル表示） */}
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr className="bg-gray-100 border-b-2 border-gray-200">
                <th className="p-4 text-left w-16 text-gray-600 text-sm font-bold">状態</th>
                <th className="p-4 text-left text-gray-600 text-sm font-bold">内容 / サブカテゴリ</th>
                <th className="p-4 text-left text-gray-600 text-sm font-bold">期間</th>
                <th className="p-4 text-center text-gray-600 text-sm font-bold">操作</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={4} className="p-8 text-center text-gray-400 italic">読み込み中...</td></tr>
              ) : filteredTasks.length === 0 ? (
                <tr><td colSpan={4} className="p-12 text-center text-gray-400 italic font-medium">表示するタスクがありません</td></tr>
              ) : (
                filteredTasks.map((task: any) => (
                  <tr key={task.id} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                    <td className="p-4">
                      <button onClick={() => toggleComplete(task.id, task.is_completed)}>
                        {task.is_completed ? 
                          <CheckCircle className="text-green-500" /> : 
                          <Circle className="text-gray-300 hover:text-blue-500" />
                        }
                      </button>
                    </td>
                    <td className="p-4">
                      <div className={`font-bold ${task.is_completed ? 'line-through text-gray-400' : 'text-gray-900 font-extrabold'}`}>
                        {task.title}
                      </div>
                      <div className="text-xs text-blue-600 font-bold mt-1 uppercase bg-blue-50 inline-block px-1.5 py-0.5 rounded border border-blue-100">
                        {task.sub_category || '---'}
                      </div>
                    </td>
                    <td className="p-4 text-sm text-gray-600">
                      <div className="flex flex-col">
                        <span className="font-medium text-gray-700">{task.start_date || '-'}</span>
                        <span className="text-gray-500">{task.end_date || '-'}</span>
                      </div>
                    </td>
                    <td className="p-4 text-center">
                      <button 
                        onClick={() => deleteTask(task.id)}
                        className="text-red-200 hover:text-red-600 transition-colors"
                      >
                        <Trash2 size={20} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}