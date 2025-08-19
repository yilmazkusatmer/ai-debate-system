import { LLMService } from './llmService.js';
import { VoiceService } from './voiceService.js';
import { SSMLProcessor } from './ssmlProcessor.js';
import { ModerationService } from './moderationService.js';
import { JudgeService } from './judgeService.js';
import config from '../../../config.js';
import { WebSocketEmitter } from './websocketHandler.js';

export class TurnManager {
  constructor(debateId, debateConfig, debateStore) {
    this.debateId = debateId;
    this.config = { ...config.debate.defaultConfig, ...debateConfig };
    this.store = debateStore;
    this.llmService = new LLMService();
    this.voiceService = new VoiceService();
    this.ssmlProcessor = new SSMLProcessor();
    this.moderationService = new ModerationService();
    this.isRunning = false;
    this.judge = new JudgeService();
    this.roundScores = [];
    this.pendingJudgePromises = [];
  }

  /**
   * Start the debate process
   */
  async startDebate() {
    if (this.isRunning) return;
    
    this.isRunning = true;
    
    // Register this TurnManager globally for audio events
    if (!global.activeTurnManagers) {
      global.activeTurnManagers = new Map();
    }
    global.activeTurnManagers.set(this.debateId, this);
    
    try {
      // Emit debate started event
      WebSocketEmitter.emit(this.debateId, 'debate.started', {
        topic: this.config.topic,
        voices: this.config.voices,
        rounds: this.config.rounds
      });

      // Run debate rounds
      for (let round = 1; round <= this.config.rounds; round++) {
        if (!this.isRunning) break;
        
        this.store.incrementRound(this.debateId);
        
        // Bot A speaks first
        await this.executeTurn('A', round);
        
        if (!this.isRunning) break;
        
        // Bot B responds
        await this.executeTurn('B', round);

        // Fire-and-forget judge evaluation (non-blocking)
        try {
          const pair = this.getLastPairUtterances();
          if (pair) {
            const { aText, bText } = pair;
            const payload = {
              topic: this.config.topic,
              round,
              language: this.config.language,
              speakerA: { speaker: 'A', response: aText },
              speakerB: { speaker: 'B', response: bText }
            };

            // Run judge without blocking the main flow, but track promise
            const judgePromise = this.evaluateAndEmitScores(payload).catch((e) => {
              console.warn('Non-blocking judge failed:', e?.message || e);
            });
            this.pendingJudgePromises.push(judgePromise);
            judgePromise.finally(() => {
              // Remove settled promise
              this.pendingJudgePromises = this.pendingJudgePromises.filter(p => p !== judgePromise);
            });
          }
        } catch (e) {
          console.warn('Prepare judge payload failed:', e?.message || e);
        }
      }

      // Wait for any pending judge evaluations to settle
      if (this.pendingJudgePromises.length > 0) {
        await Promise.allSettled(this.pendingJudgePromises);
      }

      // Generate summaries and finish debate
      if (this.isRunning) {
        await this.finishDebate();
      }

    } catch (error) {
      console.error(`Error in debate ${this.debateId}:`, error);
      this.handleError(error);
    } finally {
      this.isRunning = false;
      
      // Always cleanup global registration
      if (global.activeTurnManagers && global.activeTurnManagers.has(this.debateId)) {
        global.activeTurnManagers.delete(this.debateId);
      }
    }
  }

