import { TranslatorConfig, TranslationResult } from '../types';

export const translationService = {
  translate: async (
    text: string,
    config: TranslatorConfig,
    sourceLang: string = 'auto',
    targetLang: string = 'zh'
  ): Promise<TranslationResult> => {
    if (!config.apiKey) {
      throw new Error('请配置翻译 API 密钥');
    }

    const translatedText = await translationService.callAPI(text, config, sourceLang, targetLang);

    return {
      originalText: text,
      translatedText,
      sourceLanguage: sourceLang,
      targetLanguage: targetLang,
    };
  },

  callAPI: async (
    text: string,
    config: TranslatorConfig,
    sourceLang: string,
    targetLang: string
  ): Promise<string> => {
    const { provider, apiKey, baseUrl, model } = config;

    switch (provider) {
      case 'qwen':
        return translationService.callQwenAPI(text, apiKey, baseUrl, model, sourceLang, targetLang);
      case 'minimax':
        return translationService.callMinimaxAPI(text, apiKey, baseUrl, model, sourceLang, targetLang);
      case 'openai':
        return translationService.callOpenAIAPI(text, apiKey, baseUrl, model, sourceLang, targetLang);
      default:
        throw new Error(`不支持的翻译服务提供商: ${provider}`);
    }
  },

  callQwenAPI: async (
    text: string,
    apiKey: string,
    baseUrl: string = 'https://dashscope.aliyuncs.com/compatible-mode/v1',
    model: string = 'qwen-turbo',
    sourceLang: string,
    targetLang: string
  ): Promise<string> => {
    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          {
            role: 'system',
            content: `你是一个专业的翻译助手。请将以下文本从${sourceLang === 'auto' ? '自动检测的语言' : sourceLang}翻译成${targetLang}。只输出翻译结果，不要有其他解释。`,
          },
          {
            role: 'user',
            content: text,
          },
        ],
        temperature: 0.3,
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`千问 API 错误: ${error}`);
    }

    const data = await response.json();
    return data.choices[0].message.content.trim();
  },

  callMinimaxAPI: async (
    text: string,
    apiKey: string,
    baseUrl: string = 'https://api.minimax.chat/v1',
    model: string = 'abab6.5s-chat',
    sourceLang: string,
    targetLang: string
  ): Promise<string> => {
    const response = await fetch(`${baseUrl}/text/chatcompletion_v2`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          {
            role: 'system',
            content: `你是一个专业的翻译助手。请将以下文本从${sourceLang === 'auto' ? '自动检测的语言' : sourceLang}翻译成${targetLang}。只输出翻译结果，不要有其他解释。`,
          },
          {
            role: 'user',
            content: text,
          },
        ],
        temperature: 0.3,
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`MiniMax API 错误: ${error}`);
    }

    const data = await response.json();
    return data.choices[0].message.content.trim();
  },

  callOpenAIAPI: async (
    text: string,
    apiKey: string,
    baseUrl: string = 'https://api.openai.com/v1',
    model: string = 'gpt-3.5-turbo',
    sourceLang: string,
    targetLang: string
  ): Promise<string> => {
    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          {
            role: 'system',
            content: `你是一个专业的翻译助手。请将以下文本从${sourceLang === 'auto' ? '自动检测的语言' : sourceLang}翻译成${targetLang}。只输出翻译结果，不要有其他解释。`,
          },
          {
            role: 'user',
            content: text,
          },
        ],
        temperature: 0.3,
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`OpenAI API 错误: ${error}`);
    }

    const data = await response.json();
    return data.choices[0].message.content.trim();
  },
};
