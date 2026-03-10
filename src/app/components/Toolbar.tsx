import { 
  Undo, 
  Redo, 
  Save, 
  Search, 
  ZoomIn, 
  ZoomOut, 
  Maximize2,
  Download,
  Grid,
  Type,
  Printer,
  FileText,
  Table,
  BarChart3,
  Settings,
  Copy,
  Trash2
} from 'lucide-react';

export function Toolbar() {
  return (
    <div className="bg-gray-50 border-b border-gray-300 px-2 py-1 flex items-center gap-0.5">
      <button className="p-1.5 hover:bg-gray-200 rounded transition-colors" title="Отменить">
        <Undo className="w-3.5 h-3.5 text-gray-600" />
      </button>
      <button className="p-1.5 hover:bg-gray-200 rounded transition-colors" title="Повторить">
        <Redo className="w-3.5 h-3.5 text-gray-600" />
      </button>
      <div className="w-px h-5 bg-gray-300 mx-1" />
      
      <button className="p-1.5 hover:bg-gray-200 rounded transition-colors" title="Сохранить">
        <Save className="w-3.5 h-3.5 text-gray-600" />
      </button>
      <button className="p-1.5 hover:bg-gray-200 rounded transition-colors" title="Копировать">
        <Copy className="w-3.5 h-3.5 text-gray-600" />
      </button>
      <button className="p-1.5 hover:bg-gray-200 rounded transition-colors" title="Удалить">
        <Trash2 className="w-3.5 h-3.5 text-gray-600" />
      </button>
      <div className="w-px h-5 bg-gray-300 mx-1" />
      
      <button className="p-1.5 hover:bg-gray-200 rounded transition-colors" title="Поиск">
        <Search className="w-3.5 h-3.5 text-gray-600" />
      </button>
      <div className="w-px h-5 bg-gray-300 mx-1" />
      
      <button className="p-1.5 hover:bg-gray-200 rounded transition-colors" title="Увеличить">
        <ZoomIn className="w-3.5 h-3.5 text-gray-600" />
      </button>
      <button className="p-1.5 hover:bg-gray-200 rounded transition-colors" title="Уменьшить">
        <ZoomOut className="w-3.5 h-3.5 text-gray-600" />
      </button>
      <button className="p-1.5 hover:bg-gray-200 rounded transition-colors" title="По размеру">
        <Maximize2 className="w-3.5 h-3.5 text-gray-600" />
      </button>
      <div className="w-px h-5 bg-gray-300 mx-1" />
      
      <button className="p-1.5 hover:bg-gray-200 rounded transition-colors" title="Экспорт">
        <Download className="w-3.5 h-3.5 text-gray-600" />
      </button>
      <button className="p-1.5 hover:bg-gray-200 rounded transition-colors" title="Печать">
        <Printer className="w-3.5 h-3.5 text-gray-600" />
      </button>
      <div className="w-px h-5 bg-gray-300 mx-1" />
      
      <button className="p-1.5 hover:bg-gray-200 rounded transition-colors" title="Сетка">
        <Grid className="w-3.5 h-3.5 text-gray-600" />
      </button>
      <button className="p-1.5 hover:bg-gray-200 rounded transition-colors" title="Текст">
        <Type className="w-3.5 h-3.5 text-gray-600" />
      </button>
      <button className="p-1.5 hover:bg-gray-200 rounded transition-colors" title="Таблица">
        <Table className="w-3.5 h-3.5 text-gray-600" />
      </button>
      <button className="p-1.5 hover:bg-gray-200 rounded transition-colors" title="График">
        <BarChart3 className="w-3.5 h-3.5 text-gray-600" />
      </button>
      <button className="p-1.5 hover:bg-gray-200 rounded transition-colors" title="Документ">
        <FileText className="w-3.5 h-3.5 text-gray-600" />
      </button>
      <div className="w-px h-5 bg-gray-300 mx-1" />
      
      <button className="p-1.5 hover:bg-gray-200 rounded transition-colors" title="Настройки">
        <Settings className="w-3.5 h-3.5 text-gray-600" />
      </button>
    </div>
  );
}