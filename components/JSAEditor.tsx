import React, { useState, useEffect, useCallback } from 'react';
import { JSADocument, JSAItem } from '../types';
import { Button } from './Button';
import { Plus, Trash2, Printer, Wand2, Loader2, Save, ArrowLeft } from 'lucide-react';
import { generateJSAContent } from '../services/geminiService';
import { v4 as uuidv4 } from 'uuid';

interface JSAEditorProps {
  document: JSADocument;
  onUpdate: (doc: JSADocument) => void;
  onBack: () => void;
}

export const JSAEditor: React.FC<JSAEditorProps> = ({ document, onUpdate, onBack }) => {
  const [localDoc, setLocalDoc] = useState<JSADocument>(document);
  const [isGenerating, setIsGenerating] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving'>('saved');

  // Debounce save effect
  useEffect(() => {
    setLocalDoc(document);
  }, [document.id]); // Only reset if ID changes (different document selected)

  useEffect(() => {
    const timer = setTimeout(() => {
        if (JSON.stringify(localDoc) !== JSON.stringify(document)) {
            setSaveStatus('saving');
            onUpdate(localDoc);
            setTimeout(() => setSaveStatus('saved'), 800);
        }
    }, 1000); // Auto-save after 1 second of inactivity

    return () => clearTimeout(timer);
  }, [localDoc, document, onUpdate]);


  const handleChange = (field: keyof JSADocument, value: string) => {
    setLocalDoc(prev => ({ ...prev, [field]: value, updatedAt: Date.now() }));
  };

  const handleItemChange = (itemId: string, field: keyof JSAItem, value: string) => {
    setLocalDoc(prev => ({
      ...prev,
      items: prev.items.map(item => 
        item.id === itemId ? { ...item, [field]: value } : item
      ),
      updatedAt: Date.now()
    }));
  };

  const addItem = () => {
    setLocalDoc(prev => ({
      ...prev,
      items: [...prev.items, { id: uuidv4(), step: '', hazards: '', controls: '' }]
    }));
  };

  const removeItem = (id: string) => {
    setLocalDoc(prev => ({
      ...prev,
      items: prev.items.filter(item => item.id !== id)
    }));
  };

  const handlePrint = () => {
    window.print();
  };

  const handleAIGenerate = async () => {
    if (!localDoc.title) {
        alert('กรุณาระบุชื่อตำแหน่งงานก่อนใช้ AI (Please enter a job title first)');
        return;
    }

    if (!process.env.API_KEY) {
        alert('API Key Not Found. AI features are disabled.');
        return;
    }

    setIsGenerating(true);
    try {
        const result = await generateJSAContent(localDoc.title);
        if (result && result.items) {
            const newItems = result.items.map(item => ({
                id: uuidv4(),
                step: item.step,
                hazards: item.hazards,
                controls: item.controls
            }));
            
            // Append or replace? Let's append to avoid deleting user work, but if empty, it just fills.
            setLocalDoc(prev => ({
                ...prev,
                items: [...prev.items, ...newItems]
            }));
        }
    } catch (error) {
        alert('เกิดข้อผิดพลาดในการสร้างเนื้อหา (Error generating content)');
    } finally {
        setIsGenerating(false);
    }
  };

  return (
    <div className="flex-1 h-full overflow-y-auto bg-slate-50/50">
      <div className="max-w-5xl mx-auto p-4 md:p-8 min-h-screen bg-white shadow-sm print:shadow-none print:p-0 print:w-full print:max-w-none">
        
        {/* Header Actions */}
        <div className="flex items-center justify-between mb-8 no-print">
            <div className="flex items-center gap-2 md:hidden">
                <Button variant="ghost" size="sm" onClick={onBack} className="-ml-2">
                    <ArrowLeft size={20} />
                </Button>
            </div>
            
            <div className="flex items-center gap-2 text-sm text-slate-500">
                {saveStatus === 'saving' ? (
                    <span className="flex items-center gap-1 text-primary-600">
                        <Loader2 className="animate-spin" size={14} /> กำลังบันทึก...
                    </span>
                ) : (
                    <span className="flex items-center gap-1 text-emerald-600">
                        <Save size={14} /> บันทึกแล้ว
                    </span>
                )}
            </div>

            <div className="flex gap-2">
                <Button 
                    variant="secondary" 
                    onClick={handleAIGenerate}
                    disabled={isGenerating || !localDoc.title}
                    title="Generate with AI"
                    className="hidden md:flex"
                >
                    {isGenerating ? <Loader2 className="animate-spin" size={18} /> : <Wand2 size={18} className="text-purple-600" />}
                    <span className="ml-2 bg-gradient-to-r from-purple-600 to-indigo-600 bg-clip-text text-transparent font-bold">AI Helper</span>
                </Button>
                <Button variant="secondary" onClick={handlePrint} icon={<Printer size={18} />}>
                    พิมพ์ / PDF
                </Button>
            </div>
        </div>

        {/* AI Mobile Button */}
        <div className="md:hidden mb-6 no-print">
             <Button 
                variant="secondary" 
                onClick={handleAIGenerate}
                disabled={isGenerating || !localDoc.title}
                className="w-full"
            >
                {isGenerating ? <Loader2 className="animate-spin" size={18} /> : <Wand2 size={18} className="text-purple-600" />}
                <span className="ml-2">ใช้ AI ช่วยเขียน (Auto-Fill)</span>
            </Button>
        </div>

        {/* Document Header Form */}
        <div className="mb-8 border-b border-slate-200 pb-8 space-y-4">
            <div className="text-center mb-6 hidden print:block">
                <h1 className="text-2xl font-bold">แบบวิเคราะห์งานเพื่อความปลอดภัย (Job Safety Analysis: JSA)</h1>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">ตำแหน่งงาน / กิจกรรม (Job Position)</label>
                    <input 
                        type="text" 
                        value={localDoc.title}
                        onChange={(e) => handleChange('title', e.target.value)}
                        placeholder="เช่น พนักงานทำความสะอาด, ช่างเชื่อม..."
                        className="w-full text-lg font-semibold px-3 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-primary-500 focus:border-transparent bg-white print:border-none print:px-0"
                    />
                </div>
                <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">แผนก / พื้นที่ (Department/Area)</label>
                    <input 
                        type="text" 
                        value={localDoc.department}
                        onChange={(e) => handleChange('department', e.target.value)}
                        placeholder="ระบุแผนก..."
                        className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-primary-500 focus:border-transparent bg-white print:border-none print:px-0"
                    />
                </div>
                <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">ผู้จัดทำ / หัวหน้างาน (Prepared By)</label>
                    <input 
                        type="text" 
                        value={localDoc.supervisor}
                        onChange={(e) => handleChange('supervisor', e.target.value)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-primary-500 focus:border-transparent bg-white print:border-none print:px-0"
                    />
                </div>
                <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">วันที่ (Date)</label>
                    <input 
                        type="date" 
                        value={localDoc.date}
                        onChange={(e) => handleChange('date', e.target.value)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-primary-500 focus:border-transparent bg-white print:border-none print:px-0"
                    />
                </div>
            </div>
        </div>

        {/* The Table */}
        <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] border-collapse text-sm print:text-xs">
                <thead>
                    <tr className="bg-slate-100 print:bg-slate-200">
                        <th className="border border-slate-300 p-3 text-left w-[25%] font-bold text-slate-700">ขั้นตอนการทำงาน (Job Steps)</th>
                        <th className="border border-slate-300 p-3 text-left w-[35%] font-bold text-slate-700">อันตรายที่อาจเกิดขึ้น (Potential Hazards)</th>
                        <th className="border border-slate-300 p-3 text-left w-[35%] font-bold text-slate-700">มาตรการควบคุมป้องกัน (Control Measures)</th>
                        <th className="border border-slate-300 p-2 w-[5%] no-print"></th>
                    </tr>
                </thead>
                <tbody>
                    {localDoc.items.map((item) => (
                        <tr key={item.id} className="group hover:bg-slate-50 transition-colors">
                            <td className="border border-slate-300 p-2 align-top">
                                <textarea 
                                    value={item.step}
                                    onChange={(e) => handleItemChange(item.id, 'step', e.target.value)}
                                    placeholder="ระบุขั้นตอน..."
                                    className="w-full min-h-[80px] bg-transparent resize-none focus:outline-none p-1 placeholder:text-slate-300"
                                    rows={4}
                                />
                            </td>
                            <td className="border border-slate-300 p-2 align-top">
                                <textarea 
                                    value={item.hazards}
                                    onChange={(e) => handleItemChange(item.id, 'hazards', e.target.value)}
                                    placeholder="- ระบุอันตราย..."
                                    className="w-full min-h-[80px] bg-transparent resize-none focus:outline-none p-1 placeholder:text-slate-300 whitespace-pre-wrap"
                                    rows={4}
                                />
                            </td>
                            <td className="border border-slate-300 p-2 align-top">
                                <textarea 
                                    value={item.controls}
                                    onChange={(e) => handleItemChange(item.id, 'controls', e.target.value)}
                                    placeholder="- ระบุมาตรการ..."
                                    className="w-full min-h-[80px] bg-transparent resize-none focus:outline-none p-1 placeholder:text-slate-300 whitespace-pre-wrap"
                                    rows={4}
                                />
                            </td>
                            <td className="border border-slate-300 p-2 align-middle text-center no-print bg-white group-hover:bg-slate-50">
                                <button 
                                    onClick={() => removeItem(item.id)}
                                    className="text-slate-300 hover:text-red-500 transition-colors p-1"
                                    title="ลบแถวนี้"
                                >
                                    <Trash2 size={16} />
                                </button>
                            </td>
                        </tr>
                    ))}
                    
                    {localDoc.items.length === 0 && (
                        <tr>
                            <td colSpan={4} className="p-8 text-center text-slate-400 border border-slate-300 border-dashed">
                                ยังไม่มีข้อมูล กดปุ่ม "เพิ่มขั้นตอน" หรือใช้ AI เพื่อเริ่มเขียน
                            </td>
                        </tr>
                    )}
                </tbody>
            </table>
        </div>

        <div className="mt-4 no-print">
            <Button onClick={addItem} icon={<Plus size={18} />} variant="secondary" className="w-full border-dashed border-2 hover:border-primary-500 hover:text-primary-600">
                เพิ่มขั้นตอนการทำงาน (Add Step)
            </Button>
        </div>

        {/* Signature Area for Print */}
        <div className="mt-12 hidden print:block">
            <div className="grid grid-cols-3 gap-8 text-center pt-8">
                <div>
                    <div className="border-b border-black mb-2 h-8"></div>
                    <p className="text-xs">ผู้จัดทำ (Prepared By)</p>
                </div>
                <div>
                    <div className="border-b border-black mb-2 h-8"></div>
                    <p className="text-xs">ผู้ตรวจสอบ (Reviewed By)</p>
                </div>
                <div>
                    <div className="border-b border-black mb-2 h-8"></div>
                    <p className="text-xs">ผู้อนุมัติ (Approved By)</p>
                </div>
            </div>
        </div>

      </div>
    </div>
  );
};