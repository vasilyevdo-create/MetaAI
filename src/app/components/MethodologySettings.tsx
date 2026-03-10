import { useState } from 'react';
import { MoreVertical } from 'lucide-react';
import { Button } from './ui/button';
import { ModelLayoutEditor } from './ModelLayoutEditor';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from './ui/dialog';

export function MethodologySettings() {
  const [modelName, setModelName] = useState('Новая модель');
  const [showSettingsDialog, setShowSettingsDialog] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    id: '0291e84-534c-4f47-a637-64a0b5aa8b55',
    modelGroup: '',
    synonym: '',
    description: '',
  });

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newName = e.target.value;
    setFormData({ ...formData, name: newName });
    if (newName.trim()) {
      setModelName(newName);
    } else {
      setModelName('Новая модель');
    }
  };

  return (
    <div className="flex-1 flex flex-col bg-white overflow-hidden">
      {/* Header */}
      <div className="px-4 py-3 bg-gray-50 border-b border-gray-300 flex items-center justify-between">
        <h2 className="text-base font-semibold text-gray-800">{modelName}</h2>
        <button
          onClick={() => setShowSettingsDialog(true)}
          className="p-1 hover:bg-gray-200 rounded"
          title="Общие настройки"
        >
          <MoreVertical className="w-5 h-5 text-gray-600" />
        </button>
      </div>

      {/* Main Canvas */}
      <ModelLayoutEditor />

      {/* Settings Dialog */}
      <Dialog open={showSettingsDialog} onOpenChange={setShowSettingsDialog}>
        <DialogContent className="max-w-xl">
          <DialogHeader className="pb-1">
            <DialogTitle>Общие настройки модели</DialogTitle>
            <DialogDescription className="text-xs">
              Настройте параметры типа модели
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2">
            {/* Название */}
            <div>
              <label className="block text-sm font-medium mb-1">
                <span className="text-red-500">*</span>{' '}
                Название <span className="text-blue-600">(RU)</span>
              </label>
              <input
                type="text"
                placeholder="Название"
                value={formData.name}
                onChange={handleNameChange}
                className="w-full px-3 py-1.5 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
              />
            </div>

            {/* ID */}
            <div>
              <label className="block text-sm font-medium mb-1">
                <span className="text-red-500">*</span> ID
              </label>
              <input
                type="text"
                value={formData.id}
                onChange={(e) => setFormData({ ...formData, id: e.target.value })}
                className="w-full px-3 py-1.5 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
              />
            </div>

            {/* Группа типа модели */}
            <div>
              <label className="block text-sm font-medium mb-1">
                Группа типа модели
              </label>
              <select
                value={formData.modelGroup}
                onChange={(e) => setFormData({ ...formData, modelGroup: e.target.value })}
                className="w-full px-3 py-1.5 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
              >
                <option value="">Выберите значение</option>
                <option value="business">Бизнес-процессы</option>
                <option value="data">Данные</option>
                <option value="application">Приложения</option>
              </select>
            </div>

            {/* Синоним */}
            <div>
              <label className="block text-sm font-medium mb-1">
                Синоним <span className="text-blue-600">ID</span>{' '}
                <span className="text-gray-400 text-xs">(через точку с запятой)</span>
              </label>
              <textarea
                rows={2}
                value={formData.synonym}
                onChange={(e) => setFormData({ ...formData, synonym: e.target.value })}
                className="w-full px-3 py-1.5 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm resize-none"
              />
            </div>

            {/* Описание */}
            <div>
              <label className="block text-sm font-medium mb-1">
                Описание <span className="text-blue-600">(RU)</span>
              </label>
              <textarea
                rows={2}
                placeholder="Описание"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="w-full px-3 py-1.5 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm resize-none"
              />
            </div>
          </div>

          <DialogFooter className="pt-1">
            <Button variant="outline" onClick={() => setShowSettingsDialog(false)}>
              Отмена
            </Button>
            <Button
              onClick={() => setShowSettingsDialog(false)}
              className="bg-blue-600 hover:bg-blue-700"
            >
              Сохранить
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
