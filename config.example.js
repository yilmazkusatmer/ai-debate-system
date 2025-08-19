// Copy this file to config.js and fill in your actual values
export const config = {
  openai: {
    apiKey: 'your_openai_api_key_here'
  },
  server: {
    port: 3001,
    clientUrl: 'http://localhost:5173'
  },
  debate: {
    defaultConfig: {
      rounds: 5,
      maxSecondsPerTurn: 20,
      language: 'de-DE',
      voices: {
        a: 'nova', // female voice
        b: 'onyx'  // male voice
      },
      styleHints: {
        backchannels: true,
        humor: 'medium'
      }
    },
    timeouts: {
      llm: 8000,
      tts: 8000
    }
  }
};