  /**
   * Execute a single turn for a speaker
   */
  async executeTurn(speaker, round) {
    try {
      // Check if debate should continue
      const debate = this.store.get(this.debateId);
      if (!debate || debate.status !== 'running') {
        this.isRunning = false;
        return;
      }

      // Emit turn begin
      console.log(`🎯 Turn Begin: Speaker=${speaker}, Round=${round}`);
      WebSocketEmitter.emit(this.debateId, 'turn.begin', { speaker, round });

      // Generate response with moderation-aware retries (up to 3 attempts)
      const language = this.config.language || 'de-DE';
      let finalText = null;
      for (let attempt = 1; attempt <= 3; attempt++) {
        const text = await this.generateResponse(speaker);

        if (!text || text.trim().length === 0) {
          throw new Error(`Empty response from ${speaker}`);
        }

        const moderationResult = await this.moderationService.check(text, language);
        if (moderationResult.safe) {
          finalText = text;
          if (attempt > 1) {
            console.log(`✅ Unflagged after retry ${attempt} for speaker ${speaker}`);
          }
          break;
        } else {
          console.warn(`⚠️ Moderation flagged attempt ${attempt} for speaker ${speaker}. Retrying...`);
          if (attempt === 3) {
            // Give up after 3 flagged attempts and use fallback text
            finalText = this.generateFallbackResponse(speaker);
          }
        }
      }

      // Clean up name prefixes like "Alexandra:" / "Benjamin:" that some models add
      const cleanText = this.stripSpeakerPrefixes(finalText);

      // Store utterance
      this.store.addUtterance(this.debateId, speaker, cleanText);

      // Emit subtitle
      WebSocketEmitter.emit(this.debateId, 'subtitle', { 
        speaker, 
        text: cleanText 
      });

      // Convert to SSML and synthesize speech
      const ssmlText = this.ssmlProcessor.textToSSML(cleanText, language);
      const audioData = await this.generateAudio(speaker, ssmlText);

      // Emit audio ready
      WebSocketEmitter.emit(this.debateId, 'audio.ready', {
        speaker,
        url: audioData.url,
        durationMs: audioData.durationMs
      });

      // PROPER: Wait for REAL audio finished event from frontend
      console.log(`⏳ Speaker ${speaker} - Waiting for REAL audio finished event...`);
      await this.waitForAudioFinished(speaker);
      console.log(`✅ Speaker ${speaker} - Audio REALLY done, next turn`);

      // Emit turn end
      WebSocketEmitter.emit(this.debateId, 'turn.end', { speaker });

    } catch (error) {
      console.error(`Error in turn for ${speaker}:`, error);
      await this.handleTurnError(speaker, error);
    }
  }

  // Safely get last A/B utterances as a pair
  getLastPairUtterances() {
    try {
      const debate = this.store.get(this.debateId);
      const history = debate?.history || [];
      if (history.length < 2) return null;
      const lastTwo = history.slice(-2);
      if (lastTwo[0].speaker === 'A' && lastTwo[1].speaker === 'B') {
        return { aText: lastTwo[0].text, bText: lastTwo[1].text };
      }
      if (lastTwo[0].speaker === 'B' && lastTwo[1].speaker === 'A') {
        return { aText: lastTwo[1].text, bText: lastTwo[0].text };
      }
      return null;
    } catch (_) {
      return null;
    }
  }

  async evaluateAndEmitScores(payload) {
    // Do not block; catch inside
    try {
      const scores = await this.judge.evaluateRound(payload);
      this.roundScores.push({ round: payload.round, ...scores });
      WebSocketEmitter.emit(this.debateId, 'round.judged', {
        round: payload.round,
        scores,
        currentTotals: {
          alexandra: this.roundScores.reduce((s, r) => s + (r.alexandra?.total || 0), 0),
          benjamin: this.roundScores.reduce((s, r) => s + (r.benjamin?.total || 0), 0)
        }
      });
    } catch (e) {
      console.warn('evaluateAndEmitScores failed:', e?.message || e);
    }
  }

  /**
   * Generate AI response for a speaker
   */
  async generateResponse(speaker) {
    const context = this.store.getContext(this.debateId, 50); // Show ALL history!
    const prompt = this.buildPrompt(speaker, context);
    
    const llmModel = this.config.models?.llm?.[speaker.toLowerCase()] || 'gpt-4o-mini';
    console.log(`🧠 LLM START - Speaker: ${speaker}, Model: ${llmModel}, Context length: ${context.length}`);
    
    try {
      const startTime = Date.now();
      
      // Let LLM think naturally without artificial pressure
      const response = await this.llmService.generateResponse(prompt, llmModel);
      
      const duration = Date.now() - startTime;
      console.log(`✅ LLM SUCCESS - Speaker: ${speaker}, Duration: ${duration}ms, Response length: ${response.length} chars`);
      
      return response;
      
    } catch (error) {
      console.error(`❌ LLM ERROR - Speaker: ${speaker}:`, error);
      return this.generateFallbackResponse(speaker);
    }
  }

  /**
   * Generate audio for text
   */
  async generateAudio(speaker, text) {
    const voice = this.config.voices[speaker.toLowerCase()];
    
    // Always use tts-1 (cheapest, good quality for debates)
    const ttsModel = 'tts-1';
    console.log(`🎤 TTS START - Speaker: ${speaker}, Model: ${ttsModel}, Text length: ${text.length} chars`);
    console.log(`📝 Text: "${text.substring(0, 150)}${text.length > 150 ? '...' : ''}"`);
    
    try {
      const startTime = Date.now();
      
      // Let TTS work naturally without artificial pressure
      const result = await this.voiceService.synthesize(text, voice, this.config.language, ttsModel);
      
      const duration = Date.now() - startTime;
      console.log(`✅ TTS SUCCESS - Speaker: ${speaker}, Duration: ${duration}ms, Audio: ${result.durationMs}ms`);
      
      return result;
      
    } catch (error) {
      console.error(`❌ TTS ERROR - Speaker: ${speaker}:`, error);
      // Only fallback on real errors, not timeouts
      return this.generateFallbackAudio();
    }
  }

