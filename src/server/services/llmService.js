import OpenAI from 'openai';
import config from '../../../config.js';

export class LLMService {
  constructor() {
    this.openai = new OpenAI({
      apiKey: config.openai.apiKey
    });
  }

  /**
   * Generate response using OpenAI GPT
   */
  async generateResponse(prompt, model = 'gpt-4o-mini') {
    try {
      // GPT-5 family uses the responses.create API as shown by user
      if (model.startsWith('gpt-5')) {
        return await this.generateGPT5Response(prompt, model);
      }
      
      // Newer models (GPT-4.1) use max_completion_tokens instead of max_tokens
      const isNewModel = model.startsWith('gpt-4.1');
      const maxTokensParam = isNewModel ? 'max_completion_tokens' : 'max_tokens';
      
      const requestParams = {
        model: model,
        messages: [
          {
            role: 'system',
            content: prompt.system
          },
          {
            role: 'user',
            content: `${prompt.role}\n\n${prompt.userPrompt}`
          }
        ],
        [maxTokensParam]: this.calculateMaxTokens(config.debate.defaultConfig.maxSecondsPerTurn),
        temperature: 1.0        // More creative and varied
      };

      // Only add penalty parameters for older models that support them
      if (!isNewModel) {
        requestParams.frequency_penalty = 0.8; // Strong anti-repetition  
        requestParams.presence_penalty = 0.6;  // Force new topics and arguments
      }

      const response = await this.openai.chat.completions.create(requestParams);

      const text = response.choices[0]?.message?.content?.trim();
      
      if (!text) {
        throw new Error('Empty response from OpenAI');
      }

      return text;

    } catch (error) {
      console.error('LLM Service Error:', error);
      
      if (error.status === 429) {
        throw new Error('Rate limit exceeded');
      } else if (error.status === 401) {
        throw new Error('Invalid API key');
      } else if (error.status >= 500) {
        throw new Error('OpenAI service unavailable');
      }
      
      throw error;
    }
  }

  /**
   * Generate response using GPT-5 responses API (exactly as user showed)
   */
  async generateGPT5Response(prompt, model = 'gpt-5') {
    try {
      const input = `${prompt.system}\n\nRole: ${prompt.role}\n\n${prompt.userPrompt}`;
      
      const response = await this.openai.responses.create({
        model: model,
        input: input,
        text: {
          verbosity: 'medium'  // low/medium/high - medium for debates
        }
      });

      const text = response.output_text?.trim();
      
      if (!text) {
        throw new Error('Empty response from GPT-5');
      }

      return text;

    } catch (error) {
      console.error('GPT-5 Response Error:', error);
      throw error;
    }
  }

  /**
   * Calculate max tokens - enough for complete thoughts
   */
  calculateMaxTokens(maxSeconds) {
    // Enough for 3-4 complete sentences
    return 300;
  }

  /**
   * Retry logic for failed requests
   */
  async generateResponseWithRetry(prompt, maxRetries = 2) {
    let lastError;
    
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        return await this.generateResponse(prompt);
      } catch (error) {
        lastError = error;
        
        if (attempt < maxRetries) {
          console.warn(`LLM attempt ${attempt + 1} failed, retrying...`, error.message);
          await this.sleep(1000 * (attempt + 1)); // Exponential backoff
        }
      }
    }
    
    throw lastError;
  }

  /**
   * Generate response with shorter max tokens (for timeout recovery)
   */
  async generateShortResponse(prompt, model = 'gpt-4o-mini') {
    try {
      // Newer models (GPT-4.1, GPT-5) use max_completion_tokens instead of max_tokens
      const isNewModel = model.startsWith('gpt-4.1') || model.startsWith('gpt-5');
      const maxTokensParam = isNewModel ? 'max_completion_tokens' : 'max_tokens';
      
      const requestParams = {
        model: model,
        messages: [
          {
            role: 'system',
            content: prompt.system + '\n\nWICHTIG: Antworte sehr kurz und prägnant.'
          },
          {
            role: 'user',
            content: `${prompt.role}\n\n${prompt.userPrompt}\n\nAntworte KURZ (maximal 10 Sekunden):`
          }
        ],
        [maxTokensParam]: 50,
        temperature: 0.7
      };

      // Only add penalty parameters for older models that support them
      if (!isNewModel) {
        requestParams.frequency_penalty = 0.5;
        requestParams.presence_penalty = 0.3;
      }

      const response = await this.openai.chat.completions.create(requestParams);

      return response.choices[0]?.message?.content?.trim() || 'Interessanter Punkt.';

    } catch (error) {
      console.error('Short LLM response failed:', error);
      return 'Das ist ein wichtiger Aspekt.';
    }
  }

  /**
   * Check if API key is configured
   */
  isConfigured() {
    return !!config.openai.apiKey && config.openai.apiKey !== 'your_openai_api_key_here';
  }

  /**
   * Utility: Sleep function
   */
  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
