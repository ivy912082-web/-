
import React, { useState, useEffect, useMemo } from 'react';
import { 
  LayoutDashboard, 
  PackageSearch, 
  ArrowDownLeft, 
  ArrowUpRight, 
  Map as MapIcon, 
  Settings, 
  Bell, 
  User,
  Search,
  Plus,
  TrendingDown,
  Warehouse,
  Loader2,
  Sparkles
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, PieChart, Pie } from 'recharts';
import { Material, InventoryItem, Transaction, TransactionType, Location } from './types';
import { MATERIALS, LOCATIONS, INITIAL_INVENTORY, INITIAL_TRANSACTIONS } from './constants';
import { analyzeInventory, quickSearchAI } from './services/geminiService';

// --- Helper Components ---

const Card: React.FC<{ title: string; children: React.ReactNode; icon?: React.ReactNode; className?: string }> = ({ title, children, icon, className }) => (
  <div className={`bg-white rounded-xl shadow-sm border border-slate-200 p-5 ${className}`}>
    <div className="flex items-center justify-between mb-4">
      <h3 className="text-slate-700 font-semibold flex items-center gap-2">
        {icon && <span className="text-blue-600">{icon}</span>}
        {title}
      </h3>
    </div>
    {children}
  </div>
);

const StatCard: React.FC<{ label: string; value: string | number; subtext: string; icon: React.ReactNode; color: string }> = ({ label, value, subtext, icon, color }) => (
  <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5 flex items-start justify-between">
    <div>
      <p className="text-slate-500 text-sm font-medium mb-1">{label}</p>
      <h4 className="text-2xl font-bold text-slate-800">{value}</h4>
      <p className="text-xs text-slate-400 mt-1">{subtext}</p>
    </div>
    <div className={`p-3 rounded-lg ${color}`}>
      {icon}
    </div>
  </div>
);

// --- Main App Component ---