  /**
   * Build prompt for AI based on speaker role and context
   */
  buildPrompt(speaker, context) {
    // Get language-specific prompts
    const language = this.config.language || 'de-DE';
    const languagePrompts = config.debate.prompts[language] || config.debate.prompts['de-DE'];
    
    const systemPrompt = languagePrompts.system
      .replace('{TOPIC}', this.config.topic)
      .replace('{MAX_SECONDS}', this.config.maxSecondsPerTurn);

    const rolePrompt = speaker === 'A' 
      ? languagePrompts.roleA.replace('{TOPIC}', this.config.topic)
      : languagePrompts.roleB.replace('{TOPIC}', this.config.topic);

    // Build conversation context - just the statements
    const conversationContext = context.map(entry => this.stripSpeakerPrefixes(entry.text)).join('\n\n');

    // Build language-specific user prompt
    const userPrompt = languagePrompts.userPrompt.replace('{CONTEXT}', conversationContext);

    return {
      system: systemPrompt,
      role: rolePrompt,
      userPrompt: userPrompt,
      context: conversationContext,
      speaker,
      language: language
    };
  }

  // Remove any duplicated explicit speaker prefixes injected by models
  stripSpeakerPrefixes(text) {
    if (!text) return text;
    const prefixes = [/^Alexandra\s*:\s*/i, /^Benjamin\s*:\s*/i];
    let cleaned = text;
    for (const rx of prefixes) cleaned = cleaned.replace(rx, '');
    // Also collapse accidental repetitions like "Benjamin: Benjamin:"
    cleaned = cleaned.replace(/^(Alexandra|Benjamin)\s*:\s*\1\s*:\s*/i, '');
    return cleaned.trim();
  }

  /**
   * Generate fallback response on error
   */
  generateFallbackResponse(speaker) {
    const fallbacksA = [
      'Moment mal... das ist doch entscheidend!',
      'Warte, da muss ich widersprechen!',
      'Halt, das sehe ich völlig anders!'
    ];
    
    const fallbacksB = [
      'Das überzeugt mich überhaupt nicht.',
      'Die Realität sieht anders aus...',
      'Das ist doch unrealistisch.'
    ];
    
    const fallbacks = speaker === 'A' ? fallbacksA : fallbacksB;
    return fallbacks[Math.floor(Math.random() * fallbacks.length)];
  }

  /**
   * Generate fallback audio (simple beep tone)
   */
  generateFallbackAudio() {
    return {
      url: 'data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LNeSMFl', // Simple beep
      durationMs: 500
    };
  }

  /**
   * Handle turn-specific errors
   */
  async handleTurnError(speaker, error) {
    console.error(`Turn error for ${speaker}:`, error);
    
    // Try to generate fallback response
    try {
      const fallbackText = this.generateFallbackResponse(speaker);
      
      WebSocketEmitter.emit(this.debateId, 'subtitle', { 
        speaker, 
        text: fallbackText 
      });
      
      const fallbackAudio = this.generateFallbackAudio();
      
      WebSocketEmitter.emit(this.debateId, 'audio.ready', {
        speaker,
        url: fallbackAudio.url,
        durationMs: fallbackAudio.durationMs
      });
      
      await this.sleep(fallbackAudio.durationMs);
      
      WebSocketEmitter.emit(this.debateId, 'turn.end', { speaker });
      
    } catch (fallbackError) {
      console.error('Fallback also failed:', fallbackError);
      WebSocketEmitter.emit(this.debateId, 'error', { 
        message: `Turn failed for ${speaker}` 
      });
    }
  }

  /**
   * Finish the debate and generate summaries
   */
  async finishDebate() {
    try {
      this.store.setStatus(this.debateId, 'finished');
      
      // Generate brief summaries
      const context = this.store.getContext(this.debateId, 10);
      const summary = await this.generateSummary(context);
      
      const finalTotals = {
        alexandra: this.roundScores.reduce((s, r) => s + (r.alexandra?.total || 0), 0),
        benjamin: this.roundScores.reduce((s, r) => s + (r.benjamin?.total || 0), 0)
      };
      const winner = finalTotals.alexandra === finalTotals.benjamin
        ? 'draw'
        : (finalTotals.alexandra > finalTotals.benjamin ? 'alexandra' : 'benjamin');
      
      WebSocketEmitter.emit(this.debateId, 'debate.finished', { 
        summary,
        judgeResult: { finalScores: finalTotals, winner }
      });
      
    } catch (error) {
      console.error('Error finishing debate:', error);
      WebSocketEmitter.emit(this.debateId, 'error', { 
        message: 'Error finishing debate' 
      });
    }
  }

