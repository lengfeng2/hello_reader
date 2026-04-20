import React, { useState } from 'react';
import { X, Globe, Type, Sun, Palette, Save, Trash2 } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { TranslatorConfig } from '../types';

interface SettingsPanelProps {
  onClose: () => void;
}

export const SettingsPanel: React.FC<SettingsPanelProps> = ({ onClose }) => {
  const {
    translatorConfig,
    saveTranslatorConfig,
    fontSize,
    setFontSize,
    fontFamily,
    setFontFamily,
    backgroundColor,
    setBackgroundColor,
    textColor,
    setTextColor,
  } = useAppContext();

  const [config, setConfig] = useState<TranslatorConfig>({
    provider: translatorConfig?.provider || 'qwen',
    apiKey: translatorConfig?.apiKey || '',
    baseUrl: translatorConfig?.baseUrl || '',
    model: translatorConfig?.model || '',
  });

  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    saveTranslatorConfig(config);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleClearConfig = () => {
    if (confirm('确定要清除翻译配置吗？')) {
      saveTranslatorConfig({
        provider: 'qwen',
        apiKey: '',
        baseUrl: '',
        model: '',
      });
      setConfig({
        provider: 'qwen',
        apiKey: '',
        baseUrl: '',
        model: '',
      });
    }
  };

  const backgroundOptions = [
    { name: '羊皮纸', color: '#F5F5DC' },
    { name: '白色', color: '#FFFFFF' },
    { name: '浅灰', color: '#F0F0F0' },
    { name: '护眼绿', color: '#CCE8CF' },
    { name: '深灰', color: '#2D2D2D' },
  ];

  const textColorOptions = [
    { name: '黑色', color: '#333333' },
    { name: '深灰', color: '#555555' },
    { name: '浅色', color: '#E0E0E0' },
  ];

  const fontFamilies = [
    { name: '衬线字体', value: 'serif' },
    { name: '无衬线字体', value: 'sans-serif' },
    { name: '等宽字体', value: 'monospace' },
  ];

  const providers = [
    { 
      value: 'qwen', 
      label: '阿里云千问',
      defaultBaseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
      defaultModel: 'qwen-turbo'
    },
    { 
      value: 'minimax', 
      label: 'MiniMax',
      defaultBaseUrl: 'https://api.minimax.chat/v1',
      defaultModel: 'abab6.5s-chat'
    },
    { 
      value: 'openai', 
      label: 'OpenAI',
      defaultBaseUrl: 'https://api.openai.com/v1',
      defaultModel: 'gpt-3.5-turbo'
    },
  ];

  const currentProvider = providers.find(p => p.value === config.provider);

  const handleProviderChange = (provider: string) => {
    const providerConfig = providers.find(p => p.value === provider);
    setConfig(prev => ({
      ...prev,
      provider: provider as TranslatorConfig['provider'],
      baseUrl: prev.baseUrl || providerConfig?.defaultBaseUrl || '',
      model: prev.model || providerConfig?.defaultModel || '',
    }));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-hidden flex flex-col m-4">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h2 className="text-xl font-semibold text-gray-800">设置</h2>
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-8">
          {/* Reading Settings */}
          <section>
            <div className="flex items-center gap-2 mb-4">
              <Type className="w-5 h-5 text-accent" />
              <h3 className="text-lg font-medium text-gray-800">阅读设置</h3>
            </div>

            <div className="space-y-4">
              {/* Font Size */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  字体大小: {fontSize}px
                </label>
                <input
                  type="range"
                  min={12}
                  max={32}
                  value={fontSize}
                  onChange={(e) => setFontSize(parseInt(e.target.value))}
                  className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-accent"
                />
              </div>

              {/* Font Family */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  字体类型
                </label>
                <div className="flex gap-2">
                  {fontFamilies.map((font) => (
                    <button
                      key={font.value}
                      onClick={() => setFontFamily(font.value)}
                      className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                        fontFamily === font.value
                          ? 'bg-accent text-white'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                      style={{ fontFamily: font.value }}
                    >
                      {font.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* Background Color */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  背景颜色
                </label>
                <div className="flex gap-3">
                  {backgroundOptions.map((option) => (
                    <button
                      key={option.color}
                      onClick={() => setBackgroundColor(option.color)}
                      className={`w-10 h-10 rounded-full border-2 transition-all ${
                        backgroundColor === option.color
                          ? 'border-accent scale-110'
                          : 'border-gray-300 hover:border-gray-400'
                      }`}
                      style={{ backgroundColor: option.color }}
                      title={option.name}
                    />
                  ))}
                </div>
              </div>

              {/* Text Color */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  文字颜色
                </label>
                <div className="flex gap-3">
                  {textColorOptions.map((option) => (
                    <button
                      key={option.color}
                      onClick={() => setTextColor(option.color)}
                      className={`w-10 h-10 rounded-full border-2 transition-all flex items-center justify-center ${
                        textColor === option.color
                          ? 'border-accent scale-110'
                          : 'border-gray-300 hover:border-gray-400'
                      }`}
                      title={option.name}
                    >
                      <div
                        className="w-5 h-0.5"
                        style={{ backgroundColor: option.color }}
                      />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* Translation Settings */}
          <section>
            <div className="flex items-center gap-2 mb-4">
              <Globe className="w-5 h-5 text-accent" />
              <h3 className="text-lg font-medium text-gray-800">翻译服务</h3>
            </div>

            <div className="space-y-4">
              {/* Provider */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  服务提供商
                </label>
                <select
                  value={config.provider}
                  onChange={(e) => handleProviderChange(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-accent"
                >
                  {providers.map((provider) => (
                    <option key={provider.value} value={provider.value}>
                      {provider.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* API Key */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  API 密钥
                </label>
                <input
                  type="password"
                  value={config.apiKey}
                  onChange={(e) => setConfig(prev => ({ ...prev, apiKey: e.target.value }))}
                  placeholder="请输入 API 密钥"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-accent"
                />
              </div>

              {/* Base URL */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  API 地址 (可选)
                </label>
                <input
                  type="text"
                  value={config.baseUrl}
                  onChange={(e) => setConfig(prev => ({ ...prev, baseUrl: e.target.value }))}
                  placeholder={currentProvider?.defaultBaseUrl || 'https://api.example.com/v1'}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-accent"
                />
              </div>

              {/* Model */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  模型名称 (可选)
                </label>
                <input
                  type="text"
                  value={config.model}
                  onChange={(e) => setConfig(prev => ({ ...prev, model: e.target.value }))}
                  placeholder={currentProvider?.defaultModel || 'gpt-3.5-turbo'}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-accent"
                />
              </div>

              {/* Save/Clear Buttons */}
              <div className="flex gap-3">
                <button
                  onClick={handleSave}
                  className="flex items-center gap-2 px-6 py-2 bg-accent text-white rounded-lg hover:bg-accent-light transition-colors"
                >
                  <Save className="w-4 h-4" />
                  {saved ? '已保存' : '保存配置'}
                </button>
                {translatorConfig?.apiKey && (
                  <button
                    onClick={handleClearConfig}
                    className="flex items-center gap-2 px-6 py-2 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                    清除配置
                  </button>
                )}
              </div>
            </div>
          </section>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-100 bg-gray-50">
          <p className="text-xs text-gray-500 text-center">
            提示：划词翻译功能需要配置有效的 API 密钥才能使用
          </p>
        </div>
      </div>
    </div>
  );
};