export default function App() {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'inventory' | 'transactions' | 'locations'>('dashboard');
  const [inventory, setInventory] = useState<InventoryItem[]>(INITIAL_INVENTORY);
  const [transactions, setTransactions] = useState<Transaction[]>(INITIAL_TRANSACTIONS);
  const [aiAnalysis, setAiAnalysis] = useState<any>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [aiSearchValue, setAiSearchValue] = useState('');
  const [aiResponse, setAiResponse] = useState('');

  // Transactions Logic
  const handleAddTransaction = (newTx: Partial<Transaction>) => {
    const tx: Transaction = {
      id: `T${Date.now()}`,
      materialId: newTx.materialId!,
      type: newTx.type!,
      quantity: Number(newTx.quantity),
      date: new Date().toLocaleString(),
      operator: '當前用戶',
      remarks: newTx.remarks || '',
    };

    setTransactions([tx, ...transactions]);

    // Update Inventory
    setInventory(prev => {
      const existingIdx = prev.findIndex(i => i.materialId === tx.materialId);
      if (existingIdx > -1) {
        const updated = [...prev];
        if (tx.type === TransactionType.IN) {
          updated[existingIdx].quantity += tx.quantity;
        } else {
          updated[existingIdx].quantity = Math.max(0, updated[existingIdx].quantity - tx.quantity);
        }
        return updated;
      } else if (tx.type === TransactionType.IN) {
        return [...prev, { id: `I${Date.now()}`, materialId: tx.materialId, locationId: 'L-A1-01', quantity: tx.quantity }];
      }
      return prev;
    });
  };

  const lowStockItems = useMemo(() => {
    return inventory.filter(item => {
      const material = MATERIALS.find(m => m.id === item.materialId);
      return material && item.quantity < material.minStock;
    });
  }, [inventory]);

  const runAiAnalysis = async () => {
    setIsAnalyzing(true);
    const result = await analyzeInventory(inventory, MATERIALS);
    setAiAnalysis(result);
    setIsAnalyzing(false);
  };

  const handleAiSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiSearchValue.trim()) return;
    setAiResponse('思考中...');
    const res = await quickSearchAI(aiSearchValue, inventory.map(i => ({ 
      name: MATERIALS.find(m => m.id === i.materialId)?.name, 
      quantity: i.quantity,
      location: i.locationId
    })));
    setAiResponse(res || '找不到答案');
  };

  useEffect(() => {
    runAiAnalysis();
  }, []);

  // --- Views ---

  const Dashboard = () => {
    const chartData = inventory.map(item => ({
      name: MATERIALS.find(m => m.id === item.materialId)?.name || '未知',
      庫存: item.quantity,
      警戒線: MATERIALS.find(m => m.id === item.materialId)?.minStock || 0
    }));

    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard 
            label="總庫存品項" 
            value={inventory.length} 
            subtext="管理中的包材種類" 
            icon={<Warehouse size={24} className="text-blue-600" />} 
            color="bg-blue-50" 
          />
          <StatCard 
            label="庫存告警" 
            value={lowStockItems.length} 
            subtext="低於最小安全存量" 
            icon={<TrendingDown size={24} className="text-red-600" />} 
            color="bg-red-50" 
          />
          <StatCard 
            label="今日異動" 
            value={transactions.filter(t => t.date.includes(new Date().toLocaleDateString())).length} 
            subtext="進出庫筆數" 
            icon={<ArrowDownLeft size={24} className="text-emerald-600" />} 
            color="bg-emerald-50" 
          />
          <StatCard 
            label="儲位佔用率" 
            value="68%" 
            subtext="當前倉庫負載" 
            icon={<MapIcon size={24} className="text-amber-600" />} 
            color="bg-amber-50" 
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card title="庫存水平概覽" icon={<LayoutDashboard size={18} />} className="lg:col-span-2">
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} />
                  <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} />
                  <Tooltip 
                    contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }} 
                  />
                  <Bar dataKey="庫存" radius={[4, 4, 0, 0]} barSize={40}>
                    {chartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.庫存 < entry.警戒線 ? '#ef4444' : '#3b82f6'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card title="AI 智慧助手" icon={<Sparkles size={18} />} className="flex flex-col">
            <div className="flex-1">
              <form onSubmit={handleAiSearch} className="mb-4">
                <div className="relative">
                  <input 
                    type="text" 
                    value={aiSearchValue}
                    onChange={(e) => setAiSearchValue(e.target.value)}
                    placeholder="問問 AI，例如：哪些需要補貨？"
                    className="w-full pl-3 pr-10 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <button type="submit" className="absolute right-2 top-1.5 text-slate-400 hover:text-blue-500">
                    <Search size={18} />
                  </button>
                </div>
              </form>
              <div className="bg-slate-50 rounded-lg p-3 min-h-[100px] text-sm text-slate-600 border border-slate-100 italic">
                {aiResponse || (isAnalyzing ? "AI 正在分析數據..." : "您可以詢問庫存狀況或分析報告。")}
                {aiAnalysis && !aiResponse && (
                  <div className="not-italic space-y-2 mt-2">
                    <p className="font-bold text-blue-600">📌 摘要: {aiAnalysis.summary}</p>
                    <ul className="list-disc pl-4 space-y-1">
                      {aiAnalysis.alerts.map((a: string, i: number) => <li key={i} className="text-red-500">{a}</li>)}
                    </ul>
                  </div>
                )}
              </div>
              <button 
                onClick={runAiAnalysis}
                disabled={isAnalyzing}
                className="mt-4 w-full py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition flex items-center justify-center gap-2"
              >
                {isAnalyzing ? <Loader2 className="animate-spin" size={16} /> : <Sparkles size={16} />}
                刷新智慧分析
              </button>
            </div>
          </Card>
        </div>
      </div>
    );
  };

  const InventoryView = () => (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div className="relative w-72">
          <Search className="absolute left-3 top-2.5 text-slate-400" size={18} />
          <input 
            type="text" 
            placeholder="搜尋物料名稱或 ID..." 
            className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <table className="w-full text-left">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr>
              <th className="px-6 py-4 text-sm font-semibold text-slate-600">物料編號</th>
              <th className="px-6 py-4 text-sm font-semibold text-slate-600">物料名稱</th>
              <th className="px-6 py-4 text-sm font-semibold text-slate-600">類型</th>
              <th className="px-6 py-4 text-sm font-semibold text-slate-600">目前庫存</th>
              <th className="px-6 py-4 text-sm font-semibold text-slate-600">單位</th>
              <th className="px-6 py-4 text-sm font-semibold text-slate-600">儲位</th>
              <th className="px-6 py-4 text-sm font-semibold text-slate-600">狀態</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {inventory
              .filter(item => {
                const material = MATERIALS.find(m => m.id === item.materialId);
                return material?.name.includes(searchQuery) || material?.id.includes(searchQuery);
              })
              .map(item => {
                const material = MATERIALS.find(m => m.id === item.materialId)!;
                const isLow = item.quantity < material.minStock;
                return (
                  <tr key={item.id} className="hover:bg-slate-50 transition">
                    <td className="px-6 py-4 text-sm font-medium text-slate-900">{material.id}</td>
                    <td className="px-6 py-4 text-sm text-slate-600">{material.name}</td>
                    <td className="px-6 py-4 text-sm text-slate-600">{material.type}</td>
                    <td className="px-6 py-4 text-sm font-bold text-slate-800">{item.quantity}</td>
                    <td className="px-6 py-4 text-sm text-slate-600">{material.unit}</td>
                    <td className="px-6 py-4 text-sm">
                      <span className="bg-blue-50 text-blue-600 px-2 py-1 rounded-md text-xs font-medium">
                        {item.locationId}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm">
                      {isLow ? (
                        <span className="flex items-center gap-1 text-red-500 font-medium">
                          <TrendingDown size={14} /> 低庫存
                        </span>
                      ) : (
                        <span className="text-emerald-500 font-medium">正常</span>
                      )}
                    </td>
                  </tr>
                );
              })}
          </tbody>
        </table>
      </div>
    </div>
  );

  const TransactionsView = () => {
    const [formData, setFormData] = useState({ materialId: MATERIALS[0].id, type: TransactionType.IN, quantity: 0, remarks: '' });

    return (
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="lg:col-span-1">
          <Card title="新增進出庫紀錄" icon={<Plus size={18} />}>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">選擇物料</label>
                <select 
                  className="w-full p-2 border border-slate-200 rounded-lg text-sm bg-white"
                  value={formData.materialId}
                  onChange={(e) => setFormData({...formData, materialId: e.target.value})}
                >
                  {MATERIALS.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">操作類型</label>
                <div className="flex gap-2">
                  <button 
                    onClick={() => setFormData({...formData, type: TransactionType.IN})}
                    className={`flex-1 py-2 text-sm rounded-lg border ${formData.type === TransactionType.IN ? 'bg-emerald-50 border-emerald-200 text-emerald-600 font-bold' : 'border-slate-200 text-slate-600'}`}
                  >
                    入庫
                  </button>
                  <button 
                    onClick={() => setFormData({...formData, type: TransactionType.OUT})}
                    className={`flex-1 py-2 text-sm rounded-lg border ${formData.type === TransactionType.OUT ? 'bg-orange-50 border-orange-200 text-orange-600 font-bold' : 'border-slate-200 text-slate-600'}`}
                  >
                    出庫
                  </button>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">數量</label>
                <input 
                  type="number" 
                  className="w-full p-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500"
                  value={formData.quantity}
                  onChange={(e) => setFormData({...formData, quantity: parseInt(e.target.value) || 0})}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">備註</label>
                <textarea 
                  className="w-full p-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 h-20"
                  placeholder="請輸入紀錄說明..."
                  value={formData.remarks}
                  onChange={(e) => setFormData({...formData, remarks: e.target.value})}
                />
              </div>
              <button 
                onClick={() => {
                  handleAddTransaction(formData);
                  setFormData({ ...formData, quantity: 0, remarks: '' });
                }}
                className="w-full py-2 bg-blue-600 text-white rounded-lg text-sm font-bold hover:bg-blue-700 transition"
              >
                確認提交
              </button>
            </div>
          </Card>
        </div>

        <div className="lg:col-span-3">
          <Card title="近期異動日誌" icon={<LayoutDashboard size={18} />}>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="border-b border-slate-100">
                  <tr>
                    <th className="pb-3 text-xs font-semibold text-slate-400 uppercase tracking-wider">日期時間</th>
                    <th className="pb-3 text-xs font-semibold text-slate-400 uppercase tracking-wider">物料</th>
                    <th className="pb-3 text-xs font-semibold text-slate-400 uppercase tracking-wider">類型</th>
                    <th className="pb-3 text-xs font-semibold text-slate-400 uppercase tracking-wider">數量</th>
                    <th className="pb-3 text-xs font-semibold text-slate-400 uppercase tracking-wider">操作者</th>
                    <th className="pb-3 text-xs font-semibold text-slate-400 uppercase tracking-wider">備註</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {transactions.map(tx => {
                    const material = MATERIALS.find(m => m.id === tx.materialId);
                    return (
                      <tr key={tx.id}>
                        <td className="py-4 text-sm text-slate-500">{tx.date}</td>
                        <td className="py-4 text-sm font-medium text-slate-700">{material?.name}</td>
                        <td className="py-4 text-sm">
                          <span className={`px-2 py-1 rounded-full text-[10px] font-bold ${tx.type === TransactionType.IN ? 'bg-emerald-100 text-emerald-700' : 'bg-orange-100 text-orange-700'}`}>
                            {tx.type}
                          </span>
                        </td>
                        <td className="py-4 text-sm font-bold">{tx.quantity}</td>
                        <td className="py-4 text-sm text-slate-600">{tx.operator}</td>
                        <td className="py-4 text-sm text-slate-400 truncate max-w-[150px]">{tx.remarks}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      </div>
    );
  };

  const LocationsView = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {['A', 'B', 'C'].map(zone => (
          <Card key={zone} title={`區域 ${zone} 儲位分佈`} icon={<MapIcon size={18} />}>
            <div className="grid grid-cols-2 gap-3">
              {LOCATIONS.filter(l => l.zone === zone).map(loc => {
                const item = inventory.find(i => i.locationId === loc.id);
                const material = item ? MATERIALS.find(m => m.id === item.materialId) : null;
                return (
                  <div key={loc.id} className={`p-3 rounded-lg border transition cursor-pointer ${item ? 'bg-blue-50 border-blue-200' : 'bg-slate-50 border-slate-100 opacity-60'}`}>
                    <p className="text-[10px] font-bold text-slate-400 mb-1">{loc.id}</p>
                    {item ? (
                      <div>
                        <p className="text-xs font-bold text-blue-800 truncate">{material?.name}</p>
                        <p className="text-[10px] text-blue-600 font-medium mt-1">庫存: {item.quantity}</p>
                      </div>
                    ) : (
                      <p className="text-xs text-slate-400 italic">空位</p>
                    )}
                  </div>
                );
              })}
              <div className="p-3 rounded-lg border border-dashed border-slate-200 flex items-center justify-center text-slate-300">
                <Plus size={20} />
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Sidebar */}
      <aside className="w-64 bg-slate-900 text-slate-300 flex flex-col fixed h-full z-20 transition-all duration-300">
        <div className="p-6 flex items-center gap-3">
          <div className="bg-blue-600 p-2 rounded-lg">
            <Warehouse className="text-white" size={24} />
          </div>
          <div>
            <h1 className="text-lg font-bold text-white tracking-tight leading-none">PackTrack</h1>
            <span className="text-[10px] text-blue-400 font-semibold uppercase">AI Inventory</span>
          </div>
        </div>

        <nav className="flex-1 px-4 py-6 space-y-1">
          <button 
            onClick={() => setActiveTab('dashboard')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${activeTab === 'dashboard' ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/40' : 'hover:bg-slate-800'}`}
          >
            <LayoutDashboard size={20} />
            <span className="text-sm font-medium">儀錶板</span>
          </button>
          <button 
            onClick={() => setActiveTab('inventory')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${activeTab === 'inventory' ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/40' : 'hover:bg-slate-800'}`}
          >
            <PackageSearch size={20} />
            <span className="text-sm font-medium">庫存管理</span>
          </button>
          <button 
            onClick={() => setActiveTab('transactions')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${activeTab === 'transactions' ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/40' : 'hover:bg-slate-800'}`}
          >
            <ArrowUpRight size={20} />
            <span className="text-sm font-medium">進出作業</span>
          </button>
          <button 
            onClick={() => setActiveTab('locations')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${activeTab === 'locations' ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/40' : 'hover:bg-slate-800'}`}
          >
            <MapIcon size={20} />
            <span className="text-sm font-medium">儲位查詢</span>
          </button>
        </nav>

        <div className="p-4 border-t border-slate-800">
          <button className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-slate-500 hover:text-white transition-colors">
            <Settings size={20} />
            <span className="text-sm font-medium">系統設置</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 ml-64 min-w-0">
        <header className="h-16 bg-white border-b border-slate-200 px-8 flex items-center justify-between sticky top-0 z-10">
          <h2 className="text-xl font-bold text-slate-800">
            {activeTab === 'dashboard' && '數據儀錶板'}
            {activeTab === 'inventory' && '庫存清單'}
            {activeTab === 'transactions' && '進出庫作業'}
            {activeTab === 'locations' && '視覺化儲位'}
          </h2>

          <div className="flex items-center gap-4">
            <button className="p-2 text-slate-400 hover:bg-slate-50 rounded-lg relative">
              <Bell size={20} />
              <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full border-2 border-white"></span>
            </button>
            <div className="h-8 w-px bg-slate-200 mx-2"></div>
            <div className="flex items-center gap-3">
              <div className="text-right">
                <p className="text-sm font-bold text-slate-700 leading-none">陳管理員</p>
                <p className="text-[10px] text-slate-400 mt-1">倉庫管理部</p>
              </div>
              <div className="w-9 h-9 bg-blue-100 text-blue-600 rounded-lg flex items-center justify-center font-bold">
                <User size={20} />
              </div>
            </div>
          </div>
        </header>

        <div className="p-8">
          {activeTab === 'dashboard' && <Dashboard />}
          {activeTab === 'inventory' && <InventoryView />}
          {activeTab === 'transactions' && <TransactionsView />}
          {activeTab === 'locations' && <LocationsView />}
        </div>
      </main>
    </div>
  );
}