  /**
   * Generate debate summary
   */
  async generateSummary(context) {
    const langPrefix = this.getLanguagePrefix(this.config.language);
    const t = this.getSummaryLocalization(langPrefix);

    const summaryPrompt = {
      system: t.system.replace('{TOPIC}', this.config.topic),
      role: t.role,
      context: context.map(entry => `${entry.speaker}: ${entry.text}`).join('\n'),
      speaker: 'SUMMARY'
    };
    
    try {
      // Use high-quality model for summary (default to A's model)
      const summaryModel = this.config.models?.llm?.a || 'gpt-4o-mini';
      return await this.llmService.generateResponse(summaryPrompt, summaryModel);
    } catch (error) {
      console.error('Error generating summary:', error);
      return this.getSummaryLocalization(langPrefix).fallback;
    }
  }

  // --- Localization helpers for summaries ---
  getLanguagePrefix(lang) {
    try {
      return (lang || 'de-DE').split('-')[0].toLowerCase();
    } catch (_) {
      return 'de';
    }
  }

  getSummaryLocalization(langPrefix) {
    const map = {
      de: {
        system: 'Erstelle eine kurze, neutrale Zusammenfassung der Debatte über "{TOPIC}". Erwähne die Hauptargumente beider Seiten in 2-3 Sätzen.',
        role: 'Neutraler Beobachter',
        fallback: 'Die Debatte ist beendet. Beide Seiten haben interessante Argumente vorgebracht.'
      },
      en: {
        system: 'Create a brief, neutral summary of the debate about "{TOPIC}". Mention the main arguments of both sides in 2-3 sentences.',
        role: 'Neutral observer',
        fallback: 'The debate has ended. Both sides presented interesting arguments.'
      },
      fr: {
        system: 'Rédige un bref résumé neutre du débat sur "{TOPIC}". Mentionne les principaux arguments des deux côtés en 2 à 3 phrases.',
        role: 'Observateur neutre',
        fallback: 'Le débat est terminé. Les deux parties ont présenté des arguments intéressants.'
      },
      it: {
        system: 'Crea un breve riassunto neutrale del dibattito su "{TOPIC}". Cita gli argomenti principali di entrambe le parti in 2-3 frasi.',
        role: 'Osservatore neutrale',
        fallback: 'Il dibattito è terminato. Entrambe le parti hanno presentato argomentazioni interessanti.'
      },
      tr: {
        system: '"{TOPIC}" konulu münazarayı kısaca ve tarafsızca özetle. Her iki tarafın temel argümanlarını 2-3 cümleyle belirt.',
        role: 'Tarafsız gözlemci',
        fallback: 'Münazara sona erdi. Her iki taraf da ilgi çekici argümanlar sundu.'
      }
    };
    return map[langPrefix] || map.de;
  }

  /**
   * Handle general errors
   */
  handleError(error) {
    this.store.setStatus(this.debateId, 'error');
    WebSocketEmitter.emit(this.debateId, 'error', { 
      message: error.message || 'An error occurred during the debate' 
    });
  }

  /**
   * Stop the debate
   */
  stop() {
    this.isRunning = false;
    this.store.setStatus(this.debateId, 'stopped');
    
    // Unregister from global map
    if (global.activeTurnManagers && global.activeTurnManagers.has(this.debateId)) {
      global.activeTurnManagers.delete(this.debateId);
    }
  }

  /**
   * Wait for real audio finished event from frontend
   */
  waitForAudioFinished(speaker) {
    return new Promise((resolve) => {
      // Store the resolver for this speaker
      if (!this.audioFinishedResolvers) {
        this.audioFinishedResolvers = new Map();
      }
      this.audioFinishedResolvers.set(speaker, resolve);
    });
  }
  
  /**
   * Called when frontend reports audio finished
   */
  onAudioFinished(speaker) {
    if (this.audioFinishedResolvers && this.audioFinishedResolvers.has(speaker)) {
      const resolve = this.audioFinishedResolvers.get(speaker);
      this.audioFinishedResolvers.delete(speaker);
      resolve();
    }
  }

  /**
   * Utility: Create timeout promise
   */
  timeout(ms) {
    return new Promise((_, reject) => 
      setTimeout(() => reject(new Error('Timeout')), ms)
    );
  }

  /**
   * Utility: Sleep function
   */
  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
